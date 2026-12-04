import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

function getOrCreateGuestId() {
  let id = localStorage.getItem('wordle_guest_id');
  if (!id) {
    id = (crypto.randomUUID ? crypto.randomUUID() : `guest-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    localStorage.setItem('wordle_guest_id', id);
  }
  return id;
}

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('wordle_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  config.headers['X-Guest-Id'] = getOrCreateGuestId();
  return config;
});

export default api;
