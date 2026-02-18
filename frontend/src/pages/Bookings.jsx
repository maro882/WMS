import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import { FiCalendar, FiPlus, FiX, FiCheck, FiTrash2, FiClock, FiPlay, FiCheckCircle, FiCoffee } from 'react-icons/fi'

function Bookings() {
    const [bookings, setBookings] = useState([])
    const [loading, setLoading] = useState(true)
    const [filter, setFilter] = useState({ status: '', date: '' })

    // Add drinks modal
    const [showDrinksModal, setShowDrinksModal] = useState(false)
    const [selectedBooking, setSelectedBooking] = useState(null)
    const [drinks, setDrinks] = useState([])
    const [bookingDrinks, setBookingDrinks] = useState([])
    const [selectedDrinks, setSelectedDrinks] = useState([])
    const [addingDrinks, setAddingDrinks] = useState(false)

    useEffect(() => { loadBookings() }, [filter])

    const loadBookings = async () => {
        try {
            const params = new URLSearchParams()
            if (filter.status) params.append('status', filter.status)
            if (filter.date) params.append('date', filter.date)
            const response = await api.get(`/bookings?${params}`)
            setBookings(response.data)
        } catch (error) { console.error('Failed:', error) }
        finally { setLoading(false) }
    }

    const loadDrinks = async () => {
        try {
            const response = await api.get('/drinks?available=true')
            setDrinks(response.data)
        } catch (error) { console.error('Failed:', error) }
    }

    const loadBookingDrinks = async (bookingId) => {
        try {
            const response = await api.get(`/bookings/${bookingId}`)
            setBookingDrinks(response.data.drinks || [])
        } catch (error) { console.error('Failed:', error) }
    }

    const openDrinksModal = async (booking) => {
        setSelectedBooking(booking)
        setSelectedDrinks([])
        await Promise.all([loadDrinks(), loadBookingDrinks(booking.id)])
        setShowDrinksModal(true)
    }

    const handleDrinkToggle = (drink) => {
        setSelectedDrinks(prev => {
            const existing = prev.find(d => d.id === drink.id)
            return existing ? prev.filter(d => d.id !== drink.id) : [...prev, { ...drink, quantity: 1 }]
        })
    }

    const updateDrinkQuantity = (drinkId, quantity) => {
        setSelectedDrinks(prev => prev.map(d => d.id === drinkId ? { ...d, quantity: Math.max(1, quantity) } : d))
    }

    const handleAddDrinks = async () => {
        if (selectedDrinks.length === 0) return
        setAddingDrinks(true)
        try {
            await api.post(`/bookings/${selectedBooking.id}/drinks`, {
                drinks: selectedDrinks.map(d => ({ drinkId: d.id, quantity: d.quantity }))
            })
            setShowDrinksModal(false)
            setSelectedDrinks([])
            loadBookings()
        } catch (error) { alert(error.response?.data?.error || 'حدث خطأ') }
        finally { setAddingDrinks(false) }
    }

    const updateStatus = async (id, status) => {
        try {
            await api.patch(`/bookings/${id}/status`, { status })
            loadBookings()
        } catch (error) { alert(error.response?.data?.error || 'حدث خطأ') }
    }

    const deleteBooking = async (id) => {
        if (!confirm('هل أنت متأكد من حذف هذا الحجز؟')) return
        try {
            await api.delete(`/bookings/${id}`)
            loadBookings()
        } catch (error) { alert(error.response?.data?.error || 'حدث خطأ') }
    }

    const formatDate = (dateStr) => new Date(dateStr).toLocaleDateString('ar-SA', { month: 'short', day: 'numeric' })
    const formatTime = (dateStr) => new Date(dateStr).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })

    // Get real-time status based on current time
    const getRealtimeStatus = (booking) => {
        const now = new Date()
        const start = new Date(booking.start_time)
        const end = new Date(booking.end_time)

        if (booking.status === 'cancelled') {
            return { label: 'ملغي', class: 'badge-error', icon: FiX, isActive: false }
        }
        if (booking.status === 'completed') {
            return { label: 'مكتمل', class: 'badge-primary', icon: FiCheckCircle, isActive: false }
        }
        if (now >= start && now <= end) {
            return { label: 'جاري الآن', class: 'badge-warning', icon: FiPlay, isActive: true }
        }
        if (now > end) {
            return { label: 'منتهي', class: 'badge-secondary', icon: FiClock, isActive: false }
        }
        if (booking.status === 'confirmed') {
            return { label: 'مؤكد', class: 'badge-success', icon: FiCheck, isActive: true }
        }
        return { label: 'قيد الانتظار', class: 'badge-warning', icon: FiClock, isActive: true }
    }

    if (loading) return <div className="loading-container"><div className="spinner"></div></div>

    return (
        <div className="animate-fadeIn">
            <div className="page-header">
                <div className="page-title"><FiCalendar /><h1>إدارة الحجوزات</h1></div>
                <Link to="/bookings/new" className="btn btn-primary"><FiPlus /> حجز جديد</Link>
            </div>

            <div className="card mb-6">
                <div className="card-body flex gap-4">
                    <select className="form-select" style={{ width: 'auto' }} value={filter.status} onChange={e => setFilter({ ...filter, status: e.target.value })}>
                        <option value="">جميع الحالات</option>
                        <option value="confirmed">مؤكد</option>
                        <option value="pending">قيد الانتظار</option>
                        <option value="completed">مكتمل</option>
                        <option value="cancelled">ملغي</option>
                    </select>
                    <input type="date" className="form-input" style={{ width: 'auto' }} value={filter.date} onChange={e => setFilter({ ...filter, date: e.target.value })} />
                </div>
            </div>

            {bookings.length === 0 ? (
                <div className="card"><div className="empty-state"><div className="empty-state-icon">📅</div><p>لا توجد حجوزات</p></div></div>
            ) : (
                <div className="table-container card">
                    <table className="table">
                        <thead>
                            <tr><th>رقم الحجز</th><th>العميل</th><th>الجوال</th><th>الغرفة</th><th>التاريخ</th><th>الوقت</th><th>المبلغ</th><th>الحالة</th><th>إجراءات</th></tr>
                        </thead>
                        <tbody>
                            {bookings.map(b => {
                                const realtimeStatus = getRealtimeStatus(b)
                                const StatusIcon = realtimeStatus.icon
                                return (
                                    <tr key={b.id}>
                                        <td><strong>{b.booking_number}</strong></td>
                                        <td><Link to={`/customers/${b.user_id}`}>{b.customer_name}</Link></td>
                                        <td>{b.customer_phone || '-'}</td>
                                        <td>{b.room_name}</td>
                                        <td>{formatDate(b.start_time)}</td>
                                        <td>{formatTime(b.start_time)} - {formatTime(b.end_time)}</td>
                                        <td>{b.total_price?.toFixed(0)} L.E</td>
                                        <td>
                                            <span className={`badge ${realtimeStatus.class}`}>
                                                <StatusIcon style={{ marginLeft: '4px' }} />
                                                {realtimeStatus.label}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="flex gap-2">
                                                {/* Add Drinks Button - only for active bookings */}
                                                {realtimeStatus.isActive && (
                                                    <button className="btn btn-sm" style={{ background: '#fef3c7', color: '#d97706' }} onClick={() => openDrinksModal(b)} title="إضافة مشروبات">
                                                        <FiCoffee />
                                                    </button>
                                                )}
                                                {b.status === 'pending' && (
                                                    <button className="btn btn-sm" style={{ background: 'var(--success-100)', color: 'var(--success-500)' }} onClick={() => updateStatus(b.id, 'confirmed')} title="تأكيد"><FiCheck /></button>
                                                )}
                                                {(b.status === 'confirmed' || b.status === 'pending') && (
                                                    <>
                                                        <button className="btn btn-sm" style={{ background: 'var(--primary-100)', color: 'var(--primary-500)' }} onClick={() => updateStatus(b.id, 'completed')} title="إكمال"><FiCheckCircle /></button>
                                                        <button className="btn btn-sm" style={{ background: 'var(--error-100)', color: 'var(--error-500)' }} onClick={() => updateStatus(b.id, 'cancelled')} title="إلغاء"><FiX /></button>
                                                    </>
                                                )}
                                                {(b.status === 'cancelled' || b.status === 'completed') && (
                                                    <button className="btn btn-danger btn-sm" onClick={() => deleteBooking(b.id)} title="حذف"><FiTrash2 /></button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Add Drinks Modal */}
            {showDrinksModal && selectedBooking && (
                <div className="modal-overlay" onClick={() => setShowDrinksModal(false)}>
                    <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3><FiCoffee /> إضافة مشروبات للحجز #{selectedBooking.booking_number}</h3>
                        </div>
                        <div className="modal-body">
                            {/* Current drinks */}
                            {bookingDrinks.length > 0 && (
                                <div className="current-drinks mb-4">
                                    <h5>المشروبات الحالية:</h5>
                                    <div className="drinks-list">
                                        {bookingDrinks.map(d => (
                                            <span key={d.id} className="drink-tag">{d.drink_name} × {d.quantity}</span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <h5 className="mb-3">إضافة مشروبات جديدة:</h5>
                            <div className="drinks-grid">
                                {drinks.map(drink => {
                                    const selected = selectedDrinks.find(d => d.id === drink.id)
                                    return (
                                        <div key={drink.id} className={`drink-card ${selected ? 'selected' : ''}`} onClick={() => handleDrinkToggle(drink)}>
                                            {selected && <FiCheck className="drink-check" />}
                                            <span className="drink-name">{drink.name}</span>
                                            <span className="drink-price">{drink.price} L.E</span>
                                            {selected && (
                                                <div className="drink-quantity" onClick={e => e.stopPropagation()}>
                                                    <button onClick={() => updateDrinkQuantity(drink.id, selected.quantity - 1)}>-</button>
                                                    <span>{selected.quantity}</span>
                                                    <button onClick={() => updateDrinkQuantity(drink.id, selected.quantity + 1)}>+</button>
                                                </div>
                                            )}
                                        </div>
                                    )
                                })}
                            </div>

                            {selectedDrinks.length > 0 && (
                                <div className="drinks-summary mt-4">
                                    <strong>المجموع: </strong>
                                    {selectedDrinks.reduce((sum, d) => sum + (d.price * d.quantity), 0).toFixed(0)} L.E
                                </div>
                            )}
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-primary" onClick={handleAddDrinks} disabled={addingDrinks || selectedDrinks.length === 0}>
                                <FiPlus /> {addingDrinks ? 'جاري الإضافة...' : 'إضافة المشروبات'}
                            </button>
                            <button className="btn btn-secondary" onClick={() => setShowDrinksModal(false)}>إلغاء</button>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
        .badge-secondary { background: var(--gray-200); color: var(--gray-600); }
        .badge svg { width: 12px; height: 12px; }
        .modal-lg { max-width: 600px; }
        .current-drinks { background: var(--gray-50); padding: var(--space-3); border-radius: var(--radius-lg); }
        .current-drinks h5 { margin-bottom: var(--space-2); font-size: 0.9rem; color: var(--gray-600); }
        .drinks-list { display: flex; flex-wrap: wrap; gap: var(--space-2); }
        .drink-tag { background: var(--primary-100); color: var(--primary-700); padding: var(--space-1) var(--space-3); border-radius: var(--radius-full); font-size: 0.85rem; }
        .drinks-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: var(--space-3); }
        .drink-card { padding: var(--space-3); border: 2px solid var(--gray-200); border-radius: var(--radius-lg); cursor: pointer; text-align: center; transition: all var(--transition-fast); position: relative; }
        .drink-card:hover { border-color: var(--primary-300); }
        .drink-card.selected { border-color: var(--primary-500); background: var(--primary-50); }
        .drink-check { position: absolute; top: var(--space-2); left: var(--space-2); color: var(--primary-500); }
        .drink-name { display: block; font-weight: 600; margin-bottom: var(--space-1); font-size: 0.85rem; }
        .drink-price { color: var(--gray-500); font-size: 0.75rem; }
        .drink-quantity { display: flex; align-items: center; justify-content: center; gap: var(--space-2); margin-top: var(--space-2); }
        .drink-quantity button { width: 24px; height: 24px; border: 1px solid var(--gray-300); border-radius: var(--radius-sm); background: white; cursor: pointer; }
        .drinks-summary { background: var(--success-100); color: var(--success-500); padding: var(--space-3); border-radius: var(--radius-lg); text-align: center; font-size: 1.1rem; }
      `}</style>
        </div>
    )
}

export default Bookings
