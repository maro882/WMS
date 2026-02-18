import { useState, useEffect } from 'react'
import api from '../services/api'
import { FiCoffee, FiPlus, FiEdit2, FiTrash2 } from 'react-icons/fi'

function Drinks() {
    const [drinks, setDrinks] = useState([])
    const [loading, setLoading] = useState(true)
    const [showModal, setShowModal] = useState(false)
    const [editingDrink, setEditingDrink] = useState(null)
    const [formData, setFormData] = useState({ name: '', name_en: '', price: '', category: 'hot' })
    const [saving, setSaving] = useState(false)

    useEffect(() => { loadDrinks() }, [])

    const loadDrinks = async () => {
        try { const r = await api.get('/drinks'); setDrinks(r.data) }
        catch (e) { console.error(e) }
        finally { setLoading(false) }
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setSaving(true)
        try {
            // Convert price to number
            const data = {
                ...formData,
                price: parseFloat(formData.price)
            }
            if (editingDrink) {
                await api.put(`/drinks/${editingDrink.id}`, data)
            } else {
                await api.post('/drinks', data)
            }
            setShowModal(false)
            setEditingDrink(null)
            resetForm()
            loadDrinks()
        } catch (e) {
            console.error('Save error:', e)
            alert(e.response?.data?.error || 'حدث خطأ')
        }
        finally { setSaving(false) }
    }

    const handleEdit = (drink) => {
        setEditingDrink(drink)
        setFormData({
            name: drink.name,
            name_en: drink.name_en || '',
            price: drink.price.toString(),
            category: drink.category || 'hot'
        })
        setShowModal(true)
    }

    const handleDelete = async (id) => {
        if (!confirm('هل أنت متأكد من حذف هذا المشروب؟')) return
        try {
            await api.delete(`/drinks/${id}`)
            loadDrinks()
        }
        catch (e) { alert(e.response?.data?.error || 'حدث خطأ') }
    }

    const resetForm = () => setFormData({ name: '', name_en: '', price: '', category: 'hot' })
    const categoryLabels = { hot: 'ساخن', cold: 'بارد', snack: 'وجبة خفيفة' }

    if (loading) return <div className="loading-container"><div className="spinner"></div></div>

    return (
        <div className="animate-fadeIn">
            <div className="page-header">
                <div className="page-title"><FiCoffee /><h1>إدارة المشروبات</h1></div>
                <button className="btn btn-primary" onClick={() => { resetForm(); setEditingDrink(null); setShowModal(true) }}><FiPlus /> إضافة مشروب</button>
            </div>

            <div className="table-container card">
                <table className="table">
                    <thead><tr><th>الاسم</th><th>التصنيف</th><th>السعر</th><th>الحالة</th><th>إجراءات</th></tr></thead>
                    <tbody>
                        {drinks.map(d => (
                            <tr key={d.id}>
                                <td><strong>{d.name}</strong></td>
                                <td><span className="badge badge-primary">{categoryLabels[d.category] || d.category}</span></td>
                                <td>{d.price} L.E</td>
                                <td><span className={`badge ${d.is_available ? 'badge-success' : 'badge-error'}`}>{d.is_available ? 'متاح' : 'غير متاح'}</span></td>
                                <td><div className="flex gap-2"><button className="btn btn-secondary btn-sm" onClick={() => handleEdit(d)}><FiEdit2 /></button><button className="btn btn-danger btn-sm" onClick={() => handleDelete(d.id)}><FiTrash2 /></button></div></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header"><h3>{editingDrink ? 'تعديل مشروب' : 'إضافة مشروب'}</h3></div>
                        <form onSubmit={handleSubmit}>
                            <div className="modal-body">
                                <div className="form-group"><label className="form-label">الاسم *</label><input className="form-input" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} required /></div>
                                <div className="grid grid-2">
                                    <div className="form-group"><label className="form-label">التصنيف</label><select className="form-select" value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })}><option value="hot">ساخن</option><option value="cold">بارد</option><option value="snack">وجبة خفيفة</option></select></div>
                                    <div className="form-group"><label className="form-label">السعر *</label><input type="number" step="0.01" min="0" className="form-input" value={formData.price} onChange={e => setFormData({ ...formData, price: e.target.value })} required /></div>
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'جاري الحفظ...' : (editingDrink ? 'حفظ' : 'إضافة')}</button>
                                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>إلغاء</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Drinks
