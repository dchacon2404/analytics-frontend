import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  getDatasets,
  getSummary,
  getTopN,
  getTimeseries,
  getComparison,
} from '../services/api'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid,
} from 'recharts'

export default function Dashboard() {
  const navigate = useNavigate()

  const [datasets, setDatasets]     = useState([])
  const [selected, setSelected]     = useState(null)
  const [summary, setSummary]       = useState(null)
  const [topData, setTopData]       = useState([])
  const [timeData, setTimeData]     = useState([])
  const [insights, setInsights]     = useState([])
  const [loading, setLoading]       = useState(false)
  const [error, setError]           = useState(null)

  // columnas detectadas del summary
  const [numericCols, setNumericCols]   = useState([])
  const [categoryCols, setCategoryCols] = useState([])

  // columnas seleccionadas para los gráficos
  const [selectedMetric, setSelectedMetric]   = useState('')
  const [selectedGroupBy, setSelectedGroupBy] = useState('')
  const [selectedPeriod, setSelectedPeriod]   = useState('day')

  useEffect(() => { fetchDatasets() }, [])

  const fetchDatasets = async () => {
    try {
      const data = await getDatasets()
      setDatasets(Array.isArray(data) ? data : [])
    } catch {
      setDatasets([])
    }
  }

  // Cuando cambia el dataset: cargar summary y detectar columnas
  const handleDatasetChange = async (id) => {
    if (!id) return
    setSelected(id)
    setLoading(true)
    setError(null)
    setSummary(null)
    setTopData([])
    setTimeData([])
    setInsights([])
    setNumericCols([])
    setCategoryCols([])
    setSelectedMetric('')
    setSelectedGroupBy('')

    try {
      const s = await getSummary(id)
      setSummary(s)

      // Columnas numéricas vienen del summary
      const nums = s.columns?.map(c => c.column) || []
      setNumericCols(nums)

      // Detectar columnas categóricas: las que NO son numéricas ni fecha
      // Las columnas del summary son numéricas; las categóricas son las que
      // no aparecen allí. Las obtenemos del primer row si hay datos.
      // Por ahora usamos heurística: columnas con "name","category","product",
      // "city","region","type","status" en el nombre
      const categoryHints = ['name','category','product','city','region',
                             'type','status','label','brand','country',
                             'cliente','producto','ciudad','categoria']
      // No tenemos acceso directo a las columnas categóricas desde summary,
      // pero el backend sí las tiene. Vamos a hacer una prueba de topn
      // con cada columna numérica como metric y la primera categórica que
      // encontremos. Por simplicidad exponemos las numéricas para metric
      // y dejamos group_by libre para escribir.
      if (nums.length > 0) {
        setSelectedMetric(nums[0])
      }

    } catch (err) {
      setError(err.response?.data?.detail || 'Error al cargar el dataset')
    } finally {
      setLoading(false)
    }
  }

  // Cargar gráficos cuando el usuario confirma columnas
  const loadCharts = async () => {
    if (!selected) return
    setLoading(true)
    setError(null)
    setTopData([])
    setTimeData([])
    setInsights([])

    try {
      // Top N (solo si hay group_by)
      if (selectedGroupBy && selectedMetric) {
        try {
          const t = await getTopN(selected, selectedGroupBy, selectedMetric)
          setTopData(t.data || [])
        } catch {
          setTopData([])
        }
      }

      // Timeseries (solo si hay fecha en el dataset)
      if (selectedMetric && summary?.date_range) {
        try {
          const ts = await getTimeseries(selected, selectedMetric, selectedPeriod)
          setTimeData(ts.data || [])
        } catch {
          setTimeData([])
        }
      }

      // Insights de comparación para cada columna numérica (máx 3)
      const cols = numericCols.slice(0, 3)
      const insightResults = []
      for (const col of cols) {
        try {
          const c = await getComparison(selected, col)
          insightResults.push(c)
        } catch { /* columna sin datos de fecha, skip */ }
      }
      setInsights(insightResults)

    } catch (err) {
      setError(err.response?.data?.detail || 'Error al cargar gráficos')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    window.location.reload()
  }

  return (
    <div style={styles.page}>

      {/* ── HEADER ── */}
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <span style={styles.logo}>◈</span>
          <span style={styles.appName}>Analytics</span>
        </div>
        <div style={styles.headerRight}>
          <button style={styles.navBtn} onClick={() => navigate('/datasets')}>
            Mis Datasets
          </button>
          <button style={styles.logoutBtn} onClick={handleLogout}>
            Salir
          </button>
        </div>
      </div>

      <div style={styles.body}>

        {/* ── SELECTOR DE DATASET ── */}
        <div style={styles.section}>
          <h2 style={styles.sectionTitle}>Dataset</h2>
          <div style={styles.row}>
            <select
              style={styles.select}
              onChange={(e) => handleDatasetChange(e.target.value)}
              defaultValue=""
            >
              <option value="" disabled>Selecciona un dataset...</option>
              {datasets.map(d => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.total_rows} filas)
                </option>
              ))}
            </select>
            {datasets.length === 0 && (
              <button style={styles.primaryBtn} onClick={() => navigate('/datasets')}>
                + Subir primer dataset
              </button>
            )}
          </div>
        </div>

        {/* ── SUMMARY CARDS ── */}
        {summary && (
          <>
            <div style={styles.cards}>
              <div style={styles.card}>
                <p style={styles.cardLabel}>Filas</p>
                <p style={styles.cardValue}>{summary.total_rows?.toLocaleString()}</p>
              </div>
              <div style={styles.card}>
                <p style={styles.cardLabel}>Columnas numéricas</p>
                <p style={styles.cardValue}>{numericCols.length}</p>
              </div>
              {summary.date_range && (
                <div style={{ ...styles.card, gridColumn: 'span 2' }}>
                  <p style={styles.cardLabel}>Rango de fechas</p>
                  <p style={styles.cardValue}>
                    {summary.date_range.from} → {summary.date_range.to}
                  </p>
                </div>
              )}
            </div>

            {/* Detalle columnas */}
            <div style={styles.section}>
              <h3 style={styles.subTitle}>Columnas detectadas</h3>
              <div style={styles.colGrid}>
                {summary.columns?.map(col => (
                  <div key={col.column} style={styles.colCard}>
                    <p style={styles.colName}>{col.column}</p>
                    <p style={styles.colStat}>Suma: <b>{col.sum?.toLocaleString()}</b></p>
                    <p style={styles.colStat}>Prom: <b>{col.avg?.toLocaleString()}</b></p>
                    <p style={styles.colStat}>Máx: <b>{col.max?.toLocaleString()}</b></p>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ── CONFIGURAR GRÁFICOS ── */}
        {numericCols.length > 0 && (
          <div style={styles.section}>
            <h2 style={styles.sectionTitle}>Configurar gráficos</h2>
            <div style={styles.configRow}>

              <div style={styles.configField}>
                <label style={styles.label}>Métrica (columna numérica)</label>
                <select
                  style={styles.select}
                  value={selectedMetric}
                  onChange={e => setSelectedMetric(e.target.value)}
                >
                  {numericCols.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div style={styles.configField}>
                <label style={styles.label}>Agrupar por (columna categórica)</label>
                <input
                  style={styles.input}
                  placeholder="ej: producto, ciudad, categoría..."
                  value={selectedGroupBy}
                  onChange={e => setSelectedGroupBy(e.target.value)}
                />
              </div>

              {summary?.date_range && (
                <div style={styles.configField}>
                  <label style={styles.label}>Período</label>
                  <select
                    style={styles.select}
                    value={selectedPeriod}
                    onChange={e => setSelectedPeriod(e.target.value)}
                  >
                    <option value="day">Día</option>
                    <option value="week">Semana</option>
                    <option value="month">Mes</option>
                  </select>
                </div>
              )}

              <div style={styles.configField}>
                <label style={styles.label}>&nbsp;</label>
                <button style={styles.primaryBtn} onClick={loadCharts} disabled={loading}>
                  {loading ? 'Cargando...' : 'Ver gráficos →'}
                </button>
              </div>

            </div>
          </div>
        )}

        {/* ── ERROR ── */}
        {error && <p style={styles.error}>{error}</p>}

        {/* ── INSIGHTS ── */}
        {insights.length > 0 && (
          <div style={styles.section}>
            <h2 style={styles.sectionTitle}>Insights automáticos</h2>
            <div style={styles.insightGrid}>
              {insights.map((ins, i) => (
                <div
                  key={i}
                  style={{
                    ...styles.insightCard,
                    borderLeft: `3px solid ${
                      ins.change?.trend === 'subio' ? '#22c55e' :
                      ins.change?.trend === 'bajo'  ? '#ef4444' : '#64748b'
                    }`
                  }}
                >
                  <p style={styles.insightText}>{ins.insight}</p>
                  <div style={styles.insightMeta}>
                    <span>{ins.current_month?.label}: <b>{ins.current_month?.total?.toLocaleString()}</b></span>
                    {ins.change?.percent != null && (
                      <span style={{
                        color: ins.change.trend === 'subio' ? '#22c55e' : '#ef4444',
                        fontWeight: 600
                      }}>
                        {ins.change.percent > 0 ? '+' : ''}{ins.change.percent}%
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── GRÁFICO TOP N ── */}
        {topData.length > 0 && (
          <div style={styles.section}>
            <h2 style={styles.sectionTitle}>
              Top por {selectedGroupBy} — {selectedMetric}
            </h2>
            <div style={styles.chartBox}>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={topData} margin={{ top: 5, right: 20, left: 0, bottom: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2d3148" />
                  <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 12 }} angle={-35} textAnchor="end" />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <Tooltip contentStyle={{ background: '#1a1d27', border: '1px solid #2d3148', color: '#e2e8f0' }} />
                  <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* ── GRÁFICO TIMESERIES ── */}
        {timeData.length > 0 && (
          <div style={styles.section}>
            <h2 style={styles.sectionTitle}>
              {selectedMetric} en el tiempo ({selectedPeriod})
            </h2>
            <div style={styles.chartBox}>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={timeData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2d3148" />
                  <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <Tooltip contentStyle={{ background: '#1a1d27', border: '1px solid #2d3148', color: '#e2e8f0' }} />
                  <Line type="monotone" dataKey="value" stroke="#6366f1" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Estado vacío */}
        {!selected && datasets.length > 0 && (
          <div style={styles.empty}>
            <p>Selecciona un dataset arriba para ver el análisis</p>
          </div>
        )}

      </div>
    </div>
  )
}

/* ── ESTILOS ── */
const styles = {
  page: {
    background: '#0f1117',
    minHeight: '100vh',
    color: '#e2e8f0',
    fontFamily: 'system-ui, sans-serif',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 32px',
    borderBottom: '1px solid #2d3148',
    background: '#0f1117',
    position: 'sticky',
    top: 0,
    zIndex: 10,
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: 10 },
  logo: { fontSize: 22, color: '#6366f1' },
  appName: { fontSize: 18, fontWeight: 700, color: '#e2e8f0' },
  headerRight: { display: 'flex', gap: 10 },
  navBtn: {
    background: 'transparent',
    border: '1px solid #2d3148',
    color: '#94a3b8',
    padding: '8px 16px',
    borderRadius: 8,
    cursor: 'pointer',
    fontSize: 14,
  },
  logoutBtn: {
    background: 'transparent',
    border: '1px solid #ef4444',
    color: '#ef4444',
    padding: '8px 16px',
    borderRadius: 8,
    cursor: 'pointer',
    fontSize: 14,
  },
  body: { padding: '32px', maxWidth: 1100, margin: '0 auto' },
  section: { marginBottom: 36 },
  sectionTitle: { fontSize: 18, fontWeight: 600, color: '#e2e8f0', marginBottom: 16 },
  subTitle: { fontSize: 14, fontWeight: 600, color: '#94a3b8', marginBottom: 12 },
  row: { display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' },
  select: {
    background: '#1a1d27',
    border: '1px solid #2d3148',
    color: '#e2e8f0',
    padding: '10px 14px',
    borderRadius: 8,
    fontSize: 14,
    cursor: 'pointer',
    minWidth: 220,
  },
  input: {
    background: '#1a1d27',
    border: '1px solid #2d3148',
    color: '#e2e8f0',
    padding: '10px 14px',
    borderRadius: 8,
    fontSize: 14,
    minWidth: 200,
  },
  primaryBtn: {
    background: '#6366f1',
    border: 'none',
    color: '#fff',
    padding: '10px 20px',
    borderRadius: 8,
    cursor: 'pointer',
    fontSize: 14,
    fontWeight: 600,
  },
  cards: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
    gap: 16,
    marginBottom: 24,
  },
  card: {
    background: '#1a1d27',
    border: '1px solid #2d3148',
    borderRadius: 12,
    padding: '20px 24px',
  },
  cardLabel: { fontSize: 12, color: '#64748b', margin: 0, marginBottom: 6 },
  cardValue: { fontSize: 24, fontWeight: 700, color: '#e2e8f0', margin: 0 },
  colGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
    gap: 12,
  },
  colCard: {
    background: '#1a1d27',
    border: '1px solid #2d3148',
    borderRadius: 10,
    padding: '14px 16px',
  },
  colName: { fontSize: 13, fontWeight: 700, color: '#a5b4fc', margin: 0, marginBottom: 8 },
  colStat: { fontSize: 12, color: '#64748b', margin: '2px 0' },
  configRow: { display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-end' },
  configField: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 12, color: '#64748b' },
  error: { color: '#f87171', background: '#2d1a1a', padding: '12px 16px', borderRadius: 8 },
  insightGrid: { display: 'flex', flexDirection: 'column', gap: 12 },
  insightCard: {
    background: '#1a1d27',
    border: '1px solid #2d3148',
    borderRadius: 10,
    padding: '14px 18px',
  },
  insightText: { fontSize: 15, color: '#e2e8f0', margin: 0, marginBottom: 8 },
  insightMeta: { display: 'flex', gap: 20, fontSize: 13, color: '#94a3b8' },
  chartBox: {
    background: '#1a1d27',
    border: '1px solid #2d3148',
    borderRadius: 12,
    padding: '20px 16px',
  },
  empty: {
    textAlign: 'center',
    padding: '60px 0',
    color: '#64748b',
    fontSize: 15,
  },
}