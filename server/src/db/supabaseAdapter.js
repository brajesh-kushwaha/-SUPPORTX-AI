import { createClient } from '@supabase/supabase-js';
import { env } from '../config/env.js';

export function createSupabaseAdapter() {
  const supabase = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const unwrap = ({ data, error }) => {
    if (error) {
      const err = new Error(error.message || 'Supabase query failed');
      err.statusCode = 500;
      throw err;
    }
    return data;
  };

  return {
    mode: 'supabase',
    client: supabase,

    async init() {
      // Verify connection against products table
      const { error } = await supabase.from('products').select('id').limit(1);
      if (error) {
        throw new Error(`Supabase connection check failed: ${error.message}`);
      }
    },

    // Users
    async findUserByEmail(email) {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('email', email.toLowerCase())
        .maybeSingle();
      if (error) throw error;
      return data;
    },

    async findUserById(id) {
      const { data, error } = await supabase
        .from('users')
        .select('id, full_name, email, phone, address, role, is_verified, created_at, updated_at')
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },

    async createUser(user) {
      return unwrap(
        await supabase
          .from('users')
          .insert({
            full_name: user.full_name,
            email: user.email.toLowerCase(),
            password_hash: user.password_hash,
            phone: user.phone || null,
            address: user.address || null,
            role: user.role || 'customer',
            is_verified: user.is_verified ?? true,
          })
          .select('id, full_name, email, phone, address, role, is_verified, created_at')
          .single()
      );
    },

    async updateUser(id, patch) {
      return unwrap(
        await supabase
          .from('users')
          .update(patch)
          .eq('id', id)
          .select('id, full_name, email, phone, address, role, is_verified, updated_at')
          .single()
      );
    },

    async listUsers() {
      return unwrap(
        await supabase
          .from('users')
          .select('id, full_name, email, phone, address, role, is_verified, created_at')
          .order('created_at', { ascending: false })
      );
    },

    // Products
    async searchProducts({ query, category, maxPrice, minPrice, inStockOnly, sort } = {}) {
      let q = supabase.from('products').select('*').eq('is_active', true);
      if (category && category !== 'all') {
        q = q.ilike('category', category);
      }
      if (maxPrice !== undefined && maxPrice !== null) {
        q = q.lte('price', Number(maxPrice));
      }
      if (minPrice !== undefined && minPrice !== null) {
        q = q.gte('price', Number(minPrice));
      }
      if (inStockOnly) {
        q = q.gt('stock_quantity', 0);
      }
      if (query) {
        const term = `%${query.trim()}%`;
        q = q.or(`name.ilike.${term},description.ilike.${term},brand.ilike.${term},category.ilike.${term}`);
      }
      if (sort === 'price_asc') q = q.order('price', { ascending: true });
      else if (sort === 'price_desc') q = q.order('price', { ascending: false });
      else if (sort === 'rating') q = q.order('rating', { ascending: false });
      else q = q.order('created_at', { ascending: false });

      return unwrap(await q);
    },

    async getProductById(id) {
      const { data, error } = await supabase.from('products').select('*').eq('id', id).maybeSingle();
      if (error) throw error;
      return data;
    },

    async getProductByIds(ids) {
      if (!ids?.length) return [];
      return unwrap(await supabase.from('products').select('*').in('id', ids));
    },

    async createProduct(product) {
      return unwrap(await supabase.from('products').insert(product).select('*').single());
    },

    async updateProduct(id, patch) {
      return unwrap(await supabase.from('products').update(patch).eq('id', id).select('*').single());
    },

    // Orders
    async getOrderByNumber(orderNumber) {
      const { data: order, error } = await supabase
        .from('orders')
        .select('*, order_items(*)')
        .ilike('order_number', orderNumber.trim())
        .maybeSingle();
      if (error) throw error;
      if (!order) return null;
      return { ...order, items: order.order_items || [] };
    },

    async getOrderById(id) {
      const { data: order, error } = await supabase
        .from('orders')
        .select('*, order_items(*)')
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      if (!order) return null;
      return { ...order, items: order.order_items || [] };
    },

    async getOrdersByUser(userId) {
      const data = unwrap(
        await supabase
          .from('orders')
          .select('*, order_items(*)')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
      );
      return data.map((o) => ({ ...o, items: o.order_items || [] }));
    },

    async listAllOrders() {
      const data = unwrap(
        await supabase
          .from('orders')
          .select('*, order_items(*), users(full_name, email)')
          .order('created_at', { ascending: false })
      );
      return data.map((o) => ({
        ...o,
        items: o.order_items || [],
        customer_name: o.users?.full_name,
        customer_email: o.users?.email,
      }));
    },

    async updateOrder(id, patch) {
      return unwrap(await supabase.from('orders').update(patch).eq('id', id).select('*').single());
    },

    async createOrder({ order, items }) {
      const created = unwrap(await supabase.from('orders').insert(order).select('*').single());
      const itemRows = items.map((item) => ({
        order_id: created.id,
        product_id: item.product_id,
        product_name: item.product_name,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total_price: item.total_price,
      }));
      const insertedItems = unwrap(await supabase.from('order_items').insert(itemRows).select('*'));
      return { ...created, items: insertedItems };
    },

    // Conversations & Messages
    async createConversation(conv) {
      return unwrap(await supabase.from('conversations').insert(conv).select('*').single());
    },

    async getConversationById(id) {
      const { data, error } = await supabase.from('conversations').select('*').eq('id', id).maybeSingle();
      if (error) throw error;
      return data;
    },

    async listConversationsByUser(userId) {
      return unwrap(
        await supabase
          .from('conversations')
          .select('*')
          .eq('user_id', userId)
          .order('updated_at', { ascending: false })
      );
    },

    async updateConversation(id, patch) {
      return unwrap(await supabase.from('conversations').update(patch).eq('id', id).select('*').single());
    },

    async addMessage(msg) {
      return unwrap(await supabase.from('messages').insert(msg).select('*').single());
    },

    async getMessagesByConversation(conversationId) {
      return unwrap(
        await supabase
          .from('messages')
          .select('*')
          .eq('conversation_id', conversationId)
          .order('created_at', { ascending: true })
      );
    },

    // Support Tickets
    async createTicket(ticket) {
      return unwrap(await supabase.from('support_tickets').insert(ticket).select('*').single());
    },

    async getTicketById(id) {
      const { data, error } = await supabase
        .from('support_tickets')
        .select('*, users!support_tickets_user_id_fkey(full_name, email), orders(order_number, status, total_amount)')
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return {
        ...data,
        customer_name: data.users?.full_name,
        customer_email: data.users?.email,
        order_number: data.orders?.order_number,
      };
    },

    async getTicketByNumber(ticketNumber) {
      const { data, error } = await supabase
        .from('support_tickets')
        .select('*')
        .ilike('ticket_number', ticketNumber.trim())
        .maybeSingle();
      if (error) throw error;
      return data;
    },

    async listTicketsByUser(userId) {
      return unwrap(
        await supabase
          .from('support_tickets')
          .select('*, orders(order_number, status, total_amount)')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
      );
    },

    async listAllTickets({ status, priority } = {}) {
      let q = supabase
        .from('support_tickets')
        .select('*, users!support_tickets_user_id_fkey(full_name, email), orders(order_number, status, total_amount)')
        .order('created_at', { ascending: false });
      if (status && status !== 'all') q = q.eq('status', status);
      if (priority && priority !== 'all') q = q.eq('priority', priority);
      const data = unwrap(await q);
      return data.map((t) => ({
        ...t,
        customer_name: t.users?.full_name,
        customer_email: t.users?.email,
        order_number: t.orders?.order_number,
      }));
    },

    async updateTicket(id, patch) {
      return unwrap(await supabase.from('support_tickets').update(patch).eq('id', id).select('*').single());
    },

    // Return, Cancellation & Refund Requests
    async createRequest(reqData) {
      return unwrap(await supabase.from('return_refund_requests').insert(reqData).select('*').single());
    },

    async getRequestById(id) {
      const { data, error } = await supabase
        .from('return_refund_requests')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },

    async listRequestsByUser(userId) {
      return unwrap(
        await supabase
          .from('return_refund_requests')
          .select('*, orders(order_number, total_amount, status)')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
      );
    },

    async listAllRequests({ status, requestType } = {}) {
      let q = supabase
        .from('return_refund_requests')
        .select('*, users!return_refund_requests_user_id_fkey(full_name, email), orders(order_number, total_amount, status)')
        .order('created_at', { ascending: false });
      if (status && status !== 'all') q = q.eq('status', status);
      if (requestType && requestType !== 'all') q = q.eq('request_type', requestType);
      const data = unwrap(await q);
      return data.map((r) => ({
        ...r,
        customer_name: r.users?.full_name,
        customer_email: r.users?.email,
        order_number: r.orders?.order_number,
      }));
    },

    async updateRequest(id, patch) {
      return unwrap(await supabase.from('return_refund_requests').update(patch).eq('id', id).select('*').single());
    },

    // FAQs & Policies
    async searchFaqs(query) {
      let q = supabase.from('faqs').select('*').eq('is_active', true);
      if (query) {
        const term = `%${query.trim()}%`;
        q = q.or(`question.ilike.${term},answer.ilike.${term},category.ilike.${term}`);
      }
      return unwrap(await q.order('created_at', { ascending: true }));
    },

    async listFaqs() {
      return unwrap(await supabase.from('faqs').select('*').eq('is_active', true).order('category', { ascending: true }));
    },

    async createFaq(faq) {
      return unwrap(await supabase.from('faqs').insert(faq).select('*').single());
    },

    async deleteFaq(id) {
      const { error } = await supabase.from('faqs').delete().eq('id', id);
      if (error) throw error;
      return true;
    },

    async listPolicies() {
      return unwrap(await supabase.from('policies').select('*').order('category', { ascending: true }));
    },

    async getPolicyBySlug(slug) {
      const { data, error } = await supabase.from('policies').select('*').eq('slug', slug).maybeSingle();
      if (error) throw error;
      return data;
    },

    // Agent Audit Logs
    async logAgentAction(entry) {
      return unwrap(await supabase.from('agent_audit_logs').insert(entry).select('*').single());
    },

    async listAuditLogs(limit = 50) {
      return unwrap(
        await supabase
          .from('agent_audit_logs')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(limit)
      );
    },
  };
}
