import { useState, useEffect } from 'react'
import api from '../services/api'
import { FiFileText } from 'react-icons/fi'

function Invoices() {
    const [invoices, setInvoices] = useState([])
    const [loading, setLoading] = useState(true)
    const [filter, setFilter] = useState({ status: '', date: '' })
    const [selectedInvoice, setSelectedInvoice] = useState(null)

    useEffect(() => { loadInvoices() }, [filter])

    const loadInvoices = async () => {
        try {
            const params = new URLSearchParams()
            if (filter.status) params.append('status', filter.status)
            if (filter.date) params.append('date', filter.date)
            const r = await api.get(`/invoices?${params}`)
            setInvoices(r.data)
        } catch (e) { console.error(e) }
        finally { setLoading(false) }
    }

    const viewInvoice = async (id) => {
        try { const r = await api.get(`/invoices/${id}`); setSelectedInvoice(r.data) }
        catch (e) { console.error(e) }
    }

    const formatDate = (d) => new Date(d).toLocaleDateString('ar-SA')
    const statusLabels = { paid: 'مدفوعة', pending: 'غير مدفوعة', cancelled: 'ملغاة' }
    const statusColors = { paid: 'badge-success', pending: 'badge-warning', cancelled: 'badge-error' }

    if (loading) return <div className="loading-container"><div className="spinner"></div></div>

    return (
        <div className="animate-fadeIn">
            <div className="page-header"><div className="page-title"><FiFileText /><h1>الفواتير</h1></div></div>

            <div className="card mb-6">
                <div className="card-body flex gap-4">
                    <select className="form-select" style={{ width: 'auto' }} value={filter.status} onChange={e => setFilter({ ...filter, status: e.target.value })}>
                        <option value="">جميع الحالات</option><option value="paid">مدفوعة</option><option value="pending">غير مدفوعة</option><option value="cancelled">ملغاة</option>
                    </select>
                    <input type="date" className="form-input" style={{ width: 'auto' }} value={filter.date} onChange={e => setFilter({ ...filter, date: e.target.value })} />
                </div>
            </div>

            <div className="table-container card">
                <table className="table">
                    <thead><tr><th>رقم الفاتورة</th><th>رقم الحجز</th><th>العميل</th><th>الغرفة</th><th>التاريخ</th><th>المبلغ</th><th>الحالة</th><th>عرض</th></tr></thead>
                    <tbody>
                        {invoices.map(i => (
                            <tr key={i.id}>
                                <td><strong>{i.invoice_number}</strong></td>
                                <td>{i.booking_number}</td>
                                <td>{i.customer_name}</td>
                                <td>{i.room_name}</td>
                                <td>{formatDate(i.created_at)}</td>
                                <td>{i.total_amount?.toFixed(0)} L.E</td>
                                <td><span className={`badge ${statusColors[i.status]}`}>{statusLabels[i.status]}</span></td>
                                <td><button className="btn btn-secondary btn-sm" onClick={() => viewInvoice(i.id)}>عرض</button></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {selectedInvoice && (
                <div className="modal-overlay" onClick={() => setSelectedInvoice(null)}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 550 }}>
                        <div className="modal-header"><h3>فاتورة #{selectedInvoice.invoice_number}</h3><button onClick={() => setSelectedInvoice(null)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer' }}>×</button></div>
                        <div className="modal-body">
                            <div style={{ textAlign: 'center', marginBottom: 'var(--space-4)', paddingBottom: 'var(--space-4)', borderBottom: '2px solid var(--gray-200)' }}>
                                <h2 style={{ color: 'var(--primary-600)' }}>{selectedInvoice.settings?.workspace_name || 'مساحة العمل'}</h2><p>فاتورة ضريبية</p>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
                                <div><strong>العميل:</strong> {selectedInvoice.customer_name}</div>
                                <div><strong>التاريخ:</strong> {formatDate(selectedInvoice.created_at)}</div>
                            </div>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead><tr style={{ background: 'var(--gray-50)' }}><th style={{ padding: 'var(--space-3)', textAlign: 'right' }}>البيان</th><th style={{ padding: 'var(--space-3)', textAlign: 'right' }}>المبلغ</th></tr></thead>
                                <tbody>
                                    <tr><td style={{ padding: 'var(--space-3)', borderBottom: '1px solid var(--gray-200)' }}>{selectedInvoice.room_name} ({selectedInvoice.duration_hours} ساعة)</td><td style={{ padding: 'var(--space-3)', borderBottom: '1px solid var(--gray-200)' }}>{selectedInvoice.room_price} L.E</td></tr>
                                    {selectedInvoice.drinks?.map(d => <tr key={d.id}><td style={{ padding: 'var(--space-3)', borderBottom: '1px solid var(--gray-200)' }}>{d.drink_name} × {d.quantity}</td><td style={{ padding: 'var(--space-3)', borderBottom: '1px solid var(--gray-200)' }}>{d.total_price} L.E</td></tr>)}
                                </tbody>
                                <tfoot>
                                    <tr><td style={{ padding: 'var(--space-3)' }}>المجموع الفرعي</td><td style={{ padding: 'var(--space-3)' }}>{selectedInvoice.subtotal} L.E</td></tr>
                                    <tr><td style={{ padding: 'var(--space-3)' }}>الضريبة (15%)</td><td style={{ padding: 'var(--space-3)' }}>{selectedInvoice.tax_amount} L.E</td></tr>
                                    <tr style={{ fontWeight: 'bold', color: 'var(--primary-600)' }}><td style={{ padding: 'var(--space-3)', borderTop: '2px solid var(--gray-200)' }}>الإجمالي</td><td style={{ padding: 'var(--space-3)', borderTop: '2px solid var(--gray-200)' }}>{selectedInvoice.total_amount} L.E</td></tr>
                                </tfoot>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Invoices
