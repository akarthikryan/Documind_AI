const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, options);

  if (!response.ok) {
    let message = `Request failed (${response.status})`;

    try {
      const data = await response.json();
      message = data.detail || message;
    } catch {}

    throw new Error(message);
  }

  if (response.status === 204) return null;

  return response.json();
}
export const getHealth = () => request('/api/health')
export const getDocuments = () => request('/api/documents')
export const uploadDocument = file => {
  const form = new FormData(); form.append('file', file)
  return request('/api/documents', { method: 'POST', body: form })
}
export const deleteDocument = id => request(`/api/documents/${id}`, { method: 'DELETE' })
export const askQuestion = (payload, signal) => request('/api/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
  signal
});


