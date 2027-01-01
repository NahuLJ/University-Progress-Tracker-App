import axios from 'axios';
import { useAuthStore } from '../store/auth.store';

const envApiUrl = import.meta.env.VITE_API_URL;
const baseURL =
    !envApiUrl || envApiUrl === '/api'
        ? window.location.protocol === 'app:'
            ? 'http://localhost:3000/api'
            : '/api'
        : envApiUrl;

const api = axios.create({
    baseURL,
    headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(
    (config) => {
        const token = useAuthStore.getState().token;
        if (token) config.headers.Authorization = `Bearer ${token}`;
        return config;
    },
    (error) => Promise.reject(error)
);

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            const mensaje = error.response?.data?.message || '';
            if (
                mensaje.includes('expirado') ||
                mensaje.includes('inválido') ||
                mensaje.includes('Token') ||
                mensaje.includes('No autorizado')
            ) {
                useAuthStore.getState().logout();
                window.location.href = '/login';
            }
        }
        return Promise.reject(error);
    }
);

export default api;