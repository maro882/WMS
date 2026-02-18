import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import api from '../services/api'
import { FiCalendar, FiCoffee, FiCheck, FiArrowLeft, FiPlus, FiAlertCircle, FiAlertTriangle } from 'react-icons/fi'

function NewBooking() {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const preselectedCustomer = searchParams.get('customer')

    const [step, setStep] = useState(1)
    const [customers, setCustomers] = useState([])
    const [rooms, setRooms] = useState([])
    const [drinks, setDrinks] = useState([])
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState('')
    const [timeError, setTimeError] = useState('')
    const [conflictError, setConflictError] = useState('')

    // Form data
    const [selectedCustomer, setSelectedCustomer] = useState(preselectedCustomer || '')
    const [selectedRoom, setSelectedRoom] = useState('')
    const [date, setDate] = useState('')
    const [startTime, setStartTime] = useState('')
    const [endTime, setEndTime] = useState('')
    const [selectedDrinks, setSelectedDrinks] = useState([])
    const [notes, setNotes] = useState('')
    const [bookingStatus, setBookingStatus] = useState('confirmed') // New: booking status
    const [pricePreview, setPricePreview] = useState(null)

    // New customer modal
    const [showNewCustomer, setShowNewCustomer] = useState(false)
    const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', email: '' })

    useEffect(() => { loadData() }, [])

    // Validate time and calculate price
    useEffect(() => {
        if (startTime && endTime) {
            if (endTime <= startTime) {
                setTimeError('وقت النهاية يجب أن يكون بعد وقت البداية')
                setPricePreview(null)
                setConflictError('')
            } else {
                setTimeError('')
                if (selectedRoom && date) {
                    calculatePrice()
                    checkAvailability()
                }
            }
        } else {
            setTimeError('')
            setPricePreview(null)
            setConflictError('')
        }
    }, [selectedRoom, date, startTime, endTime, selectedDrinks])

    const loadData = async () => {
        try {
            const [customersRes, roomsRes, drinksRes] = await Promise.all([
                api.get('/customers'),
                api.get('/rooms'),
                api.get('/drinks')
            ])
            setCustomers(customersRes.data)
            setRooms(roomsRes.data)
            setDrinks(drinksRes.data)
        } catch (error) { console.error('Failed:', error) }
        finally { setLoading(false) }
    }

    const calculatePrice = async () => {
        if (endTime <= startTime) return
        try {
            const response = await api.post('/bookings/calculate-price', {
                room_id: parseInt(selectedRoom),
                start_time: `${date}T${startTime}:00`,
                end_time: `${date}T${endTime}:00`,
                drinks: selectedDrinks.map(d => ({ drinkId: d.id, quantity: d.quantity }))
            })
            setPricePreview(response.data)
        } catch (error) {
            console.error('Price calc failed:', error)
            setPricePreview(null)
        }
    }

    const checkAvailability = async () => {
        if (!selectedRoom || !date || !startTime || !endTime || endTime <= startTime) return
        try {
            const response = await api.post('/bookings/check-availability', {
                room_id: parseInt(selectedRoom),
                start_time: `${date}T${startTime}:00`,
                end_time: `${date}T${endTime}:00`
            })
            if (!response.data.available) {
                const conflicts = response.data.conflicts
                const roomName = rooms.find(r => r.id == selectedRoom)?.name
                setConflictError(`الغرفة "${roomName}" مشغولة في هذا الوقت! يوجد ${conflicts.length} حجز متعارض.`)
            } else {
                setConflictError('')
            }
        } catch (error) {
            console.error('Availability check failed:', error)
        }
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

    const handleAddCustomer = async (e) => {
        e.preventDefault()
        try {
            const response = await api.post('/customers', newCustomer)
            setCustomers([response.data.customer, ...customers])
            setSelectedCustomer(response.data.customer.id.toString())
            setShowNewCustomer(false)
            setNewCustomer({ name: '', phone: '', email: '' })
        } catch (error) { alert(error.response?.data?.error || 'حدث خطأ') }
    }

    const canProceedToStep2 = () => {
        return selectedCustomer && selectedRoom && date && startTime && endTime && !timeError && !conflictError
    }

    const handleSubmit = async () => {
        if (timeError || conflictError) {
            setError('يرجى تصحيح الأخطاء قبل المتابعة')
            return
        }
        setError('')
        setSubmitting(true)
        try {
            await api.post('/bookings', {
                customer_id: parseInt(selectedCustomer),
                room_id: parseInt(selectedRoom),
                start_time: `${date}T${startTime}:00`,
                end_time: `${date}T${endTime}:00`,
                drinks: selectedDrinks.map(d => ({ drinkId: d.id, quantity: d.quantity })),
                notes,
                status: bookingStatus
            })
            navigate('/bookings')
        } catch (error) { setError(error.response?.data?.error || 'حدث خطأ') }
        finally { setSubmitting(false) }
    }

    const getTodayDate = () => new Date().toISOString().split('T')[0]

    if (loading) return <div className="loading-container"><div className="spinner"></div></div>

    return (
        <div className="animate-fadeIn">
            <div className="page-header">
                <div className="page-title"><FiCalendar /><h1>حجز جديد</h1></div>
            </div>

            {/* Steps */}
            <div className="booking-steps mb-6">
                <div className={`booking-step ${step >= 1 ? 'active' : ''}`}><span className="step-number">1</span><span>العميل والغرفة</span></div>
                <div className="step-line"></div>
                <div className={`booking-step ${step >= 2 ? 'active' : ''}`}><span className="step-number">2</span><span>المشروبات</span></div>
                <div className="step-line"></div>
                <div className={`booking-step ${step >= 3 ? 'active' : ''}`}><span className="step-number">3</span><span>التأكيد</span></div>
            </div>

            <div className="grid" style={{ gridTemplateColumns: '1fr 320px', gap: 'var(--space-6)' }}>
                <div className="card">
                    <div className="card-body">
                        {step === 1 && (
                            <>
                                <div className="form-group">
                                    <label className="form-label">العميل *</label>
                                    <div className="flex gap-2">
                                        <select className="form-select" style={{ flex: 1 }} value={selectedCustomer} onChange={e => setSelectedCustomer(e.target.value)} required>
                                            <option value="">-- اختر العميل --</option>
                                            {customers.map(c => <option key={c.id} value={c.id}>{c.name} {c.phone ? `(${c.phone})` : ''}</option>)}
                                        </select>
                                        <button type="button" className="btn btn-secondary" onClick={() => setShowNewCustomer(true)}><FiPlus /></button>
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">الغرفة *</label>
                                    <select className="form-select" value={selectedRoom} onChange={e => setSelectedRoom(e.target.value)} required>
                                        <option value="">-- اختر الغرفة --</option>
                                        {rooms.map(r => <option key={r.id} value={r.id}>{r.name} - {r.price_per_hour} L.E/ساعة</option>)}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">التاريخ *</label>
                                    <input type="date" className="form-input" value={date} onChange={e => setDate(e.target.value)} min={getTodayDate()} required />
                                </div>
                                <div className="grid grid-2">
                                    <div className="form-group">
                                        <label className="form-label">وقت البداية *</label>
                                        <input type="time" className="form-input" value={startTime} onChange={e => setStartTime(e.target.value)} required />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">وقت النهاية *</label>
                                        <input type="time" className={`form-input ${timeError || conflictError ? 'input-error' : ''}`} value={endTime} onChange={e => setEndTime(e.target.value)} required />
                                    </div>
                                </div>
                                {timeError && (
                                    <div className="time-error">
                                        <FiAlertCircle /> {timeError}
                                    </div>
                                )}
                                {conflictError && (
                                    <div className="conflict-error">
                                        <FiAlertTriangle /> {conflictError}
                                    </div>
                                )}
                                <button className="btn btn-primary" onClick={() => setStep(2)} disabled={!canProceedToStep2()}>
                                    التالي <FiArrowLeft />
                                </button>
                            </>
                        )}

                        {step === 2 && (
                            <>
                                <h3 className="mb-4"><FiCoffee /> إضافة مشروبات (اختياري)</h3>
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
                                <div className="flex gap-4 mt-6">
                                    <button className="btn btn-secondary" onClick={() => setStep(1)}>السابق</button>
                                    <button className="btn btn-primary" onClick={() => setStep(3)}>التالي <FiArrowLeft /></button>
                                </div>
                            </>
                        )}

                        {step === 3 && (
                            <>
                                <h3 className="mb-4">تأكيد الحجز</h3>
                                {error && <div className="auth-error mb-4">{error}</div>}

                                <div className="form-group">
                                    <label className="form-label">حالة الحجز</label>
                                    <div className="status-options">
                                        <label className={`status-option ${bookingStatus === 'confirmed' ? 'selected' : ''}`}>
                                            <input type="radio" name="status" value="confirmed" checked={bookingStatus === 'confirmed'} onChange={e => setBookingStatus(e.target.value)} />
                                            <span className="status-badge confirmed">مؤكد</span>
                                        </label>
                                        <label className={`status-option ${bookingStatus === 'pending' ? 'selected' : ''}`}>
                                            <input type="radio" name="status" value="pending" checked={bookingStatus === 'pending'} onChange={e => setBookingStatus(e.target.value)} />
                                            <span className="status-badge pending">قيد الانتظار</span>
                                        </label>
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label className="form-label">ملاحظات</label>
                                    <textarea className="form-textarea" value={notes} onChange={e => setNotes(e.target.value)} rows="3" placeholder="ملاحظات إضافية..." />
                                </div>
                                <div className="flex gap-4">
                                    <button className="btn btn-secondary" onClick={() => setStep(2)}>السابق</button>
                                    <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
                                        {submitting ? 'جاري الحفظ...' : 'تأكيد الحجز'}
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>

                {/* Price Summary */}
                <div className="card" style={{ height: 'fit-content', position: 'sticky', top: 'var(--space-6)' }}>
                    <div className="card-header"><h4>ملخص الحجز</h4></div>
                    <div className="card-body">
                        {conflictError ? (
                            <div className="conflict-error-box">
                                <FiAlertTriangle size={24} />
                                <p>الغرفة مشغولة!</p>
                                <small>اختر وقت آخر</small>
                            </div>
                        ) : timeError ? (
                            <div className="time-error-box">
                                <FiAlertCircle size={24} />
                                <p>{timeError}</p>
                            </div>
                        ) : pricePreview ? (() => {
                            // Format duration as hours and minutes
                            const totalMins = pricePreview.durationMinutes || Math.round(pricePreview.durationHours * 60)
                            const hours = Math.floor(totalMins / 60)
                            const mins = totalMins % 60
                            const durationText = hours > 0
                                ? (mins > 0 ? `${hours} ساعة و ${mins} دقيقة` : `${hours} ساعة`)
                                : `${mins} دقيقة`
                            return (
                                <>
                                    <div className="summary-item"><span>الغرفة</span><span>{pricePreview.room?.name}</span></div>
                                    <div className="summary-item"><span>سعر الساعة</span><span>{pricePreview.room?.pricePerHour || '-'} L.E</span></div>
                                    <div className="summary-item"><span>المدة</span><span>{durationText}</span></div>
                                    <div className="summary-item"><span>سعر الغرفة</span><span>{pricePreview.roomPrice?.toFixed(2)} L.E</span></div>
                                    {pricePreview.drinksTotal > 0 && <div className="summary-item"><span>المشروبات</span><span>{pricePreview.drinksTotal} L.E</span></div>}
                                    <div className="summary-item"><span>الضريبة ({pricePreview.taxRate}%)</span><span>{pricePreview.taxAmount?.toFixed(2)} L.E</span></div>
                                    <hr />
                                    <div className="summary-item total"><span>الإجمالي</span><span>{pricePreview.totalAmount?.toFixed(2)} L.E</span></div>
                                </>
                            )
                        })() : <p className="text-gray text-center">اختر الغرفة والوقت</p>}
                    </div>
                </div>
            </div>

            {/* New Customer Modal */}
            {showNewCustomer && (
                <div className="modal-overlay" onClick={() => setShowNewCustomer(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header"><h3>إضافة عميل جديد</h3></div>
                        <form onSubmit={handleAddCustomer}>
                            <div className="modal-body">
                                <div className="form-group">
                                    <label className="form-label">الاسم *</label>
                                    <input className="form-input" value={newCustomer.name} onChange={e => setNewCustomer({ ...newCustomer, name: e.target.value })} required />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">الجوال</label>
                                    <input className="form-input" value={newCustomer.phone} onChange={e => setNewCustomer({ ...newCustomer, phone: e.target.value })} dir="ltr" />
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="submit" className="btn btn-primary">إضافة</button>
                                <button type="button" className="btn btn-secondary" onClick={() => setShowNewCustomer(false)}>إلغاء</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <style>{`
        .booking-steps { display: flex; align-items: center; justify-content: center; gap: var(--space-4); }
        .booking-step { display: flex; align-items: center; gap: var(--space-2); color: var(--gray-400); }
        .booking-step.active { color: var(--primary-600); }
        .step-number { width: 32px; height: 32px; border-radius: 50%; background: var(--gray-200); display: flex; align-items: center; justify-content: center; font-weight: 700; }
        .booking-step.active .step-number { background: var(--primary-500); color: white; }
        .step-line { width: 60px; height: 2px; background: var(--gray-200); }
        .drinks-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: var(--space-3); }
        .drink-card { padding: var(--space-3); border: 2px solid var(--gray-200); border-radius: var(--radius-lg); cursor: pointer; text-align: center; transition: all var(--transition-fast); position: relative; }
        .drink-card:hover { border-color: var(--primary-300); }
        .drink-card.selected { border-color: var(--primary-500); background: var(--primary-50); }
        .drink-check { position: absolute; top: var(--space-2); left: var(--space-2); color: var(--primary-500); }
        .drink-name { display: block; font-weight: 600; margin-bottom: var(--space-1); font-size: 0.875rem; }
        .drink-price { color: var(--gray-500); font-size: 0.75rem; }
        .drink-quantity { display: flex; align-items: center; justify-content: center; gap: var(--space-2); margin-top: var(--space-2); }
        .drink-quantity button { width: 24px; height: 24px; border: 1px solid var(--gray-300); border-radius: var(--radius-sm); background: white; cursor: pointer; }
        .summary-item { display: flex; justify-content: space-between; margin-bottom: var(--space-3); font-size: 0.875rem; }
        .summary-item.total { font-size: 1.125rem; font-weight: 700; color: var(--primary-600); }
        .auth-error { background: var(--error-100); color: var(--error-500); padding: var(--space-3); border-radius: var(--radius-lg); text-align: center; }
        .time-error { display: flex; align-items: center; gap: var(--space-2); color: var(--error-500); background: var(--error-100); padding: var(--space-3); border-radius: var(--radius-lg); margin-bottom: var(--space-4); }
        .time-error-box { text-align: center; color: var(--error-500); padding: var(--space-4); }
        .time-error-box p { margin-top: var(--space-2); }
        .conflict-error { display: flex; align-items: center; gap: var(--space-2); color: #d97706; background: #fef3c7; padding: var(--space-3); border-radius: var(--radius-lg); margin-bottom: var(--space-4); }
        .conflict-error-box { text-align: center; color: #d97706; background: #fef3c7; padding: var(--space-4); border-radius: var(--radius-lg); }
        .conflict-error-box p { margin-top: var(--space-2); font-weight: 600; }
        .conflict-error-box small { color: #92400e; }
        .input-error { border-color: var(--error-500) !important; }
        .status-options { display: flex; gap: var(--space-3); }
        .status-option { display: flex; align-items: center; gap: var(--space-2); padding: var(--space-3) var(--space-4); border: 2px solid var(--gray-200); border-radius: var(--radius-lg); cursor: pointer; transition: all var(--transition-fast); }
        .status-option:hover { border-color: var(--primary-300); }
        .status-option.selected { border-color: var(--primary-500); background: var(--primary-50); }
        .status-option input { display: none; }
        .status-badge { padding: var(--space-1) var(--space-3); border-radius: var(--radius-full); font-weight: 600; font-size: 0.875rem; }
        .status-badge.confirmed { background: var(--success-100); color: var(--success-500); }
        .status-badge.pending { background: #fef3c7; color: #d97706; }
      `}</style>
        </div>
    )
}

export default NewBooking
