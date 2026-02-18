import axios from 'axios'

const api = axios.create({
    baseURL: '/api',
    headers: {
        'Content-Type': 'application/json'
    }
})

// Response interceptor for error handling
api.interceptors.response.use(
    response => response,
    error => {
        // Skip redirect for login failures to allow displaying the error message
        if (error.response?.status === 401 && !error.config.url.includes('/auth/login')) {
            // Token expired or invalid
            localStorage.removeItem('token')
            localStorage.removeItem('user')
            window.location.href = '/login'
        }
        return Promise.reject(error)
    }
)

export default api
