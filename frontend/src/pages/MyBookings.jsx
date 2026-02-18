import { useState, useEffect } from 'react'
import api from '../services/api'
import { FiCalendar, FiX } from 'react-icons/fi'

function MyBookings() {
    const [bookings, setBookings] = useState([])
    const [loading, setLoading] = useState(true)
    const [cancelling, setCancelling] = useState(null)

    useEffect(() => {
        loadBookings()
    }, [])

    const loadBookings = async () => {
        try {
            const response = await api.get('/bookings')
            setBookings(response.data)
        } catch (error) {
            console.error('Failed to load bookings:', error)
        } finally {
            setLoading(false)
        }
    }

    const cancelBooking = async (bookingId) => {
        if (!confirm('هل أنت متأكد من إلغاء هذا الحجز؟')) return

        setCancelling(bookingId)
        try {
            await api.post(`/bookings/${bookingId}/cancel`)
            loadBookings()
        } catch (error) {
            alert(error.response?.data?.error || 'حدث خطأ')
        } finally {
            setCancelling(null)
        }
    }

    const formatDate = (dateStr) => {
        return new Date(dateStr).toLocaleDateString('ar-SA', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        })
    }

    const formatTime = (dateStr) => {
        return new Date(dateStr).toLocaleTimeString('ar-SA', {
            hour: '2-digit',
            minute: '2-digit'
        })
    }

    const getStatusBadge = (status) => {
        const statusMap = {
            confirmed: { class: 'badge-success', text: 'مؤكد' },
            pending: { class: 'badge-warning', text: 'قيد الانتظار' },
            cancelled: { class: 'badge-error', text: 'ملغي' },
            completed: { class: 'badge-primary', text: 'مكتمل' }
        }
        const s = statusMap[status] || { class: 'badge-primary', text: status }
        return <span className={`badge ${s.class}`}>{s.text}</span>
    }

    const canCancel = (booking) => {
        return booking.status === 'confirmed' && new Date(booking.start_time) > new Date()
    }

    if (loading) {
        return (
            <div className="loading-container">
                <div className="spinner"></div>
                <p>جاري التحميل...</p>
            </div>
        )
    }

    return (
        <div className="animate-fadeIn">
            <div className="page-header">
                <div>
                    <h1><FiCalendar /> حجوزاتي</h1>
                    <p className="page-subtitle">جميع حجوزاتك السابقة والقادمة</p>
                </div>
            </div>

            {bookings.length === 0 ? (
                <div className="card">
                    <div className="empty-state">
                        <div className="empty-state-icon">📅</div>
                        <p>لا توجد حجوزات حتى الآن</p>
                    </div>
                </div>
            ) : (
                <div className="bookings-list">
                    {bookings.map(booking => (
                        <div key={booking.id} className="booking-card card">
                            <div className="booking-card-header">
                                <div>
                                    <span className="booking-number">{booking.booking_number}</span>
                                    {getStatusBadge(booking.status)}
                                </div>
                                <span className="booking-room">{booking.room_name}</span>
                            </div>

                            <div className="booking-card-body">
                                <div className="booking-info">
                                    <div className="booking-info-item">
                                        <span className="label">التاريخ</span>
                                        <span className="value">{formatDate(booking.start_time)}</span>
                                    </div>
                                    <div className="booking-info-item">
                                        <span className="label">الوقت</span>
                                        <span className="value">{formatTime(booking.start_time)} - {formatTime(booking.end_time)}</span>
                                    </div>
                                    <div className="booking-info-item">
                                        <span className="label">المدة</span>
                                        <span className="value">{booking.duration_hours} ساعة</span>
                                    </div>
                                    <div className="booking-info-item">
                                        <span className="label">المبلغ</span>
                                        <span className="value price">{booking.total_price?.toFixed(2)} ر.س</span>
                                    </div>
                                </div>

                                {canCancel(booking) && (
                                    <button
                                        className="btn btn-danger btn-sm"
                                        onClick={() => cancelBooking(booking.id)}
                                        disabled={cancelling === booking.id}
                                    >
                                        <FiX />
                                        {cancelling === booking.id ? 'جاري الإلغاء...' : 'إلغاء الحجز'}
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <style>{`
        .bookings-list {
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }
        .booking-card-header {
          padding: var(--space-4) var(--space-6);
          background: var(--gray-50);
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid var(--gray-100);
        }
        .booking-number {
          font-weight: 700;
          margin-left: var(--space-3);
        }
        .booking-room {
          color: var(--gray-600);
        }
        .booking-card-body {
          padding: var(--space-5) var(--space-6);
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .booking-info {
          display: flex;
          gap: var(--space-8);
        }
        .booking-info-item {
          display: flex;
          flex-direction: column;
        }
        .booking-info-item .label {
          font-size: 0.75rem;
          color: var(--gray-500);
          margin-bottom: var(--space-1);
        }
        .booking-info-item .value {
          font-weight: 600;
        }
        .booking-info-item .value.price {
          color: var(--primary-600);
        }
        @media (max-width: 768px) {
          .booking-info {
            flex-wrap: wrap;
            gap: var(--space-4);
          }
          .booking-card-body {
            flex-direction: column;
            gap: var(--space-4);
          }
        }
      `}</style>
        </div>
    )
}

export default MyBookings
