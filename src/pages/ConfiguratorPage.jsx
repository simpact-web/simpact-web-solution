import { useState, useEffect, useMemo } from 'react'
import { Calculator, Package } from 'lucide-react'
import { buildCatalog, compute, computeAllTiers } from '@/services/pricing'
import { DEFAULTS, loadParams } from '@/services/params'
import { getCostParams } from '@/services/db'
import { formatDT } from '@/lib/utils'
import { useToast } from '@/contexts/ToastContext'
import Spinner from '@/components/ui/Spinner'

export default function ConfiguratorPage() {
  const toast = useToast()
  const [params, setParams] = useState(DEFAULTS)
  const [loading, setLoading] = useState(true)
  const [productId, setProductId] = useState('cdv')
  const [state, setState] = useState({
    fi: 0, pa: 0, pa2: 0, co: 0, mi: 0, bi: 0, cov: 0,
    pages: 16, fins: [], pell: null, qty: 500, disc: 0
  })

  // Charger les paramètres de coûts depuis Supabase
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

  // Catalogue reconstruit à chaque changement de paramètres
  const catalog = useMemo(() => buildCatalog(params), [params])
  const product = useMemo(
    () => catalog.find(p => p.id === productId) || catalog[0],
    [catalog, productId]
  )

  // Réinitialiser les sélecteurs quand on change de produit
  useEffect(() => {
    setState(s => ({
      ...s, fi: 0, pa: 0, pa2: 0, co: 0, mi: 0, bi: 0, cov: 0,
      fins: [], pell: null,
      qty: product?.qty?.[Math.floor(product.qty.length / 2)] || 500
    }))
  }, [productId])

  // Résultat principal + tous les paliers
  const result = useMemo(() => compute(product, state, params), [product, state, params])
  const tiers = useMemo(() => computeAllTiers(product, state, params), [product, state, params])

  const toggleFinition = (finId) => {
    setState(s => ({
      ...s,
      fins: s.fins.includes(finId)
        ? s.fins.filter(f => f !== finId)
        : [...s.fins, finId]
    }))
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 64 }}>
        <Spinner />
      </div>
    )
  }

  return (
    <>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: '1.3rem', fontWeight: 600 }}>Configurateur de prix</h1>
        <p style={{ color: 'var(--muted)', marginTop: 4, fontSize: '.88rem' }}>
          Moteur de tarification SIMPACT — calcul en temps réel
        </p>
      </div>

      {/* Sélecteur de produit */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 10 }}>
          {catalog.map(p => (
            <button
              key={p.id}
              type="button"
              onClick={() => setProductId(p.id)}
              className={`btn ${productId === p.id ? 'btn-primary' : 'btn-ghost'}`}
              style={{ justifyContent: 'flex-start', gap: 8 }}
            >
              <span style={{ fontSize: '1.1rem' }}>{p.icon}</span>
              <span>{p.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* ── Colonne options ─────────────────────── */}
        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Package size={18} /> Options
          </h3>

          {/* Machine (offset uniquement) */}
          {product.machines && (
            <div className="form-row">
              <label>Machine</label>
              <select value={state.mi} onChange={e => setState({ ...state, mi: +e.target.value })}>
                {product.machines.map((m, i) => <option key={m.id} value={i}>{m.label}</option>)}
              </select>
            </div>
          )}

          {/* Format */}
          <div className="form-row">
            <label>Format</label>
            <select value={state.fi} onChange={e => setState({ ...state, fi: +e.target.value })}>
              {product.formats.map((f, i) => <option key={i} value={i}>{f.label}</option>)}
            </select>
          </div>

          {/* Papiers brochure : couverture + intérieur */}
          {product.type === 'booklet' && (
            <>
              <div className="form-row">
                <label>Papier couverture</label>
                <select value={state.pa2} onChange={e => setState({ ...state, pa2: +e.target.value })}>
                  {product.cPapers.map((p, i) => <option key={p.id} value={i}>{p.label}</option>)}
                </select>
              </div>
              <div className="form-row">
                <label>Papier intérieur</label>
                <select value={state.pa} onChange={e => setState({ ...state, pa: +e.target.value })}>
                  {product.iPapers.map((p, i) => <option key={p.id} value={i}>{p.label}</option>)}
                </select>
              </div>
              <div className="form-row">
                <label>Type couverture</label>
                <select value={state.cov} onChange={e => setState({ ...state, cov: +e.target.value })}>
                  {product.covTypes.map((c, i) => <option key={c.id} value={i}>{c.label}</option>)}
                </select>
              </div>
              <div className="form-row">
                <label>Reliure</label>
                <select value={state.bi} onChange={e => setState({ ...state, bi: +e.target.value })}>
                  {product.bindings.map((b, i) => <option key={b.id} value={i}>{b.label}</option>)}
                </select>
              </div>
              <div className="form-row">
                <label>Pages intérieur (hors couv.)</label>
                <input type="number" min="4" step="4" value={state.pages}
                  onChange={e => setState({ ...state, pages: +e.target.value || 16 })} />
              </div>
            </>
          )}

          {/* Papiers livre */}
          {product.type === 'book' && (
            <>
              <div className="form-row">
                <label>Papier couverture</label>
                <select value={state.pa2} onChange={e => setState({ ...state, pa2: +e.target.value })}>
                  {product.cPapers.map((p, i) => <option key={p.id} value={i}>{p.label}</option>)}
                </select>
              </div>
              <div className="form-row">
                <label>Papier intérieur</label>
                <select value={state.pa} onChange={e => setState({ ...state, pa: +e.target.value })}>
                  {product.papers.map((p, i) => <option key={p.id} value={i}>{p.label}</option>)}
                </select>
              </div>
              <div className="form-row">
                <label>Type couverture</label>
                <select value={state.cov} onChange={e => setState({ ...state, cov: +e.target.value })}>
                  {product.covTypes.map((c, i) => <option key={c.id} value={i}>{c.label}</option>)}
                </select>
              </div>
              <div className="form-row">
                <label>Reliure</label>
                <select value={state.bi} onChange={e => setState({ ...state, bi: +e.target.value })}>
                  {product.bindings.map((b, i) => <option key={b.id} value={i}>{b.label}</option>)}
                </select>
              </div>
              <div className="form-row">
                <label>Pages intérieur</label>
                <input type="number" min="16" step="4" value={state.pages}
                  onChange={e => setState({ ...state, pages: +e.target.value || 48 })} />
              </div>
            </>
          )}

          {/* Papier standard */}
          {(product.type === 'std' || product.type === 'offset') && (
            <div className="form-row">
              <label>Papier</label>
              <select value={state.pa} onChange={e => setState({ ...state, pa: +e.target.value })}>
                {product.papers.map((p, i) => <option key={p.id} value={i}>{p.label}</option>)}
              </select>
            </div>
          )}

          {/* Couleurs */}
          <div className="form-row">
            <label>Impression</label>
            <select value={state.co} onChange={e => setState({ ...state, co: +e.target.value })}>
              {product.colors.map((c, i) => <option key={c.id} value={i}>{c.label}</option>)}
            </select>
          </div>

          {/* Finitions (std + offset) */}
          {(product.type === 'std' || product.type === 'offset') && product.fins && product.fins.length > 0 && (
            <div className="form-row">
              <label>Finitions</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {product.fins.map(f => (
                  <label key={f.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '.88rem', cursor: 'pointer' }}>
                    <input type="checkbox"
                      checked={state.fins.includes(f.id)}
                      onChange={() => toggleFinition(f.id)} />
                    {f.label}
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Pelliculage couv (brochure/livre) */}
          {(product.type === 'booklet' || product.type === 'book') && (
            <div className="form-row">
              <label>Pelliculage couverture</label>
              <select value={state.pell || ''} onChange={e => setState({ ...state, pell: e.target.value || null })}>
                <option value="">Aucun</option>
                <option value="pm">Pelliculage Mat</option>
                <option value="pb">Pelliculage Brillant</option>
              </select>
            </div>
          )}

          {/* Quantité */}
          <div className="form-row">
            <label>Quantité</label>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input type="number" min="1" value={state.qty}
                onChange={e => setState({ ...state, qty: +e.target.value || 1 })}
                style={{ flex: 1 }} />
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {product.qty.map(q => (
                  <button key={q} type="button" className="btn btn-ghost"
                    onClick={() => setState({ ...state, qty: q })}
                    style={{ padding: '4px 10px', fontSize: '.75rem' }}>
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Remise */}
          <div className="form-row">
            <label>Remise commerciale (%)</label>
            <input type="number" min="0" max="50" step="1" value={state.disc}
              onChange={e => setState({ ...state, disc: +e.target.value || 0 })} />
          </div>
        </div>

        {/* ── Colonne résultat ─────────────────────── */}
        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Calculator size={18} /> Résultat
          </h3>

          {!result ? (
            <div className="empty-state">
              <p>Ajustez les options pour obtenir un prix.</p>
            </div>
          ) : (
            <>
              {/* Prix principal */}
              <div style={{
                background: 'linear-gradient(135deg, var(--navy-deepest), var(--navy))',
                color: 'white', padding: 24, borderRadius: 12, marginBottom: 16, textAlign: 'center'
              }}>
                <div style={{ fontSize: '.78rem', opacity: .75, textTransform: 'uppercase', letterSpacing: '.05em' }}>
                  Prix TTC
                </div>
                <div style={{ fontSize: '2.2rem', fontWeight: 700, color: 'var(--gold)', margin: '6px 0' }}>
                  {formatDT(result.finalTTC)}
                </div>
                <div style={{ fontSize: '.82rem', opacity: .85 }}>
                  HT : {formatDT(result.finalHT)} · Unitaire : {formatDT(result.unit)}
                </div>
              </div>

              {/* Infos techniques */}
              <div style={{ background: 'var(--bg-subtle)', padding: 12, borderRadius: 8, marginBottom: 16, fontSize: '.82rem', lineHeight: 1.6 }}>
                <div><strong>Imposition :</strong> {result.info}</div>
                <div><strong>Feuilles :</strong> {result.sheetInfo}</div>
                <div><strong>Marge :</strong> {Math.round(result.margin * 100)}%
                  {result.disc > 0 && <> · <strong>Remise :</strong> −{result.disc}%</>}
                </div>
              </div>

              {/* Décomposition des coûts */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: '.78rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em', color: 'var(--muted)', marginBottom: 8 }}>
                  Décomposition
                </div>
                <table style={{ width: '100%', fontSize: '.85rem' }}>
                  <tbody>
                    <tr><td>Papier</td><td style={{ textAlign: 'right' }}>{formatDT(result.paperCost)}</td></tr>
                    <tr><td>Machine / impression</td><td style={{ textAlign: 'right' }}>{formatDT(result.machineCost || (result.plaqueCost + result.calCost) || 0)}</td></tr>
                    {result.bindingCost > 0 && <tr><td>Reliure</td><td style={{ textAlign: 'right' }}>{formatDT(result.bindingCost)}</td></tr>}
                    {result.pellCost > 0 && <tr><td>{result.pellLabel}</td><td style={{ textAlign: 'right' }}>{formatDT(result.pellCost)}</td></tr>}
                    {result.fc > 0 && <tr><td>Finitions</td><td style={{ textAlign: 'right' }}>{formatDT(result.fc)}</td></tr>}
                    <tr><td>Prépresse</td><td style={{ textAlign: 'right' }}>{formatDT(result.setup)}</td></tr>
                    <tr style={{ borderTop: '1px solid var(--border)', fontWeight: 600 }}>
                      <td style={{ paddingTop: 6 }}>Coût total</td>
                      <td style={{ textAlign: 'right', paddingTop: 6 }}>{formatDT(result.tot)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Grille multi-quantité */}
              <div>
                <div style={{ fontSize: '.78rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em', color: 'var(--muted)', marginBottom: 8 }}>
                  Tarifs dégressifs
                </div>
                <table style={{ width: '100%', fontSize: '.82rem' }}>
                  <thead>
                    <tr style={{ color: 'var(--muted)' }}>
                      <th style={{ textAlign: 'left' }}>Qté</th>
                      <th style={{ textAlign: 'right' }}>Prix TTC</th>
                      <th style={{ textAlign: 'right' }}>Unitaire</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tiers.map((t, i) => t && (
                      <tr key={i}
                        style={{
                          background: product.qty[i] === state.qty ? 'rgba(201,168,76,0.12)' : 'transparent',
                          cursor: 'pointer'
                        }}
                        onClick={() => setState({ ...state, qty: product.qty[i] })}>
                        <td style={{ padding: '4px 0' }}>{product.qty[i]}</td>
                        <td style={{ textAlign: 'right' }}>{formatDT(t.finalTTC)}</td>
                        <td style={{ textAlign: 'right', color: 'var(--muted)' }}>{formatDT(t.unit)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  )
}
