import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import api from '../services/api'
import { FiArrowRight, FiCalendar, FiFileText, FiCoffee } from 'react-icons/fi'

function CustomerDetails() {
    const { id } = useParams()
    const [customer, setCustomer] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => { loadCustomer() }, [id])

    const loadCustomer = async () => {
        try {
            const response = await api.get(`/customers/${id}`)
            setCustomer(response.data)
        } catch (error) { console.error('Failed:', error) }
        finally { setLoading(false) }
    }

    const formatDate = (dateStr) => new Date(dateStr).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' })
    const formatTime = (dateStr) => new Date(dateStr).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })

    if (loading) return <div className="loading-container"><div className="spinner"></div></div>
    if (!customer) return <div className="card"><div className="empty-state"><p>العميل غير موجود</p></div></div>

    return (
        <div className="animate-fadeIn">
            <div className="page-header">
                <Link to="/customers" className="btn btn-secondary"><FiArrowRight /> العودة للعملاء</Link>
                <Link to={`/bookings/new?customer=${id}`} className="btn btn-primary">إنشاء حجز للعميل</Link>
            </div>

            {/* Customer Info */}
            <div className="card mb-6">
                <div className="card-body">
                    <div className="customer-header">
                        <div className="customer-avatar">{customer.name?.charAt(0)}</div>
                        <div className="customer-info">
                            <h2>{customer.name}</h2>
                            <p>{customer.phone || 'لا يوجد جوال'} • {customer.email || 'لا يوجد بريد'}</p>
                            {customer.notes && <p className="notes">{customer.notes}</p>}
                        </div>
                    </div>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-4 mb-6">
                <div className="stat-card">
                    <div className="stat-value">{customer.stats?.total_bookings || 0}</div>
                    <div className="stat-label">إجمالي الحجوزات</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value">{customer.stats?.completed_bookings || 0}</div>
                    <div className="stat-label">حجوزات مكتملة</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value">{customer.stats?.total_spent?.toFixed(0) || 0}</div>
                    <div className="stat-label">إجمالي الإنفاق (L.E)</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value">{customer.stats?.total_drinks_spent?.toFixed(0) || 0}</div>
                    <div className="stat-label">إنفاق المشروبات (L.E)</div>
                </div>
            </div>

            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 'var(--space-6)' }}>
                {/* Bookings */}
                <div className="card">
                    <div className="card-header"><h4><FiCalendar /> الحجوزات</h4></div>
                    <div className="card-body">
                        {customer.bookings?.length === 0 ? <p className="text-gray">لا توجد حجوزات</p> : (
                            customer.bookings?.slice(0, 5).map(b => (
                                <div key={b.id} className="history-item">
                                    <div><strong>{b.booking_number}</strong> - {b.room_name}</div>
                                    <div className="text-sm text-gray">{formatDate(b.start_time)} • {b.total_price?.toFixed(0)} L.E</div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Invoices */}
                <div className="card">
                    <div className="card-header"><h4><FiFileText /> الفواتير</h4></div>
                    <div className="card-body">
                        {customer.invoices?.length === 0 ? <p className="text-gray">لا توجد فواتير</p> : (
                            customer.invoices?.slice(0, 5).map(i => (
                                <div key={i.id} className="history-item">
                                    <div><strong>{i.invoice_number}</strong></div>
                                    <div className="text-sm text-gray">{formatDate(i.created_at)} • {i.total_amount?.toFixed(0)} L.E</div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            <style>{`
        .customer-header { display: flex; align-items: center; gap: var(--space-4); }
        .customer-avatar { width: 64px; height: 64px; border-radius: var(--radius-full); background: linear-gradient(135deg, var(--primary-400), var(--primary-600)); color: white; display: flex; align-items: center; justify-content: center; font-size: 1.5rem; font-weight: 700; }
        .customer-info h2 { margin-bottom: var(--space-1); }
        .customer-info p { color: var(--gray-500); }
        .customer-info .notes { margin-top: var(--space-2); color: var(--gray-600); font-style: italic; }
        .history-item { padding: var(--space-3) 0; border-bottom: 1px solid var(--gray-100); }
        .history-item:last-child { border-bottom: none; }
      `}</style>
        </div>
    )
}

export default CustomerDetails
