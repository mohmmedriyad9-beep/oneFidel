import axios from 'axios';

/**
 * OneFidel API Service
 *
 * Base axios instance configured to communicate with the Laravel backend.
 * All API calls should use this instance.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

export default api;
