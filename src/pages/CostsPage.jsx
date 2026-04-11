import { useState, useEffect } from 'react'
import { Save, RefreshCw, Info, AlertTriangle } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import { DEFAULTS, loadParams, computeMODetails, computeCPC } from '@/services/params'
import { getCostParams, saveCostParams } from '@/services/db'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/contexts/ToastContext'
import { formatDT, formatDateTime } from '@/lib/utils'
import Spinner from '@/components/ui/Spinner'

export default function CostsPage() {
  const { user, isAdmin } = useAuth()
  const toast = useToast()
  const [params, setParams] = useState(DEFAULTS)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showResetConfirm, setShowResetConfirm] = useState(false)

  useEffect(() => {
    ;(async () => {
      try {
        const remote = await getCostParams()
        setParams(loadParams(remote))
      } catch (e) {
        toast.warning('Paramètres par défaut chargés')
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  const updateMo = (machine, field, value) => {
    setParams(p => ({
      ...p,
      mo: { ...p.mo, [machine]: { ...p.mo[machine], [field]: +value || 0 } }
    }))
  }
  const updatePapier = (type, grammage, value) => {
    setParams(p => ({
      ...p,
      papier: { ...p.papier, [type]: { ...p.papier[type], [grammage]: +value || 0 } }
    }))
  }
  const updateFinition = (key, value) => {
    setParams(p => ({
      ...p,
      finitions: { ...p.finitions, [key]: { ...p.finitions[key], dt: +value || 0 } }
    }))
  }
  const updatePrepresse = (productId, value) => {
    setParams(p => ({
      ...p,
      prepresse: { ...p.prepresse, [productId]: +value || 0 }
    }))
  }
  const updateMargeDefaut = (productId, value) => {
    setParams(p => ({
      ...p,
      marges: {
        ...p.marges,
        [productId]: { ...p.marges[productId], defaut: (+value || 0) / 100 }
      }
    }))
  }

  const handleSave = async () => {
    if (!isAdmin) {
      toast.error('Seul un administrateur peut modifier les paramètres')
      return
    }
    setSaving(true)
    try {
      const toSave = {
        ...params,
        updatedAt: new Date().toISOString().slice(0, 10),
        updatedBy: user?.email || 'admin'
      }
      await saveCostParams(toSave, user?.id)
      toast.success('Paramètres enregistrés')
    } catch (e) {
      toast.error('Erreur lors de l\'enregistrement : ' + e.message)
    } finally {
      setSaving(false)
    }
  }

  const handleReset = () => {
    setShowResetConfirm(true)
  }

  const confirmReset = () => {
    setParams(loadParams(null))
    setShowResetConfirm(false)
    toast.info('Paramètres réinitialisés (non sauvegardés)')
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 64 }}>
        <Spinner />
      </div>
    )
  }

  const moV1000 = computeMODetails(params.mo.v1000)
  const moKM = computeMODetails(params.mo.km2100)
  const cpc = computeCPC(params)

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: '1.3rem', fontWeight: 600 }}>Paramètres de coûts</h1>
          <p style={{ color: 'var(--muted)', marginTop: 4, fontSize: '.88rem' }}>
            Dernière mise à jour : {params.updatedAt} · par {params.updatedBy}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-ghost" onClick={handleReset}>
            <RefreshCw size={16} /> Réinitialiser
          </button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving || !isAdmin}>
            <Save size={16} /> {saving ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      </div>

      {!isAdmin && (
        <div className="card" style={{ background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.25)', marginBottom: 20 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: '.9rem' }}>
            <Info size={18} style={{ color: '#f59e0b' }} />
            Lecture seule — seul un administrateur peut modifier les paramètres.
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* ── Main d'œuvre V1000 ─────────────────── */}
        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 12 }}>
            Main d'œuvre — V1000 (couleur)
          </h3>
          <div className="form-row">
            <label>Opérateurs</label>
            <input type="number" value={params.mo.v1000.operators}
              onChange={e => updateMo('v1000', 'operators', e.target.value)} disabled={!isAdmin} />
          </div>
          <div className="form-row">
            <label>Salaire brut (DT)</label>
            <input type="number" value={params.mo.v1000.salaireGrut}
              onChange={e => updateMo('v1000', 'salaireGrut', e.target.value)} disabled={!isAdmin} />
          </div>
          <div className="form-row">
            <label>Nb mois</label>
            <input type="number" value={params.mo.v1000.nbMois}
              onChange={e => updateMo('v1000', 'nbMois', e.target.value)} disabled={!isAdmin} />
          </div>
          <div className="form-row">
            <label>Charges (%)</label>
            <input type="number" step="0.1" value={params.mo.v1000.chargesPct}
              onChange={e => updateMo('v1000', 'chargesPct', e.target.value)} disabled={!isAdmin} />
          </div>
          <div className="form-row">
            <label>PPM machine</label>
            <input type="number" value={params.mo.v1000.ppmMachine}
              onChange={e => updateMo('v1000', 'ppmMachine', e.target.value)} disabled={!isAdmin} />
          </div>
          <div className="form-row">
            <label>Uptime (%)</label>
            <input type="number" value={params.mo.v1000.uptimePct}
              onChange={e => updateMo('v1000', 'uptimePct', e.target.value)} disabled={!isAdmin} />
          </div>
          <div style={{ background: 'var(--bg-subtle)', padding: 10, borderRadius: 6, fontSize: '.82rem', marginTop: 8 }}>
            <div>Masse salariale : <strong>{formatDT(moV1000.masseSalariale)}</strong>/an</div>
            <div>Capacité : <strong>{Math.round(moV1000.capaciteClicks).toLocaleString()}</strong> clicks/an</div>
            <div>Coût MO / click : <strong>{moV1000.moPerClick.toFixed(5)} DT</strong></div>
          </div>
        </div>

        {/* ── Main d'œuvre KM2100 ─────────────────── */}
        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 12 }}>
            Main d'œuvre — KM2100 (N&B)
          </h3>
          <div className="form-row">
            <label>Opérateurs</label>
            <input type="number" value={params.mo.km2100.operators}
              onChange={e => updateMo('km2100', 'operators', e.target.value)} disabled={!isAdmin} />
          </div>
          <div className="form-row">
            <label>Salaire brut (DT)</label>
            <input type="number" value={params.mo.km2100.salaireGrut}
              onChange={e => updateMo('km2100', 'salaireGrut', e.target.value)} disabled={!isAdmin} />
          </div>
          <div className="form-row">
            <label>PPM machine</label>
            <input type="number" value={params.mo.km2100.ppmMachine}
              onChange={e => updateMo('km2100', 'ppmMachine', e.target.value)} disabled={!isAdmin} />
          </div>
          <div className="form-row">
            <label>Uptime (%)</label>
            <input type="number" value={params.mo.km2100.uptimePct}
              onChange={e => updateMo('km2100', 'uptimePct', e.target.value)} disabled={!isAdmin} />
          </div>
          <div className="form-row">
            <label>Heures/an</label>
            <input type="number" value={params.mo.km2100.heuresAn}
              onChange={e => updateMo('km2100', 'heuresAn', e.target.value)} disabled={!isAdmin} />
          </div>
          <div style={{ background: 'var(--bg-subtle)', padding: 10, borderRadius: 6, fontSize: '.82rem', marginTop: 8 }}>
            <div>Coût MO / click : <strong>{moKM.moPerClick.toFixed(5)} DT</strong></div>
          </div>
        </div>

        {/* ── Prix papier ─────────────────────────── */}
        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 12 }}>Prix papier (DT/kg)</h3>
          <div style={{ fontSize: '.82rem', fontWeight: 600, marginBottom: 6, color: 'var(--muted)' }}>
            Couché (mat / brillant)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 16 }}>
            {Object.keys(params.papier.coated).map(g => (
              <div key={g}>
                <label style={{ fontSize: '.78rem', color: 'var(--muted)' }}>{g}g</label>
                <input type="number" step="0.01" value={params.papier.coated[g]}
                  onChange={e => updatePapier('coated', g, e.target.value)} disabled={!isAdmin} />
              </div>
            ))}
          </div>
          <div style={{ fontSize: '.82rem', fontWeight: 600, marginBottom: 6, color: 'var(--muted)' }}>
            Offset
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
            {Object.keys(params.papier.offset).map(g => (
              <div key={g}>
                <label style={{ fontSize: '.78rem', color: 'var(--muted)' }}>{g}g</label>
                <input type="number" step="0.01" value={params.papier.offset[g]}
                  onChange={e => updatePapier('offset', g, e.target.value)} disabled={!isAdmin} />
              </div>
            ))}
          </div>
        </div>

        {/* ── Finitions ───────────────────────────── */}
        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 12 }}>Finitions (DT/unité)</h3>
          {Object.entries(params.finitions).map(([key, f]) => (
            <div key={key} className="form-row">
              <label>{f.label}</label>
              <input type="number" step="0.001" value={f.dt}
                onChange={e => updateFinition(key, e.target.value)} disabled={!isAdmin} />
            </div>
          ))}
        </div>

        {/* ── Prépresse & marges ──────────────────── */}
        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 12 }}>
            Prépresse (DT/job)
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
            {Object.entries(params.prepresse).map(([key, val]) => (
              <div key={key}>
                <label style={{ fontSize: '.78rem', color: 'var(--muted)', textTransform: 'uppercase' }}>{key}</label>
                <input type="number" value={val}
                  onChange={e => updatePrepresse(key, e.target.value)} disabled={!isAdmin} />
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 12 }}>
            Marges par défaut (%)
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
            {Object.entries(params.marges).map(([key, m]) => (
              <div key={key}>
                <label style={{ fontSize: '.78rem', color: 'var(--muted)', textTransform: 'uppercase' }}>{key}</label>
                <input type="number" step="1" value={Math.round(m.defaut * 100)}
                  onChange={e => updateMargeDefaut(key, e.target.value)} disabled={!isAdmin} />
              </div>
            ))}
          </div>
        </div>

        {/* ── Coûts par click calculés ────────────── */}
        <div className="card" style={{ gridColumn: '1 / -1' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 12 }}>
            Coûts par click calculés (DT/A4)
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
            {Object.entries(cpc).map(([key, value]) => (
              <div key={key} style={{
                background: 'var(--bg-subtle)', padding: 12, borderRadius: 8, textAlign: 'center'
              }}>
                <div style={{ fontSize: '.72rem', color: 'var(--muted)', textTransform: 'uppercase' }}>{key}</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--gold)', marginTop: 4 }}>
                  {value.toFixed(4)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal confirmation réinitialisation */}
      {showResetConfirm && (
        <Modal title="Réinitialiser les paramètres" onClose={() => setShowResetConfirm(false)}>
          <div className="modal-body">
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <AlertTriangle size={20} style={{ color: '#f59e0b', flexShrink: 0, marginTop: 2 }} />
              <div>
                <p style={{ fontWeight: 500 }}>
                  Réinitialiser tous les paramètres aux valeurs par défaut ?
                </p>
                <p style={{ color: 'var(--muted)', marginTop: 8, fontSize: '.88rem' }}>
                  Cette action remet les paramètres en mémoire — vos modifications seront perdues
                  si vous n'avez pas sauvegardé.
                </p>
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={() => setShowResetConfirm(false)}>Annuler</button>
            <button className="btn btn-danger" onClick={confirmReset}>Réinitialiser</button>
          </div>
        </Modal>
      )}
    </>
  )
}
