-- ═══════════════════════════════════════════════════════════
-- SIMPACT ERP v2 — Migration : Supabase Auth
-- Ajoute la colonne auth_id pour lier utilisateurs → Supabase Auth
-- ═══════════════════════════════════════════════════════════

-- 1. Ajouter la colonne auth_id à la table utilisateurs
ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS auth_id UUID UNIQUE REFERENCES auth.users(id);

-- 2. Créer un index pour les lookups rapides
CREATE INDEX IF NOT EXISTS idx_utilisateurs_auth_id ON utilisateurs(auth_id);
