import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getDatasets, uploadDataset } from '../services/api'

export default function Datasets() {
  const navigate = useNavigate()

  const [datasets, setDatasets] = useState([])
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)

  const fetchDatasets = async () => {
    try {
      const res = await getDatasets()
      setDatasets(Array.isArray(res) ? res : [])
    } catch (error) {
      console.error(error)
      setDatasets([])
    }
  }

  useEffect(() => {
    fetchDatasets()
  }, [])

  const handleUpload = async () => {
    if (!file) return

    setLoading(true)
    try {
      await uploadDataset(file)
      setFile(null)
      fetchDatasets()
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.page}>

      {/* HEADER */}
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <span style={styles.logo}>◈</span>
          <span style={styles.appName}>Datasets</span>
        </div>

        <button style={styles.navBtn} onClick={() => navigate('/')}>
          ← Volver al Dashboard
        </button>
      </div>

      <div style={styles.body}>

        {/* UPLOAD (ÚNICO LUGAR PARA SUBIR DATASETS) */}
        <div style={styles.section}>
          <h2 style={styles.title}>Subir dataset</h2>

          <div style={styles.uploadBox}>
            <input
              type="file"
              onChange={(e) => setFile(e.target.files[0])}
              style={styles.fileInput}
            />

            <button
              style={styles.primaryBtn}
              onClick={handleUpload}
              disabled={loading}
            >
              {loading ? 'Subiendo...' : 'Subir archivo'}
            </button>
          </div>
        </div>

        {/* LISTA */}
        <div style={styles.section}>
          <h2 style={styles.title}>Mis datasets</h2>

          {datasets.length === 0 ? (
            <div style={styles.empty}>
              No tienes datasets aún
            </div>
          ) : (
            <div style={styles.grid}>
              {datasets.map((d) => (
                <div key={d.id} style={styles.card}>
                  <p style={styles.cardTitle}>{d.name}</p>
                  <p style={styles.cardMeta}>
                    {d.total_rows} filas
                  </p>

                  <button
                    style={styles.secondaryBtn}
                    onClick={() => navigate('/')}
                  >
                    Ver en dashboard →
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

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
    position: 'sticky',
    top: 0,
    background: '#0f1117',
  },

  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },

  logo: {
    color: '#6366f1',
    fontSize: 20,
  },

  appName: {
    fontWeight: 700,
    fontSize: 18,
  },

  navBtn: {
    background: 'transparent',
    border: '1px solid #2d3148',
    color: '#94a3b8',
    padding: '8px 14px',
    borderRadius: 8,
    cursor: 'pointer',
  },

  body: {
    padding: '32px',
    maxWidth: 1100,
    margin: '0 auto',
  },

  section: {
    marginBottom: 40,
  },

  title: {
    marginBottom: 16,
    fontSize: 18,
    fontWeight: 600,
  },

  uploadBox: {
    display: 'flex',
    gap: 12,
    alignItems: 'center',
    background: '#1a1d27',
    border: '1px solid #2d3148',
    padding: '16px',
    borderRadius: 12,
  },

  fileInput: {
    color: '#94a3b8',
  },

  primaryBtn: {
    background: '#6366f1',
    border: 'none',
    color: '#fff',
    padding: '10px 18px',
    borderRadius: 8,
    cursor: 'pointer',
    fontWeight: 600,
  },

  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
    gap: 16,
  },

  card: {
    background: '#1a1d27',
    border: '1px solid #2d3148',
    borderRadius: 12,
    padding: '18px',
    transition: '0.2s',
  },

  cardTitle: {
    fontSize: 15,
    fontWeight: 600,
    marginBottom: 6,
  },

  cardMeta: {
    fontSize: 13,
    color: '#94a3b8',
    marginBottom: 12,
  },

  secondaryBtn: {
    background: 'transparent',
    border: '1px solid #6366f1',
    color: '#6366f1',
    padding: '6px 12px',
    borderRadius: 6,
    cursor: 'pointer',
    fontSize: 13,
  },

  empty: {
    textAlign: 'center',
    padding: '40px',
    color: '#64748b',
    background: '#1a1d27',
    borderRadius: 12,
    border: '1px solid #2d3148',
  },
}