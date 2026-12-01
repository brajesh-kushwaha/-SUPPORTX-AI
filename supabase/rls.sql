-- SupportX AI - Supabase Row Level Security (RLS) Policies
-- Note: Backend service_role bypasses RLS after performing explicit JWT + ownership checks.
-- Enabling RLS ensures direct Supabase client/anon access is strictly locked down.

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE return_refund_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper function to check staff roles from JWT metadata
CREATE OR REPLACE FUNCTION is_support_staff()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (auth.jwt() ->> 'role') IN ('support_agent', 'sales_rep', 'admin')
      OR (auth.jwt() -> 'user_metadata' ->> 'role') IN ('support_agent', 'sales_rep', 'admin');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Public read for active products, FAQs, and policies
CREATE POLICY "Public can view active products" ON products
  FOR SELECT USING (is_active = TRUE);

CREATE POLICY "Admins manage products" ON products
  FOR ALL USING (is_support_staff());

CREATE POLICY "Public can view active FAQs" ON faqs
  FOR SELECT USING (is_active = TRUE);

CREATE POLICY "Public can view policies" ON policies
  FOR SELECT USING (TRUE);

-- Users can read/update only their own profile; staff can view all
CREATE POLICY "Users read own profile" ON users
  FOR SELECT USING (auth.uid() = id OR is_support_staff());

CREATE POLICY "Users update own profile" ON users
  FOR UPDATE USING (auth.uid() = id);

-- Orders: customers only see their own orders
CREATE POLICY "Users read own orders" ON orders
  FOR SELECT USING (auth.uid() = user_id OR is_support_staff());

CREATE POLICY "Users read own order items" ON order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM orders o WHERE o.id = order_items.order_id AND (o.user_id = auth.uid() OR is_support_staff())
    )
  );

-- Conversations & Messages: strict ownership
CREATE POLICY "Users read own conversations" ON conversations
  FOR SELECT USING (auth.uid() = user_id OR is_support_staff());

CREATE POLICY "Users read own messages" ON messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM conversations c WHERE c.id = messages.conversation_id AND (c.user_id = auth.uid() OR is_support_staff())
    )
  );

-- Support Tickets: customers see own tickets; staff see & manage all
CREATE POLICY "Users read own tickets" ON support_tickets
  FOR SELECT USING (auth.uid() = user_id OR is_support_staff());

CREATE POLICY "Users create own tickets" ON support_tickets
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Staff manage all tickets" ON support_tickets
  FOR ALL USING (is_support_staff());

-- Return & Refund Requests: customers read/create own; staff approve/reject
CREATE POLICY "Users read own requests" ON return_refund_requests
  FOR SELECT USING (auth.uid() = user_id OR is_support_staff());

CREATE POLICY "Users create own requests" ON return_refund_requests
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Staff manage requests" ON return_refund_requests
  FOR ALL USING (is_support_staff());

-- Audit logs: admin/staff read-only
CREATE POLICY "Staff read audit logs" ON agent_audit_logs
  FOR SELECT USING (is_support_staff());
