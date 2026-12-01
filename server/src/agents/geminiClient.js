import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';

let aiClient = null;

export function isGeminiEnabled() {
  if (process.env.NODE_ENV === 'test') return false;
  return Boolean(env.geminiApiKey && env.geminiApiKey.trim().length > 10);
}

function getClient() {
  if (!isGeminiEnabled()) return null;
  if (!aiClient) {
    aiClient = new GoogleGenAI({ apiKey: env.geminiApiKey });
  }
  return aiClient;
}

export async function generateStructuredJson({ systemInstruction, prompt, fallbackFn }) {
  const client = getClient();
  if (!client) {
    return { data: fallbackFn(), provider: 'deterministic-fallback' };
  }

  try {
    const response = await client.models.generateContent({
      model: env.geminiModel,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    });
    const text = response.text?.trim();
    if (!text) throw new Error('Empty Gemini response');
    return { data: JSON.parse(text), provider: `gemini:${env.geminiModel}` };
  } catch (err) {
    console.warn('[Gemini JSON fallback triggered]:', err.message);
    return { data: fallbackFn(), provider: 'deterministic-fallback' };
  }
}

export async function generateTextResponse({ systemInstruction, prompt, fallbackFn }) {
  const client = getClient();
  if (!client) {
    return { text: fallbackFn(), provider: 'deterministic-fallback' };
  }

  try {
    const response = await client.models.generateContent({
      model: env.geminiModel,
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.35,
      },
    });
    const text = response.text?.trim();
    if (!text) throw new Error('Empty Gemini response');
    return { text, provider: `gemini:${env.geminiModel}` };
  } catch (err) {
    console.warn('[Gemini Text fallback triggered]:', err.message);
    return { text: fallbackFn(), provider: 'deterministic-fallback' };
  }
}
