import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import { FiUsers, FiPlus, FiEdit2, FiTrash2, FiEye, FiSearch } from 'react-icons/fi'

function Customers() {
    const [customers, setCustomers] = useState([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [showModal, setShowModal] = useState(false)
    const [editingCustomer, setEditingCustomer] = useState(null)
    const [formData, setFormData] = useState({ name: '', email: '', phone: '', notes: '' })

    useEffect(() => { loadCustomers() }, [search])

    const loadCustomers = async () => {
        try {
            const params = search ? `?search=${search}` : ''
            const response = await api.get(`/customers${params}`)
            setCustomers(response.data)
        } catch (error) { console.error('Failed:', error) }
        finally { setLoading(false) }
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        try {
            if (editingCustomer) {
                await api.put(`/customers/${editingCustomer.id}`, formData)
            } else {
                await api.post('/customers', formData)
            }
            setShowModal(false)
            setEditingCustomer(null)
            resetForm()
            loadCustomers()
        } catch (error) { alert(error.response?.data?.error || 'حدث خطأ') }
    }

    const handleEdit = (customer) => {
        setEditingCustomer(customer)
        setFormData({ name: customer.name, email: customer.email || '', phone: customer.phone || '', notes: customer.notes || '' })
        setShowModal(true)
    }

    const handleDelete = async (id) => {
        if (!confirm('هل أنت متأكد من حذف هذا العميل؟')) return
        try {
            await api.delete(`/customers/${id}`)
            loadCustomers()
        } catch (error) { alert(error.response?.data?.error || 'حدث خطأ') }
    }

    const resetForm = () => setFormData({ name: '', email: '', phone: '', notes: '' })
    const formatDate = (dateStr) => new Date(dateStr).toLocaleDateString('ar-SA')

    if (loading) return <div className="loading-container"><div className="spinner"></div></div>

    return (
        <div className="animate-fadeIn">
            <div className="page-header">
                <div className="page-title"><FiUsers /><h1>إدارة العملاء</h1></div>
                <button className="btn btn-primary" onClick={() => { resetForm(); setEditingCustomer(null); setShowModal(true) }}>
                    <FiPlus /> إضافة عميل
                </button>
            </div>

            <div className="card mb-6">
                <div className="card-body">
                    <div className="search-box">
                        <FiSearch className="search-icon" />
                        <input type="text" className="form-input" placeholder="البحث بالاسم أو البريد أو الجوال..." value={search} onChange={e => setSearch(e.target.value)} />
                    </div>
                </div>
            </div>

            {customers.length === 0 ? (
                <div className="card"><div className="empty-state"><div className="empty-state-icon">👥</div><p>لا يوجد عملاء</p></div></div>
            ) : (
                <div className="table-container card">
                    <table className="table">
                        <thead>
                            <tr><th>الاسم</th><th>الجوال</th><th>البريد</th><th>الحجوزات</th><th>إجمالي الإنفاق</th><th>تاريخ التسجيل</th><th>إجراءات</th></tr>
                        </thead>
                        <tbody>
                            {customers.map(c => (
                                <tr key={c.id}>
                                    <td><strong>{c.name}</strong></td>
                                    <td>{c.phone || '-'}</td>
                                    <td>{c.email || '-'}</td>
                                    <td>{c.total_bookings}</td>
                                    <td>{c.total_spent?.toFixed(0)} L.E</td>
                                    <td>{formatDate(c.created_at)}</td>
                                    <td>
                                        <div className="flex gap-2">
                                            <Link to={`/customers/${c.id}`} className="btn btn-secondary btn-sm"><FiEye /></Link>
                                            <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(c)}><FiEdit2 /></button>
                                            <button className="btn btn-danger btn-sm" onClick={() => handleDelete(c.id)}><FiTrash2 /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>{editingCustomer ? 'تعديل عميل' : 'إضافة عميل جديد'}</h3>
                            <button onClick={() => setShowModal(false)} className="btn btn-secondary btn-sm">×</button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="modal-body">
                                <div className="form-group">
                                    <label className="form-label">الاسم *</label>
                                    <input className="form-input" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} required placeholder="أدخل اسم العميل" />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">رقم الجوال</label>
                                    <input className="form-input" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} placeholder="05xxxxxxxx" dir="ltr" />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">البريد الإلكتروني</label>
                                    <input type="email" className="form-input" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} placeholder="example@email.com" dir="ltr" />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">ملاحظات</label>
                                    <textarea className="form-textarea" value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} rows="2" placeholder="ملاحظات إضافية عن العميل..." />
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="submit" className="btn btn-primary">{editingCustomer ? 'حفظ التعديلات' : 'إضافة العميل'}</button>
                                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>إلغاء</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <style>{`
        .search-box { position: relative; max-width: 400px; }
        .search-icon { position: absolute; right: var(--space-4); top: 50%; transform: translateY(-50%); color: var(--gray-400); }
        .search-box .form-input { padding-right: var(--space-10); }
      `}</style>
        </div>
    )
}

export default Customers
