import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'

// Pages
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Customers from './pages/Customers'
import CustomerDetails from './pages/CustomerDetails'
import Rooms from './pages/Rooms'
import Bookings from './pages/Bookings'
import NewBooking from './pages/NewBooking'
import Drinks from './pages/Drinks'
import Invoices from './pages/Invoices'
import Settings from './pages/Settings'
import Search from './pages/Search'

// Components
import Layout from './components/Layout'

function ProtectedRoute({ children }) {
    const { user, loading } = useAuth()

    if (loading) {
        return (
            <div className="loading-container">
                <div className="spinner"></div>
                <p>جاري التحميل...</p>
            </div>
        )
    }

    if (!user) {
        return <Navigate to="/login" replace />
    }

    return children
}

function App() {
    const { user } = useAuth()

    return (
        <Routes>
            {/* Login */}
            <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />

            {/* Admin Routes */}
            <Route path="/" element={
                <ProtectedRoute>
                    <Layout />
                </ProtectedRoute>
            }>
                <Route index element={<Dashboard />} />
                <Route path="customers" element={<Customers />} />
                <Route path="customers/:id" element={<CustomerDetails />} />
                <Route path="rooms" element={<Rooms />} />
                <Route path="bookings" element={<Bookings />} />
                <Route path="bookings/new" element={<NewBooking />} />
                <Route path="drinks" element={<Drinks />} />
                <Route path="invoices" element={<Invoices />} />
                <Route path="settings" element={<Settings />} />
                <Route path="search" element={<Search />} />
            </Route>
        </Routes>
    )
}

export default App
