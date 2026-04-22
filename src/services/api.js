import axios from 'axios'

const API_URL = 'http://localhost:8000'

const api = axios.create({
  baseURL: API_URL,
})

// Adjunta el token JWT a cada request automáticamente
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Si el servidor devuelve 401, limpia la sesión y redirige al login
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.reload()
    }
    return Promise.reject(error)
  }
)

/* =========================
   AUTH
========================= */

export const login = async (email, password) => {
  const res = await api.post('/auth/login', { email, password })
  return res.data  // { access_token, token_type }
}

export const register = async (email, password) => {
  const res = await api.post('/users/register', { email, password })
  return res.data
}

/* =========================
   DATASETS
========================= */

export const getDatasets = async () => {
  const res = await api.get('/datasets/')
  return res.data  // array de datasets
}

export const uploadDataset = async (file) => {
  const formData = new FormData()
  formData.append('file', file)
  const res = await api.post('/datasets/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return res.data  // { message, dataset_id, name, rows_imported, columns }
}

/* =========================
   ANALYTICS
   Todas las rutas siguen el patrón: /analytics/{id}/endpoint
========================= */

export const getSummary = async (id) => {
  const res = await api.get(`/analytics/${id}/summary`)
  return res.data  // { dataset_id, total_rows, date_range, columns[] }
}

export const getTopN = async (id, group_by, metric, n = 10) => {
  const res = await api.get(`/analytics/${id}/topn`, {
    params: { group_by, metric, n },
  })
  return res.data  // { dataset_id, group_by, metric, data[] }
}

export const getTimeseries = async (id, column, period = 'day') => {
  const res = await api.get(`/analytics/${id}/timeseries`, {
    params: { column, period },
  })
  return res.data  // { dataset_id, column, period, data[] }
}

export const getComparison = async (id, column) => {
  const res = await api.get(`/analytics/${id}/comparison`, {
    params: { column },
  })
  return res.data  // { current_month, previous_month, change, insight }
}