import { useState } from 'react'
import { uploadCSV } from '../services/api'

export default function Upload() {
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const handleUpload = async () => {
    if (!file) return alert("Selecciona un archivo")

    setLoading(true)
    setSuccess(false)

    try {
      await uploadCSV(file)
      setSuccess(true)
      setFile(null)
    } catch {
      alert("Error al subir archivo")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.page}>

      <div style={styles.card}>
        <h2 style={styles.title}>Subir Dataset</h2>
        <p style={styles.subtitle}>
          Sube un archivo CSV o Excel para analizarlo en tiempo real
        </p>

        <div style={styles.uploadBox}>
          <input
            type="file"
            onChange={(e) => setFile(e.target.files[0])}
            style={styles.input}
          />

          {file && (
            <p style={styles.fileName}>
              📄 {file.name}
            </p>
          )}

          <button
            style={styles.button}
            onClick={handleUpload}
            disabled={loading}
          >
            {loading ? "Subiendo..." : "Subir Dataset"}
          </button>

          {success && (
            <p style={styles.success}>
              ✅ Archivo subido correctamente
            </p>
          )}
        </div>
      </div>

    </div>
  )
}

/* 🎨 ESTILOS PRO */
const styles = {
  page: {
    background: '#0f1117',
    minHeight: '100vh',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    color: '#e2e8f0',
  },
  card: {
    background: '#1a1d27',
    border: '1px solid #2d3148',
    borderRadius: 16,
    padding: '40px',
    width: 400,
    textAlign: 'center',
  },
  title: {
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#94a3b8',
    marginBottom: 24,
  },
  uploadBox: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
  },
  input: {
    background: '#0f1117',
    border: '1px solid #2d3148',
    padding: '10px',
    borderRadius: 8,
    color: '#e2e8f0',
  },
  fileName: {
    fontSize: 13,
    color: '#a5b4fc',
  },
  button: {
    background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
    border: 'none',
    color: '#fff',
    padding: '12px',
    borderRadius: 10,
    cursor: 'pointer',
    fontWeight: 600,
  },
  success: {
    color: '#22c55e',
    fontSize: 14,
  }
}