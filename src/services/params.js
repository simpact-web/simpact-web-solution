// ═══════════════════════════════════════════════════════════
// SIMPACT ERP v2 — Paramètres de comptabilité analytique
// Porté depuis params.js v1 → module ES6
// Source Supabase (table params_couts) + defaults
// ═══════════════════════════════════════════════════════════

export const DEFAULTS = {
  version: '2.0',
  updatedAt: '2026-04-09',
  updatedBy: 'Admin',

  // ── Main d'œuvre ───────────────────────────────
  mo: {
    v1000: {
      operators: 2, salaireGrut: 1100, nbMois: 14,
      chargesPct: 26.25, ppmMachine: 100, uptimePct: 65, heuresAn: 2000,
    },
    km2100: {
      operators: 1, salaireGrut: 0, nbMois: 14,
      chargesPct: 26.25, ppmMachine: 160, uptimePct: 60, heuresAn: 1500,
    },
  },

  // ── Énergie ────────────────────────────────────
  energie: { dtParClickA4: 0.002 },

  // ── Coefficient terrain ────────────────────────
  terrain: { v1000: 0.90, km2100: 0.90 },

  // ── Consommables V1000 (source Azur Colors) ────
  consoV1000: {
    cdv: 0.2281, fly: 0.2069, bro: 0.1706,
    aff: 0.2939, dep: 0.1905, ent_cl: 0.1247,
  },

  // ── Consommables KM AccurioPrint 2100 ──────────
  consoKM: { nb: 0.011 },

  // ── Prix papier DT/kg ──────────────────────────
  papier: {
    coated: {
      90: 3.48, 115: 3.48, 135: 3.48, 170: 3.65,
      200: 3.48, 250: 3.65, 300: 3.63, 350: 3.75, 400: 3.90,
    },
    offset: { 80: 3.50, 90: 3.55, 100: 3.60 },
  },

  // ── Finitions — DT/unité ───────────────────────
  finitions: {
    pelliculage_mat:      { dt: 0.10, t: 'face_sra3', label: 'Pelliculage Mat' },
    pelliculage_brillant: { dt: 0.10, t: 'face_sra3', label: 'Pelliculage Brillant' },
    coins_arrondis:       { dt: 0.020, t: 'piece', label: 'Coins arrondis' },
    vernis_uv:            { dt: 0.035, t: 'piece', label: 'Vernis UV sélectif' },
    pliage:               { dt: 0.015, t: 'piece', label: 'Pliage' },
    piqure_agrafes:       { dt: 0.08, t: 'piece', label: 'Piqûre agrafée' },
    reliure_spirale:      { dt: 0.45, t: 'piece', label: 'Reliure spirale' },
    dos_carre_colle:      { dt: 0.10, t: 'piece', label: 'Dos carré collé' },
    oeillet:              { dt: 0.050, t: 'piece', label: 'Œillet (×4)' },
  },

  // ── Prépresse / Setup — DT fixe par job ────────
  prepresse: { cdv: 12, fly: 10, bro: 18, aff: 15, ent: 8, dep: 12, liv: 20, off: 25 },

  // ── Marges commerciales ────────────────────────
  marges: {
    cdv: { paliers: [50, 100, 250, 500, 1000, 2000], marges: [0.40, 0.42, 0.45, 0.47, 0.48, 0.48], defaut: 0.45 },
    fly: { paliers: [50, 100, 250, 500, 1000, 2000], marges: [0.35, 0.43, 0.41, 0.47, 0.40, 0.32], defaut: 0.41 },
    bro: { paliers: [], marges: [], defaut: 0.53 },
    aff: { paliers: [], marges: [], defaut: 0.64 },
    ent: { paliers: [], marges: [], defaut: 0.55 },
    dep: { paliers: [25, 50, 100, 200, 500, 1000, 2000], marges: [0.38, 0.36, 0.41, 0.41, 0.46, 0.45, 0.48], defaut: 0.41 },
    liv: { paliers: [], marges: [], defaut: 0.41 },
    off: { paliers: [500, 1000, 2000, 5000, 10000], marges: [0.38, 0.42, 0.44, 0.46, 0.48], defaut: 0.42 },
  },

  // ── Gâche ──────────────────────────────────────
  gache: {
    tranches: [
      { max: 499, taux: 0.08 },
      { max: 1999, taux: 0.05 },
      { max: Infinity, taux: 0.03 },
    ],
    minimum: 10,
  },

  // ── Offset Heidelberg ──────────────────────────
  offset: {
    cd102: { prix_plaque: 22, tirage_min: 500, note: 'Heidelberg CD102-5 — 5 couleurs' },
    sm74:  { prix_plaque: 18, tirage_min: 300, note: 'Heidelberg SM74-4 — 4 couleurs' },
    gache_pct: 0.05,
    cout_calage: 8,
  },
}

// ── Utilitaires ──────────────────────────────────
export function deepMerge(base, override) {
  if (typeof override !== 'object' || override === null) return base
  const result = { ...base }
  for (const key in override) {
    if (key in base && typeof base[key] === 'object' && !Array.isArray(base[key])) {
      result[key] = deepMerge(base[key], override[key])
    } else if (override[key] !== undefined) {
      result[key] = override[key]
    }
  }
  return result
}

export function computeMO(moParams) {
  const { operators, salaireGrut, nbMois, chargesPct, ppmMachine, uptimePct, heuresAn } = moParams
  if (operators === 0 || ppmMachine === 0) return 0
  const masseSalariale = operators * salaireGrut * nbMois * (1 + chargesPct / 100)
  const capaciteClicks = ppmMachine * (uptimePct / 100) * heuresAn * 60
  return masseSalariale / capaciteClicks
}

export function computeMODetails(moParams) {
  const { operators, salaireGrut, nbMois, chargesPct, ppmMachine, uptimePct, heuresAn } = moParams
  const masseSalariale = operators * salaireGrut * nbMois * (1 + chargesPct / 100)
  const capaciteClicks = ppmMachine * (uptimePct / 100) * heuresAn * 60
  // Guard against division by zero (e.g. when operators=0 or ppmMachine=0)
  const moPerClick = capaciteClicks > 0 ? masseSalariale / capaciteClicks : 0
  return { masseSalariale, capaciteClicks, moPerClick }
}

export function computeCPC(p) {
  const moV1000 = computeMO(p.mo.v1000)
  const moKM = computeMO(p.mo.km2100)
  const E = p.energie.dtParClickA4
  const TV = p.terrain.v1000
  const TK = p.terrain.km2100
  const c = p.consoV1000
  const km = p.consoKM
  return {
    cdv:    +((c.cdv + E + moV1000) * TV).toFixed(4),
    fly:    +((c.fly + E + moV1000) * TV).toFixed(4),
    bro:    +((c.bro + E + moV1000) * TV).toFixed(4),
    aff:    +((c.aff + E + moV1000) * TV).toFixed(4),
    dep:    +((c.dep + E + moV1000) * TV).toFixed(4),
    ent_cl: +((c.ent_cl + E + moV1000) * TV).toFixed(4),
    ent_nb: +((km.nb + E + moKM) * TK).toFixed(4),
    liv_nb: +((km.nb + E + moKM) * TK).toFixed(4),
  }
}

/** Charge les paramètres : Supabase > defaults */
export function loadParams(remoteParams = null) {
  if (remoteParams) {
    return deepMerge(structuredClone(DEFAULTS), remoteParams)
  }
  return structuredClone(DEFAULTS)
}
