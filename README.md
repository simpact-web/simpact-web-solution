# SIMPACT ERP v2

ERP pour imprimerie digitale — React + Vite + Supabase Auth

## Installation (3 étapes)

### 1. Cloner et installer
```bash
git clone https://github.com/VOTRE-USER/simpact-erp-v2.git
cd simpact-erp-v2
npm install
```

### 2. Configurer Supabase
Copiez `.env.example` en `.env` et remplissez vos identifiants :
```bash
cp .env.example .env
```
Puis éditez `.env` avec votre URL et clé Supabase.

### 3. Appliquer les migrations SQL
Dans le dashboard Supabase (SQL Editor), exécutez dans l'ordre :
1. `sql/001_add_auth_id.sql` — Ajoute le lien vers Supabase Auth
2. `sql/002_secure_rls.sql` — Politiques de sécurité renforcées + index

### 4. Lancer
```bash
npm run dev
```
L'application s'ouvre sur http://localhost:3000

## Structure du projet

```
src/
├── components/          Composants réutilisables
│   ├── layout/          Sidebar, Topbar, Layout, ProtectedRoute
│   └── ui/              KpiCard, StatusBadge, Modal, Spinner
├── constants/           Statuts, rôles, produits, navigation
├── contexts/            AuthContext (Supabase Auth), ToastContext
├── hooks/               Hooks personnalisés (à venir)
├── lib/                 supabase.js (client), utils.js (helpers)
├── pages/               Une page par route
├── services/            db.js — couche d'accès aux données
└── App.jsx              Routing principal
```

## Ce qui a changé vs v1

| Aspect | v1 | v2 |
|--------|----|----|
| Auth | Mots de passe en clair + fallback codé en dur | Supabase Auth (bcrypt automatique) |
| RLS | Tout ouvert (anon full access) | Politiques par rôle (auth.uid()) |
| Code | JS inline dans HTML (1764 lignes/fichier) | Composants React séparés |
| Config | Clés Supabase dans le code | Variables d'environnement (.env) |
| Mapping DB | Dupliqué 20+ fois | Centralisé dans utils.js |
| Constantes | Chaînes répétées 100+ fois | Fichier constants/index.js |
| Erreurs | console.error invisible | Notifications toast visibles |
| Messages | localStorage (perdu si cache vidé) | Supabase (persistant) |

## Déploiement

```bash
npm run build    # Génère le dossier dist/
```

Déployez `dist/` sur Vercel, Netlify, ou tout hébergeur statique.
