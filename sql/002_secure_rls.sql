-- ═══════════════════════════════════════════════════════════
-- SIMPACT ERP v2 — Politiques RLS sécurisées (v3 finale)
-- - search_path fixé sur toutes les fonctions (sécurité)
-- - 1 policy SELECT par table, actions séparées (performance)
-- - auth.uid() wrappé dans (SELECT auth.uid()) (performance)
-- ═══════════════════════════════════════════════════════════

-- ── Helpers avec search_path fixé ────────────────────────
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT AS $$
  SELECT role FROM utilisateurs WHERE auth_id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

CREATE OR REPLACE FUNCTION get_user_client_id()
RETURNS TEXT AS $$
  SELECT client_id FROM utilisateurs WHERE auth_id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

-- ══════════════════════════════════════════════════════════
-- SUPPRIMER les anciennes politiques
-- ══════════════════════════════════════════════════════════
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN (SELECT policyname, tablename FROM pg_policies WHERE schemaname = 'public') LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', r.policyname, r.tablename);
  END LOOP;
END $$;

-- ══════════════════════════════════════════════════════════
-- UTILISATEURS
-- ══════════════════════════════════════════════════════════
ALTER TABLE utilisateurs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "utilisateurs_select" ON utilisateurs
  FOR SELECT USING (
    auth_id = (SELECT auth.uid())
    OR get_user_role() IN ('superadmin', 'team')
  );
CREATE POLICY "utilisateurs_insert" ON utilisateurs
  FOR INSERT WITH CHECK (get_user_role() = 'superadmin');
CREATE POLICY "utilisateurs_update" ON utilisateurs
  FOR UPDATE USING (get_user_role() = 'superadmin');
CREATE POLICY "utilisateurs_delete" ON utilisateurs
  FOR DELETE USING (get_user_role() = 'superadmin');

-- ══════════════════════════════════════════════════════════
-- CLIENTS
-- ══════════════════════════════════════════════════════════
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "clients_select" ON clients
  FOR SELECT USING (
    get_user_role() IN ('superadmin', 'team')
    OR (get_user_role() = 'client' AND id = get_user_client_id())
  );
CREATE POLICY "clients_insert" ON clients
  FOR INSERT WITH CHECK (get_user_role() = 'superadmin');
CREATE POLICY "clients_update" ON clients
  FOR UPDATE USING (get_user_role() = 'superadmin');
CREATE POLICY "clients_delete" ON clients
  FOR DELETE USING (get_user_role() = 'superadmin');

-- ══════════════════════════════════════════════════════════
-- COMMANDES
-- ══════════════════════════════════════════════════════════
ALTER TABLE commandes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "commandes_select" ON commandes
  FOR SELECT USING (
    get_user_role() IN ('superadmin', 'team')
    OR (get_user_role() = 'client' AND client_id = get_user_client_id())
  );
CREATE POLICY "commandes_insert" ON commandes
  FOR INSERT WITH CHECK (
    get_user_role() IN ('superadmin', 'team')
    OR (get_user_role() = 'client' AND client_id = get_user_client_id())
  );
CREATE POLICY "commandes_update" ON commandes
  FOR UPDATE USING (get_user_role() IN ('superadmin', 'team'));
CREATE POLICY "commandes_delete" ON commandes
  FOR DELETE USING (get_user_role() IN ('superadmin', 'team'));

-- ══════════════════════════════════════════════════════════
-- COMMANDE TIMELINE
-- ══════════════════════════════════════════════════════════
ALTER TABLE commande_timeline ENABLE ROW LEVEL SECURITY;
CREATE POLICY "timeline_select" ON commande_timeline
  FOR SELECT USING (
    get_user_role() IN ('superadmin', 'team')
    OR (
      get_user_role() = 'client' AND commande_id IN (
        SELECT id FROM commandes WHERE client_id = get_user_client_id()
      )
    )
  );
CREATE POLICY "timeline_insert" ON commande_timeline
  FOR INSERT WITH CHECK (get_user_role() IN ('superadmin', 'team'));
CREATE POLICY "timeline_update" ON commande_timeline
  FOR UPDATE USING (get_user_role() IN ('superadmin', 'team'));
