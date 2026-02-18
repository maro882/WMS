import { useState, useEffect } from 'react'
import api from '../services/api'
import { FiGrid, FiPlus, FiEdit2, FiTrash2, FiCalendar, FiClock } from 'react-icons/fi'

function Rooms() {
    const [rooms, setRooms] = useState([])
    const [loading, setLoading] = useState(true)
    const [showModal, setShowModal] = useState(false)
    const [editingRoom, setEditingRoom] = useState(null)
    const [formData, setFormData] = useState({ name: '', name_en: '', type: 'meeting', capacity: 1, description: '', price_per_hour: '', price_half_day: '', price_full_day: '' })
    const [saving, setSaving] = useState(false)

    // Schedule view
    const [showSchedule, setShowSchedule] = useState(false)
    const [selectedRoomForSchedule, setSelectedRoomForSchedule] = useState(null)
    const [scheduleDate, setScheduleDate] = useState(new Date().toISOString().split('T')[0])
    const [roomBookings, setRoomBookings] = useState([])
    const [loadingSchedule, setLoadingSchedule] = useState(false)

    useEffect(() => { loadRooms() }, [])

    useEffect(() => {
        if (selectedRoomForSchedule && scheduleDate) {
            loadRoomSchedule()
        }
    }, [selectedRoomForSchedule, scheduleDate])

    const loadRooms = async () => {
        try { const r = await api.get('/rooms'); setRooms(r.data) }
        catch (e) { console.error(e) }
        finally { setLoading(false) }
    }

    const loadRoomSchedule = async () => {
        setLoadingSchedule(true)
        try {
            const response = await api.get(`/rooms/${selectedRoomForSchedule.id}/availability?date=${scheduleDate}`)
            setRoomBookings(response.data.bookings || [])
        } catch (e) { console.error(e) }
        finally { setLoadingSchedule(false) }
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setSaving(true)
        try {
            const data = {
                ...formData,
                capacity: parseInt(formData.capacity),
                price_per_hour: parseFloat(formData.price_per_hour),
                price_half_day: parseFloat(formData.price_half_day),
                price_full_day: parseFloat(formData.price_full_day)
            }
            if (editingRoom) await api.put(`/rooms/${editingRoom.id}`, data)
            else await api.post('/rooms', data)
            setShowModal(false); setEditingRoom(null); resetForm(); loadRooms()
        } catch (e) { alert(e.response?.data?.error || 'حدث خطأ') }
        finally { setSaving(false) }
    }

    const handleEdit = (room) => {
        setEditingRoom(room)
        setFormData({ name: room.name, name_en: room.name_en || '', type: room.type, capacity: room.capacity, description: room.description || '', price_per_hour: room.price_per_hour, price_half_day: room.price_half_day, price_full_day: room.price_full_day })
        setShowModal(true)
    }

    const handleDelete = async (id) => {
        if (!confirm('هل أنت متأكد من حذف هذه الغرفة؟')) return
        try { await api.delete(`/rooms/${id}`); loadRooms() }
        catch (e) { alert(e.response?.data?.error || 'حدث خطأ') }
    }

    const handleViewSchedule = (room) => {
        setSelectedRoomForSchedule(room)
        setShowSchedule(true)
    }

    const resetForm = () => setFormData({ name: '', name_en: '', type: 'meeting', capacity: 1, description: '', price_per_hour: '', price_half_day: '', price_full_day: '' })
    const typeLabels = { meeting: 'قاعة اجتماعات', private: 'مكتب خاص', open: 'مساحة مفتوحة', training: 'قاعة تدريب' }

    const formatTime = (dateStr) => new Date(dateStr).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })
    const getStatusLabel = (status) => ({ confirmed: 'مؤكد', pending: 'قيد الانتظار', completed: 'مكتمل' }[status] || status)
    const getStatusColor = (status) => ({ confirmed: 'badge-success', pending: 'badge-warning', completed: 'badge-primary' }[status] || 'badge-secondary')

    // Generate time slots for the day
    const generateTimeSlots = () => {
        const slots = []
        for (let h = 8; h <= 22; h++) {
            slots.push(`${h.toString().padStart(2, '0')}:00`)
        }
        return slots
    }

    const isSlotBooked = (slotTime) => {
        const slotDate = new Date(`${scheduleDate}T${slotTime}:00`)
        return roomBookings.find(b => {
            const start = new Date(b.start_time)
            const end = new Date(b.end_time)
            return slotDate >= start && slotDate < end
        })
    }

    if (loading) return <div className="loading-container"><div className="spinner"></div></div>

    return (
        <div className="animate-fadeIn">
            <div className="page-header">
                <div className="page-title"><FiGrid /><h1>إدارة الغرف</h1></div>
                <button className="btn btn-primary" onClick={() => { resetForm(); setEditingRoom(null); setShowModal(true) }}><FiPlus /> إضافة غرفة</button>
            </div>

            <div className="table-container card">
                <table className="table">
                    <thead><tr><th>الاسم</th><th>النوع</th><th>السعة</th><th>سعر الساعة</th><th>نصف يوم</th><th>يوم كامل</th><th>الحالة</th><th>إجراءات</th></tr></thead>
                    <tbody>
                        {rooms.map(r => (
                            <tr key={r.id}>
                                <td><strong>{r.name}</strong></td>
                                <td>{typeLabels[r.type]}</td>
                                <td>{r.capacity}</td>
                                <td>{r.price_per_hour} L.E</td>
                                <td>{r.price_half_day} L.E</td>
                                <td>{r.price_full_day} L.E</td>
                                <td><span className={`badge ${r.is_available ? 'badge-success' : 'badge-error'}`}>{r.is_available ? 'متاحة' : 'غير متاحة'}</span></td>
                                <td>
                                    <div className="flex gap-2">
                                        <button className="btn btn-sm" style={{ background: 'var(--primary-100)', color: 'var(--primary-600)' }} onClick={() => handleViewSchedule(r)} title="جدول الحجوزات"><FiCalendar /></button>
                                        <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(r)}><FiEdit2 /></button>
                                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(r.id)}><FiTrash2 /></button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Add/Edit Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header"><h3>{editingRoom ? 'تعديل غرفة' : 'إضافة غرفة'}</h3></div>
                        <form onSubmit={handleSubmit}>
                            <div className="modal-body">
                                <div className="form-group"><label className="form-label">الاسم *</label><input className="form-input" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} required /></div>
                                <div className="grid grid-2">
                                    <div className="form-group"><label className="form-label">النوع</label><select className="form-select" value={formData.type} onChange={e => setFormData({ ...formData, type: e.target.value })}><option value="meeting">قاعة اجتماعات</option><option value="private">مكتب خاص</option><option value="open">مساحة مفتوحة</option><option value="training">قاعة تدريب</option></select></div>
                                    <div className="form-group"><label className="form-label">السعة</label><input type="number" className="form-input" value={formData.capacity} onChange={e => setFormData({ ...formData, capacity: e.target.value })} min="1" /></div>
                                </div>
                                <div className="grid grid-3">
                                    <div className="form-group"><label className="form-label">سعر الساعة *</label><input type="number" step="0.01" min="0" className="form-input" value={formData.price_per_hour} onChange={e => setFormData({ ...formData, price_per_hour: e.target.value })} required /></div>
                                    <div className="form-group"><label className="form-label">نصف يوم *</label><input type="number" step="0.01" min="0" className="form-input" value={formData.price_half_day} onChange={e => setFormData({ ...formData, price_half_day: e.target.value })} required /></div>
                                    <div className="form-group"><label className="form-label">يوم كامل *</label><input type="number" step="0.01" min="0" className="form-input" value={formData.price_full_day} onChange={e => setFormData({ ...formData, price_full_day: e.target.value })} required /></div>
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'جاري الحفظ...' : (editingRoom ? 'حفظ' : 'إضافة')}</button>
                                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>إلغاء</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Schedule Modal */}
            {showSchedule && selectedRoomForSchedule && (
                <div className="modal-overlay" onClick={() => setShowSchedule(false)}>
                    <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3><FiClock /> جدول حجوزات: {selectedRoomForSchedule.name}</h3>
                        </div>
                        <div className="modal-body">
                            <div className="form-group mb-4">
                                <label className="form-label">التاريخ</label>
                                <input type="date" className="form-input" style={{ width: 'auto' }} value={scheduleDate} onChange={e => setScheduleDate(e.target.value)} />
                            </div>

                            {loadingSchedule ? (
                                <div className="text-center p-4"><div className="spinner"></div></div>
                            ) : (
                                <>
                                    <div className="schedule-grid">
                                        {generateTimeSlots().map(slot => {
                                            const booking = isSlotBooked(slot)
                                            return (
                                                <div key={slot} className={`schedule-slot ${booking ? 'booked' : 'available'}`}>
                                                    <span className="slot-time">{slot}</span>
                                                    {booking ? (
                                                        <div className="slot-booking">
                                                            <span className={`badge ${getStatusColor(booking.status)}`}>{getStatusLabel(booking.status)}</span>
                                                            <small>#{booking.id}</small>
                                                        </div>
                                                    ) : (
                                                        <span className="slot-status">متاحة</span>
                                                    )}
                                                </div>
                                            )
                                        })}
                                    </div>

                                    {roomBookings.length > 0 && (
                                        <div className="mt-4">
                                            <h4 className="mb-2">تفاصيل الحجوزات</h4>
                                            <div className="bookings-list">
                                                {roomBookings.map(b => (
                                                    <div key={b.id} className="booking-item">
                                                        <div className="booking-time">{formatTime(b.start_time)} - {formatTime(b.end_time)}</div>
                                                        <span className={`badge ${getStatusColor(b.status)}`}>{getStatusLabel(b.status)}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                        <div className="modal-footer">
                            <button type="button" className="btn btn-secondary" onClick={() => setShowSchedule(false)}>إغلاق</button>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
        .modal-lg { max-width: 600px; }
        .schedule-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--space-2); }
        .schedule-slot { padding: var(--space-3); border-radius: var(--radius-lg); display: flex; flex-direction: column; align-items: center; gap: var(--space-1); font-size: 0.875rem; }
        .schedule-slot.available { background: var(--success-100); border: 1px solid var(--success-200); }
        .schedule-slot.booked { background: var(--error-100); border: 1px solid var(--error-200); }
        .slot-time { font-weight: 700; }
        .slot-status { color: var(--success-500); font-size: 0.75rem; }
        .slot-booking { display: flex; flex-direction: column; align-items: center; gap: 2px; }
        .slot-booking small { color: var(--gray-500); }
        .bookings-list { display: flex; flex-direction: column; gap: var(--space-2); }
        .booking-item { display: flex; justify-content: space-between; align-items: center; padding: var(--space-2) var(--space-3); background: var(--gray-50); border-radius: var(--radius-lg); }
        .booking-time { font-family: monospace; font-weight: 600; }
        .badge-warning { background: #fef3c7; color: #d97706; }
      `}</style>
        </div>
    )
}

export default Rooms
