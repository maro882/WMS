import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import { FiUsers, FiDollarSign, FiCalendar, FiGrid, FiTrendingUp, FiPlus } from 'react-icons/fi'

function Dashboard() {
    const [data, setData] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => { loadDashboard() }, [])

    const loadDashboard = async () => {
        try {
            const response = await api.get('/admin/dashboard')
            setData(response.data)
        } catch (error) { console.error('Failed:', error) }
        finally { setLoading(false) }
    }

    const formatCurrency = (value) => new Intl.NumberFormat('ar-SA').format(value || 0)
    const formatDate = (dateStr) => new Date(dateStr).toLocaleDateString('ar-SA', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })

    if (loading) return <div className="loading-container"><div className="spinner"></div></div>

    return (
        <div className="animate-fadeIn">
            <div className="page-header">
                <div className="page-title"><FiTrendingUp /><h1>لوحة المعلومات</h1></div>
                <Link to="/bookings/new" className="btn btn-primary"><FiPlus /> حجز جديد</Link>
            </div>

            {/* Stats */}
            <div className="grid grid-4 mb-6">
                <div className="stat-card">
                    <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)', color: 'white' }}><FiDollarSign /></div>
                    <div className="stat-value">{formatCurrency(data?.today?.revenue)}</div>
                    <div className="stat-label">إيرادات اليوم (L.E)</div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)', color: 'white' }}><FiCalendar /></div>
                    <div className="stat-value">{data?.today?.bookings_count || 0}</div>
                    <div className="stat-label">حجوزات اليوم</div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)', color: 'white' }}><FiUsers /></div>
                    <div className="stat-value">{data?.totals?.customers || 0}</div>
                    <div className="stat-label">إجمالي العملاء</div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)', color: 'white' }}><FiTrendingUp /></div>
                    <div className="stat-value">{formatCurrency(data?.totals?.totalRevenue)}</div>
                    <div className="stat-label">إجمالي الإيرادات</div>
                </div>
            </div>

            <div className="grid" style={{ gridTemplateColumns: '2fr 1fr', gap: 'var(--space-6)' }}>
                {/* Recent Bookings */}
                <div className="card">
                    <div className="card-header flex justify-between items-center">
                        <h3>آخر الحجوزات</h3>
                        <Link to="/bookings" className="btn btn-secondary btn-sm">عرض الكل</Link>
                    </div>
                    <div className="table-container" style={{ boxShadow: 'none' }}>
                        <table className="table">
                            <thead>
                                <tr><th>رقم الحجز</th><th>العميل</th><th>الغرفة</th><th>المبلغ</th><th>الحالة</th></tr>
                            </thead>
                            <tbody>
                                {data?.recentBookings?.slice(0, 5).map(b => (
                                    <tr key={b.id}>
                                        <td><strong>{b.booking_number}</strong></td>
                                        <td>{b.customer_name}</td>
                                        <td>{b.room_name}</td>
                                        <td>{formatCurrency(b.total_price)} L.E</td>
                                        <td><span className={`badge ${b.status === 'confirmed' ? 'badge-success' : b.status === 'cancelled' ? 'badge-error' : 'badge-primary'}`}>
                                            {b.status === 'confirmed' ? 'مؤكد' : b.status === 'cancelled' ? 'ملغي' : b.status === 'completed' ? 'مكتمل' : b.status}
                                        </span></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Top Stats */}
                <div className="flex flex-col gap-6">
                    <div className="card">
                        <div className="card-header"><h4><FiGrid /> أكثر الغرف حجزاً</h4></div>
                        <div className="card-body">
                            {data?.roomUsage?.slice(0, 3).map((room, i) => (
                                <div key={room.id} className="top-item">
                                    <span className="top-rank">{i + 1}</span>
                                    <div className="top-info"><span className="top-name">{room.name}</span><span className="top-value">{room.booking_count} حجز</span></div>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="card">
                        <div className="card-header"><h4><FiUsers /> أفضل العملاء</h4></div>
                        <div className="card-body">
                            {data?.topCustomers?.slice(0, 3).map((c, i) => (
                                <div key={c.id} className="top-item">
                                    <span className="top-rank">{i + 1}</span>
                                    <div className="top-info"><span className="top-name">{c.name}</span><span className="top-value">{formatCurrency(c.total_spent)} L.E</span></div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            <style>{`
        .top-item { display: flex; align-items: center; gap: var(--space-3); padding: var(--space-3) 0; border-bottom: 1px solid var(--gray-100); }
        .top-item:last-child { border-bottom: none; }
        .top-rank { width: 28px; height: 28px; border-radius: var(--radius-full); background: var(--primary-100); color: var(--primary-700); display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.875rem; }
        .top-info { flex: 1; display: flex; justify-content: space-between; }
        .top-name { font-weight: 500; }
        .top-value { color: var(--gray-500); font-size: 0.875rem; }
      `}</style>
        </div>
    )
}

export default Dashboard