CREATE POLICY "timeline_delete" ON commande_timeline
  FOR DELETE USING (get_user_role() IN ('superadmin', 'team'));

-- ══════════════════════════════════════════════════════════
-- STOCK
-- ══════════════════════════════════════════════════════════
ALTER TABLE stock ENABLE ROW LEVEL SECURITY;
CREATE POLICY "stock_select" ON stock
  FOR SELECT USING (get_user_role() IN ('superadmin', 'team'));
CREATE POLICY "stock_insert" ON stock
  FOR INSERT WITH CHECK (get_user_role() IN ('superadmin', 'team'));
CREATE POLICY "stock_update" ON stock
  FOR UPDATE USING (get_user_role() IN ('superadmin', 'team'));
CREATE POLICY "stock_delete" ON stock
  FOR DELETE USING (get_user_role() IN ('superadmin', 'team'));

ALTER TABLE stock_mouvements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "stock_mvt_select" ON stock_mouvements
  FOR SELECT USING (get_user_role() IN ('superadmin', 'team'));
CREATE POLICY "stock_mvt_insert" ON stock_mouvements
  FOR INSERT WITH CHECK (get_user_role() IN ('superadmin', 'team'));
CREATE POLICY "stock_mvt_delete" ON stock_mouvements
  FOR DELETE USING (get_user_role() IN ('superadmin', 'team'));

-- ══════════════════════════════════════════════════════════
-- MESSAGES
-- ══════════════════════════════════════════════════════════
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "messages_select" ON messages
  FOR SELECT USING (
    from_id = (SELECT id FROM utilisateurs WHERE auth_id = (SELECT auth.uid()))
    OR to_id = (SELECT id FROM utilisateurs WHERE auth_id = (SELECT auth.uid()))
  );
CREATE POLICY "messages_insert" ON messages
  FOR INSERT WITH CHECK (
    from_id = (SELECT id FROM utilisateurs WHERE auth_id = (SELECT auth.uid()))
  );
CREATE POLICY "messages_update" ON messages
  FOR UPDATE USING (
    to_id = (SELECT id FROM utilisateurs WHERE auth_id = (SELECT auth.uid()))
  );

-- ══════════════════════════════════════════════════════════
-- PARAMS COUTS
-- ══════════════════════════════════════════════════════════
ALTER TABLE params_couts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "params_select" ON params_couts
  FOR SELECT USING (get_user_role() IN ('superadmin', 'team', 'client'));
CREATE POLICY "params_insert" ON params_couts
  FOR INSERT WITH CHECK (get_user_role() = 'superadmin');
CREATE POLICY "params_update" ON params_couts
  FOR UPDATE USING (get_user_role() = 'superadmin');
CREATE POLICY "params_delete" ON params_couts
  FOR DELETE USING (get_user_role() = 'superadmin');

-- ══════════════════════════════════════════════════════════
-- PRICING HISTORY
-- ══════════════════════════════════════════════════════════
ALTER TABLE pricing_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pricing_select" ON pricing_history
  FOR SELECT USING (get_user_role() = 'superadmin');
CREATE POLICY "pricing_insert" ON pricing_history
  FOR INSERT WITH CHECK (get_user_role() = 'superadmin');
CREATE POLICY "pricing_delete" ON pricing_history
  FOR DELETE USING (get_user_role() = 'superadmin');

-- ══════════════════════════════════════════════════════════
-- INDEX
-- ══════════════════════════════════════════════════════════
CREATE INDEX IF NOT EXISTS idx_utilisateurs_auth_id ON utilisateurs(auth_id);
CREATE INDEX IF NOT EXISTS idx_utilisateurs_username ON utilisateurs(username);
CREATE INDEX IF NOT EXISTS idx_clients_user_id ON clients(user_id);
CREATE INDEX IF NOT EXISTS idx_commandes_client_id ON commandes(client_id);
CREATE INDEX IF NOT EXISTS idx_commandes_status ON commandes(status);
CREATE INDEX IF NOT EXISTS idx_commandes_created_at ON commandes(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_to_id_read ON messages(to_id, read);
CREATE INDEX IF NOT EXISTS idx_stock_name ON stock(name);
CREATE INDEX IF NOT EXISTS idx_timeline_commande ON commande_timeline(commande_id);
