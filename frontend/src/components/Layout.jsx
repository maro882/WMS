import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
    FiHome, FiUsers, FiGrid, FiCalendar, FiCoffee,
    FiFileText, FiSettings, FiLogOut, FiPlus, FiSearch
} from 'react-icons/fi'
import './Layout.css'

function Layout() {
    const { user, logout } = useAuth()
    const navigate = useNavigate()

    const handleLogout = () => {
        logout()
        navigate('/login')
    }

    return (
        <div className="layout">
            {/* Sidebar */}
            <aside className="sidebar">
                <div className="sidebar-header">
                    <div className="logo">
                        <span className="logo-icon">🏢</span>
                        <div>
                            <span className="logo-text">مساحة العمل</span>
                            <span className="logo-subtext">لوحة التحكم</span>
                        </div>
                    </div>
                </div>

                <nav className="sidebar-nav">
                    <div className="nav-section">
                        <span className="nav-section-title">الرئيسية</span>
                        <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                            <FiHome />
                            <span>لوحة المعلومات</span>
                        </NavLink>
                        <NavLink to="/search" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                            <FiSearch />
                            <span>البحث</span>
                        </NavLink>
                    </div>

                    <div className="nav-section">
                        <span className="nav-section-title">العملاء والحجوزات</span>
                        <NavLink to="/customers" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                            <FiUsers />
                            <span>العملاء</span>
                        </NavLink>
                        <NavLink to="/bookings" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                            <FiCalendar />
                            <span>الحجوزات</span>
                        </NavLink>
                        <NavLink to="/bookings/new" className={({ isActive }) => `nav-link highlight ${isActive ? 'active' : ''}`}>
                            <FiPlus />
                            <span>حجز جديد</span>
                        </NavLink>
                    </div>

                    <div className="nav-section">
                        <span className="nav-section-title">الإدارة</span>
                        <NavLink to="/rooms" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                            <FiGrid />
                            <span>الغرف</span>
                        </NavLink>
                        <NavLink to="/drinks" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                            <FiCoffee />
                            <span>المشروبات</span>
                        </NavLink>
                        <NavLink to="/invoices" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                            <FiFileText />
                            <span>الفواتير</span>
                        </NavLink>
                    </div>

                    <div className="nav-section">
                        <span className="nav-section-title">النظام</span>
                        <NavLink to="/settings" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                            <FiSettings />
                            <span>الإعدادات</span>
                        </NavLink>
                    </div>
                </nav>

                <div className="sidebar-footer">
                    <div className="user-info">
                        <div className="user-avatar">{user?.name?.charAt(0)}</div>
                        <div className="user-details">
                            <span className="user-name">{user?.name}</span>
                            <span className="user-role">مدير النظام</span>
                        </div>
                    </div>
                    <button onClick={handleLogout} className="logout-btn">
                        <FiLogOut />
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="main-content">
                <Outlet />
            </main>
        </div>
    )
}

export default Layout
