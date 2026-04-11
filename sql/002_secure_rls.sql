-- ═══════════════════════════════════════════════════════════
-- SIMPACT ERP v2 — Politiques RLS sécurisées
-- Remplace les politiques "full anon" par des règles basées
-- sur auth.uid() (principe du moindre privilège)
-- ═══════════════════════════════════════════════════════════

-- ── Helper : récupère le rôle de l'utilisateur connecté ──
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT AS $$
  SELECT role FROM utilisateurs WHERE auth_id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ── Helper : récupère le client_id de l'utilisateur connecté ──
CREATE OR REPLACE FUNCTION get_user_client_id()
RETURNS INTEGER AS $$
  SELECT client_id FROM utilisateurs WHERE auth_id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ══════════════════════════════════════════════════════════
-- SUPPRIMER les anciennes politiques permissives
-- ══════════════════════════════════════════════════════════
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN (
    SELECT policyname, tablename
    FROM pg_policies
    WHERE schemaname = 'public'
  ) LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', r.policyname, r.tablename);
  END LOOP;
END $$;

-- ══════════════════════════════════════════════════════════
-- UTILISATEURS
-- ══════════════════════════════════════════════════════════
ALTER TABLE utilisateurs ENABLE ROW LEVEL SECURITY;

-- Chaque utilisateur peut voir son propre profil
CREATE POLICY "utilisateurs_select_own" ON utilisateurs
  FOR SELECT USING (auth_id = auth.uid());

-- Les admins/team voient tous les utilisateurs
CREATE POLICY "utilisateurs_select_team" ON utilisateurs
  FOR SELECT USING (get_user_role() IN ('superadmin', 'team'));

-- Seul le superadmin peut modifier les utilisateurs
CREATE POLICY "utilisateurs_manage_admin" ON utilisateurs
  FOR ALL USING (get_user_role() = 'superadmin');

-- ══════════════════════════════════════════════════════════
-- CLIENTS
-- ══════════════════════════════════════════════════════════
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;

-- L'équipe voit tous les clients
CREATE POLICY "clients_select_team" ON clients
  FOR SELECT USING (get_user_role() IN ('superadmin', 'team'));

-- Un client voit SA fiche uniquement
CREATE POLICY "clients_select_own" ON clients
  FOR SELECT USING (
    get_user_role() = 'client' AND id = get_user_client_id()
  );

-- Seul le superadmin gère les clients
CREATE POLICY "clients_manage_admin" ON clients
  FOR ALL USING (get_user_role() = 'superadmin');

-- ══════════════════════════════════════════════════════════
-- COMMANDES
-- ══════════════════════════════════════════════════════════
ALTER TABLE commandes ENABLE ROW LEVEL SECURITY;

-- L'équipe voit toutes les commandes
CREATE POLICY "commandes_select_team" ON commandes
  FOR SELECT USING (get_user_role() IN ('superadmin', 'team'));

-- Un client voit uniquement SES commandes
CREATE POLICY "commandes_select_client" ON commandes
  FOR SELECT USING (
    get_user_role() = 'client' AND client_id = get_user_client_id()
  );

-- L'équipe peut créer/modifier des commandes
CREATE POLICY "commandes_manage_team" ON commandes
  FOR ALL USING (get_user_role() IN ('superadmin', 'team'));

-- Un client peut créer une commande pour LUI-MÊME
CREATE POLICY "commandes_insert_client" ON commandes
  FOR INSERT WITH CHECK (
    get_user_role() = 'client' AND client_id = get_user_client_id()
  );

-- ══════════════════════════════════════════════════════════
-- COMMANDE TIMELINE
-- ══════════════════════════════════════════════════════════
ALTER TABLE commande_timeline ENABLE ROW LEVEL SECURITY;

-- Visible pour l'équipe
CREATE POLICY "timeline_select_team" ON commande_timeline
  FOR SELECT USING (get_user_role() IN ('superadmin', 'team'));

-- Visible pour le client propriétaire de la commande
CREATE POLICY "timeline_select_client" ON commande_timeline
  FOR SELECT USING (
    get_user_role() = 'client' AND commande_id IN (
      SELECT id FROM commandes WHERE client_id = get_user_client_id()
    )
  );

-- L'équipe peut ajouter des entrées
CREATE POLICY "timeline_manage_team" ON commande_timeline
  FOR INSERT WITH CHECK (get_user_role() IN ('superadmin', 'team'));

-- ══════════════════════════════════════════════════════════
-- STOCK
-- ══════════════════════════════════════════════════════════
ALTER TABLE stock ENABLE ROW LEVEL SECURITY;

-- Uniquement visible par l'équipe
CREATE POLICY "stock_team_only" ON stock
  FOR ALL USING (get_user_role() IN ('superadmin', 'team'));

ALTER TABLE stock_mouvements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "stock_mvt_team_only" ON stock_mouvements
  FOR ALL USING (get_user_role() IN ('superadmin', 'team'));

-- ══════════════════════════════════════════════════════════
-- MESSAGES
-- ══════════════════════════════════════════════════════════
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- On voit les messages qu'on a envoyés ou reçus
CREATE POLICY "messages_own" ON messages
  FOR SELECT USING (
    from_id::text = (SELECT id::text FROM utilisateurs WHERE auth_id = auth.uid())
    OR to_id::text = (SELECT id::text FROM utilisateurs WHERE auth_id = auth.uid())
  );

-- On peut envoyer des messages
CREATE POLICY "messages_insert" ON messages
  FOR INSERT WITH CHECK (
    from_id::text = (SELECT id::text FROM utilisateurs WHERE auth_id = auth.uid())
  );

-- On peut marquer ses messages comme lus
CREATE POLICY "messages_update_read" ON messages
  FOR UPDATE USING (
    to_id::text = (SELECT id::text FROM utilisateurs WHERE auth_id = auth.uid())
  );

-- ══════════════════════════════════════════════════════════
-- PARAMS COUTS
-- ══════════════════════════════════════════════════════════
ALTER TABLE params_couts ENABLE ROW LEVEL SECURITY;

-- Visible par l'équipe ET les clients (pour le configurateur de devis)
CREATE POLICY "params_select_authenticated" ON params_couts
  FOR SELECT USING (get_user_role() IN ('superadmin', 'team', 'client'));

-- Modifiable uniquement par le superadmin
CREATE POLICY "params_manage_admin" ON params_couts
  FOR ALL USING (get_user_role() = 'superadmin');

-- ══════════════════════════════════════════════════════════
-- PRICING HISTORY
-- ══════════════════════════════════════════════════════════
ALTER TABLE pricing_history ENABLE ROW LEVEL SECURITY;

-- Visible et gérable uniquement par le superadmin
CREATE POLICY "pricing_history_admin_only" ON pricing_history
  FOR ALL USING (get_user_role() = 'superadmin');

-- ══════════════════════════════════════════════════════════
-- INDEX pour performance
-- ══════════════════════════════════════════════════════════
CREATE INDEX IF NOT EXISTS idx_commandes_client_id ON commandes(client_id);
CREATE INDEX IF NOT EXISTS idx_commandes_status ON commandes(status);
CREATE INDEX IF NOT EXISTS idx_commandes_created_at ON commandes(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_utilisateurs_username ON utilisateurs(username);
CREATE INDEX IF NOT EXISTS idx_messages_to_id_read ON messages(to_id, read);
CREATE INDEX IF NOT EXISTS idx_stock_name ON stock(name);
CREATE INDEX IF NOT EXISTS idx_timeline_commande ON commande_timeline(commande_id);
