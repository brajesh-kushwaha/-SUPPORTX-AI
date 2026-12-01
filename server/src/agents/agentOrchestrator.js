import { getDb } from '../db/index.js';
import { runCustomerUnderstandingAgent } from './customerUnderstandingAgent.js';
import { runDataRetrievalAgent } from './dataRetrievalAgent.js';
import { runActionExecutionAgent } from './actionExecutionAgent.js';
import { runEscalationAgent, shouldEscalate } from './escalationAgent.js';
import { runSalesAssistantAgent } from './salesAssistantAgent.js';
import { isGeminiEnabled } from './geminiClient.js';

export async function processCustomerMessage({ user, conversationId, message, confirmAction }) {
  const db = getDb();

  // 1. Ensure conversation exists & enforce ownership if signed in
  let conversation = null;
  if (conversationId) {
    conversation = await db.getConversationById(conversationId);
    if (conversation && user && conversation.user_id && conversation.user_id !== user.id) {
      throw Object.assign(new Error('Unauthorized access to this conversation.'), { statusCode: 403 });
    }
    if (conversation && user && !conversation.user_id) {
      conversation = await db.updateConversation(conversation.id, { user_id: user.id });
    }
  }

  if (!conversation) {
    conversation = await db.createConversation({
      user_id: user?.id || null,
      title: message.slice(0, 60),
      status: 'active',
    });
  }

  const history = await db.getMessagesByConversation(conversation.id);

  // Persist customer message
  const customerMsg = await db.addMessage({
    conversation_id: conversation.id,
    sender: 'customer',
    content: message,
    metadata: confirmAction ? { confirmAction } : {},
  });

  const agentTrace = [];

  // 2. AGENT 1: Customer Understanding Agent
  let understanding = await runCustomerUnderstandingAgent({ message, history });

  // Override intent if user clicked explicit confirmation button
  if (confirmAction?.type === 'cancellation') {
    understanding = {
      ...understanding,
      intent: 'cancellation_request',
      target_agent: 'action_execution',
      required_tool: 'requestOrderCancellation',
      escalation_recommendation: false,
    };
  }

  agentTrace.push({
    agent: 'Customer Understanding Agent',
    intent: understanding.intent,
    sentiment: understanding.sentiment,
    priority: understanding.priority,
    target_agent: understanding.target_agent,
    confidence: understanding.confidence,
    provider: understanding.provider,
  });

  await db.logAgentAction({
    conversation_id: conversation.id,
    user_id: user?.id || null,
    agent_name: 'Customer Understanding Agent',
    action_name: 'classifyIntent',
    input_payload: { message: message.slice(0, 150) },
    output_summary: `intent=${understanding.intent}, sentiment=${understanding.sentiment}, target=${understanding.target_agent}`,
    status: 'success',
  });

  // 3. Route to specialised agent
  let result = null;
  let escalationCheck = shouldEscalate({ understanding, history });

  if (escalationCheck.escalate || understanding.target_agent === 'escalation') {
    result = await runEscalationAgent({
      user,
      conversationId: conversation.id,
      understanding,
      history,
      message,
      escalationReason: escalationCheck.reason || understanding.escalation_reason || 'Human support requested',
      priority: escalationCheck.priority,
    });
    agentTrace.push({ agent: 'Escalation Agent', escalated: Boolean(result.escalated) });
  } else if (understanding.target_agent === 'sales_assistant') {
    result = await runSalesAssistantAgent({ understanding, message });
    agentTrace.push({
      agent: 'Sales Assistant Agent',
      matchedProducts: result.data?.products?.length || 0,
    });
  } else if (understanding.target_agent === 'action_execution') {
    result = await runActionExecutionAgent({
      understanding,
      user,
      conversationId: conversation.id,
      message,
      confirmAction,
    });
    agentTrace.push({
      agent: 'Action Execution Agent',
      actionBlocked: Boolean(result.actionBlocked),
    });

    // Post-action escalation check if action was blocked for frustrated customer
    const postActionEsc = shouldEscalate({ understanding, history, actionResult: result });
    if (postActionEsc.escalate && !result.requiresAuth) {
      result = await runEscalationAgent({
        user,
        conversationId: conversation.id,
        understanding,
        history,
        message,
        escalationReason: postActionEsc.reason,
        priority: postActionEsc.priority,
      });
      agentTrace.push({ agent: 'Escalation Agent', escalated: true });
    }
  } else {
    // Default: Agent 2 Data Retrieval
    result = await runDataRetrievalAgent({ understanding, user, message });
    agentTrace.push({
      agent: 'Data Retrieval Agent',
      intent: understanding.intent,
    });

    const postRetrievalEsc = shouldEscalate({ understanding, history, retrievalResult: result });
    if (postRetrievalEsc.escalate && !result.requiresAuth) {
      result = await runEscalationAgent({
        user,
        conversationId: conversation.id,
        understanding,
        history,
        message,
        escalationReason: postRetrievalEsc.reason,
        priority: postRetrievalEsc.priority,
      });
      agentTrace.push({ agent: 'Escalation Agent', escalated: true });
    }
  }

  // Update conversation metadata
  await db.updateConversation(conversation.id, {
    last_intent: understanding.intent,
    sentiment: understanding.sentiment,
    status: result.escalated ? 'escalated' : conversation.status,
  });

  // Persist AI response message
  const aiMsg = await db.addMessage({
    conversation_id: conversation.id,
    sender: 'ai',
    content: result.reply,
    agent_name: result.agent,
    metadata: {
      understanding: {
        intent: understanding.intent,
        sentiment: understanding.sentiment,
        priority: understanding.priority,
        required_tool: understanding.required_tool,
        confidence: understanding.confidence,
      },
      agentTrace,
      pendingConfirmation: result.pendingConfirmation || null,
      requiresAuth: Boolean(result.requiresAuth),
      escalated: Boolean(result.escalated),
      data: result.data || {},
    },
  });

  return {
    conversation: await db.getConversationById(conversation.id),
    customerMessage: customerMsg,
    aiMessage: aiMsg,
    understanding,
    agentTrace,
    geminiEnabled: isGeminiEnabled(),
    ...result,
  };
}
