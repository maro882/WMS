import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { FiSettings, FiSave, FiUserPlus, FiKey, FiShield, FiCheck, FiX, FiAlertTriangle, FiRefreshCw } from 'react-icons/fi'
import { useAuth } from '../context/AuthContext'

function Settings() {
    const navigate = useNavigate()
    const { logout } = useAuth()
    const [settings, setSettings] = useState({})
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [activeTab, setActiveTab] = useState('general')

    // Admin management
    const [newAdmin, setNewAdmin] = useState({ name: '', email: '', password: '' })
    const [addingAdmin, setAddingAdmin] = useState(false)
    const [adminMessage, setAdminMessage] = useState({ type: '', text: '' })

    // Password reset
    const [resetEmail, setResetEmail] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [resettingPassword, setResettingPassword] = useState(false)
    const [resetMessage, setResetMessage] = useState({ type: '', text: '' })

    // System reset
    const [showResetConfirm, setShowResetConfirm] = useState(false)
    const [resetConfirmText, setResetConfirmText] = useState('')
    const [resettingSystem, setResettingSystem] = useState(false)

    useEffect(() => { loadSettings() }, [])

    const loadSettings = async () => {
        try { const r = await api.get('/admin/settings'); setSettings(r.data) }
        catch (e) { console.error(e) }
        finally { setLoading(false) }
    }

    const handleSave = async () => {
        setSaving(true)
        try {
            await api.put('/admin/settings', settings)
            setAdminMessage({ type: 'success', text: 'تم حفظ الإعدادات بنجاح' })
            setTimeout(() => setAdminMessage({ type: '', text: '' }), 3000)
        }
        catch (e) { setAdminMessage({ type: 'error', text: e.response?.data?.error || 'حدث خطأ' }) }
        finally { setSaving(false) }
    }

    const handleAddAdmin = async (e) => {
        e.preventDefault()
        if (!newAdmin.name || !newAdmin.email || !newAdmin.password) {
            setAdminMessage({ type: 'error', text: 'جميع الحقول مطلوبة' })
            return
        }
        if (newAdmin.password.length < 6) {
            setAdminMessage({ type: 'error', text: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' })
            return
        }
        setAddingAdmin(true)
        try {
            await api.post('/admin/create-admin', newAdmin)
            setAdminMessage({ type: 'success', text: 'تم إضافة المدير بنجاح' })
            setNewAdmin({ name: '', email: '', password: '' })
        }
        catch (e) { setAdminMessage({ type: 'error', text: e.response?.data?.error || 'حدث خطأ' }) }
        finally { setAddingAdmin(false) }
    }

    const handleResetPassword = async (e) => {
        e.preventDefault()
        if (!resetEmail || !newPassword) {
            setResetMessage({ type: 'error', text: 'البريد وكلمة المرور الجديدة مطلوبان' })
            return
        }
        if (newPassword.length < 6) {
            setResetMessage({ type: 'error', text: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' })
            return
        }
        setResettingPassword(true)
        try {
            await api.post('/admin/reset-password', { email: resetEmail, new_password: newPassword })
            setResetMessage({ type: 'success', text: 'تم إعادة تعيين كلمة المرور بنجاح' })
            setResetEmail('')
            setNewPassword('')
        }
        catch (e) { setResetMessage({ type: 'error', text: e.response?.data?.error || 'حدث خطأ' }) }
        finally { setResettingPassword(false) }
    }

    const handleSystemReset = async () => {
        if (resetConfirmText !== 'إعادة تعيين') {
            alert('يرجى كتابة "إعادة تعيين" للتأكيد')
            return
        }
        setResettingSystem(true)
        try {
            await api.post('/admin/reset-system')
            alert('تم إعادة تعيين النظام بنجاح. سيتم تسجيل خروجك الآن.')
            logout()
            navigate('/login')
        }
        catch (e) { alert(e.response?.data?.error || 'حدث خطأ') }
        finally {
            setResettingSystem(false)
            setShowResetConfirm(false)
            setResetConfirmText('')
        }
    }

    const updateSetting = (key, value) => setSettings(prev => ({ ...prev, [key]: value }))

    if (loading) return <div className="loading-container"><div className="spinner"></div></div>

    return (
        <div className="animate-fadeIn">
            <div className="page-header">
                <div className="page-title"><FiSettings /><h1>إعدادات النظام</h1></div>
                {activeTab === 'general' && (
                    <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                        <FiSave /> {saving ? 'جاري الحفظ...' : 'حفظ الإعدادات'}
                    </button>
                )}
            </div>

            {/* Tabs */}
            <div className="settings-tabs mb-6">
                <button className={`settings-tab ${activeTab === 'general' ? 'active' : ''}`} onClick={() => setActiveTab('general')}>
                    <FiSettings /> الإعدادات العامة
                </button>
                <button className={`settings-tab ${activeTab === 'admin' ? 'active' : ''}`} onClick={() => setActiveTab('admin')}>
                    <FiShield /> إدارة المديرين
                </button>
                <button className={`settings-tab ${activeTab === 'advanced' ? 'active' : ''}`} onClick={() => setActiveTab('advanced')}>
                    <FiAlertTriangle /> إعدادات متقدمة
                </button>
            </div>

            {/* General Settings Tab */}
            {activeTab === 'general' && (
                <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 'var(--space-6)' }}>
                    <div className="card">
                        <div className="card-header"><h4>معلومات المنشأة</h4></div>
                        <div className="card-body">
                            <div className="form-group"><label className="form-label">اسم المنشأة (عربي)</label><input className="form-input" value={settings.workspace_name || ''} onChange={e => updateSetting('workspace_name', e.target.value)} /></div>
                            <div className="form-group"><label className="form-label">اسم المنشأة (إنجليزي)</label><input className="form-input" value={settings.workspace_name_en || ''} onChange={e => updateSetting('workspace_name_en', e.target.value)} /></div>
                        </div>
                    </div>

                    <div className="card">
                        <div className="card-header"><h4>ساعات العمل</h4></div>
                        <div className="card-body">
                            <div className="form-group"><label className="form-label">وقت البداية</label><input type="time" className="form-input" value={settings.working_hours_start || '08:00'} onChange={e => updateSetting('working_hours_start', e.target.value)} /></div>
                            <div className="form-group"><label className="form-label">وقت النهاية</label><input type="time" className="form-input" value={settings.working_hours_end || '22:00'} onChange={e => updateSetting('working_hours_end', e.target.value)} /></div>
                        </div>
                    </div>

                    <div className="card">
                        <div className="card-header"><h4>الإعدادات المالية</h4></div>
                        <div className="card-body">
                            <div className="form-group"><label className="form-label">نسبة الضريبة (%)</label><input type="number" min="0" max="100" className="form-input" value={settings.tax_rate || 0} onChange={e => updateSetting('tax_rate', e.target.value)} /></div>
                            <div className="form-group"><label className="form-label">العملة</label><input className="form-input" value={settings.currency || 'EGP'} onChange={e => updateSetting('currency', e.target.value)} /></div>
                            <div className="form-group"><label className="form-label">رمز العملة</label><input className="form-input" value={settings.currency_symbol || 'L.E'} onChange={e => updateSetting('currency_symbol', e.target.value)} /></div>
                        </div>
                    </div>
                </div>
            )}

            {/* Admin Management Tab */}
            {activeTab === 'admin' && (
                <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 'var(--space-6)' }}>
                    {/* Add New Admin */}
                    <div className="card">
                        <div className="card-header">
                            <h4><FiUserPlus style={{ marginLeft: '8px' }} /> إضافة مدير جديد</h4>
                        </div>
                        <div className="card-body">
                            {adminMessage.text && activeTab === 'admin' && (
                                <div className={`message-box ${adminMessage.type}`}>
                                    {adminMessage.type === 'success' ? <FiCheck /> : <FiX />}
                                    {adminMessage.text}
                                </div>
                            )}
                            <form onSubmit={handleAddAdmin}>
                                <div className="form-group">
                                    <label className="form-label">الاسم *</label>
                                    <input className="form-input" placeholder="اسم المدير" value={newAdmin.name} onChange={e => setNewAdmin({ ...newAdmin, name: e.target.value })} required />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">البريد الإلكتروني *</label>
                                    <input type="email" className="form-input" placeholder="admin@example.com" dir="ltr" value={newAdmin.email} onChange={e => setNewAdmin({ ...newAdmin, email: e.target.value })} required />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">كلمة المرور *</label>
                                    <input type="password" className="form-input" placeholder="6 أحرف على الأقل" value={newAdmin.password} onChange={e => setNewAdmin({ ...newAdmin, password: e.target.value })} required minLength="6" />
                                </div>
                                <button type="submit" className="btn btn-primary" disabled={addingAdmin} style={{ width: '100%' }}>
                                    <FiUserPlus /> {addingAdmin ? 'جاري الإضافة...' : 'إضافة مدير'}
                                </button>
                            </form>
                        </div>
                    </div>

                    {/* Reset Password */}
                    <div className="card">
                        <div className="card-header">
                            <h4><FiKey style={{ marginLeft: '8px' }} /> إعادة تعيين كلمة المرور</h4>
                        </div>
                        <div className="card-body">
                            {resetMessage.text && (
                                <div className={`message-box ${resetMessage.type}`}>
                                    {resetMessage.type === 'success' ? <FiCheck /> : <FiX />}
                                    {resetMessage.text}
                                </div>
                            )}
                            <form onSubmit={handleResetPassword}>
                                <div className="form-group">
                                    <label className="form-label">البريد الإلكتروني للمستخدم *</label>
                                    <input type="email" className="form-input" placeholder="user@example.com" dir="ltr" value={resetEmail} onChange={e => setResetEmail(e.target.value)} required />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">كلمة المرور الجديدة *</label>
                                    <input type="password" className="form-input" placeholder="كلمة المرور الجديدة" value={newPassword} onChange={e => setNewPassword(e.target.value)} required minLength="6" />
                                </div>
                                <button type="submit" className="btn btn-warning" disabled={resettingPassword} style={{ width: '100%' }}>
                                    <FiKey /> {resettingPassword ? 'جاري إعادة التعيين...' : 'إعادة تعيين كلمة المرور'}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Advanced Settings Tab */}
            {activeTab === 'advanced' && (
                <div className="grid" style={{ gridTemplateColumns: '1fr', gap: 'var(--space-6)', maxWidth: '600px' }}>
                    <div className="card danger-zone">
                        <div className="card-header danger-header">
                            <h4><FiAlertTriangle style={{ marginLeft: '8px' }} /> منطقة الخطر</h4>
                        </div>
                        <div className="card-body">
                            <div className="danger-item">
                                <div className="danger-info">
                                    <h5><FiRefreshCw /> إعادة تعيين النظام</h5>
                                    <p>سيتم حذف جميع البيانات: العملاء، الحجوزات، الفواتير، الغرف، المشروبات. سيتم الإبقاء على حساب المدير الافتراضي فقط.</p>
                                    <p className="danger-warning">⚠️ هذا الإجراء لا يمكن التراجع عنه!</p>
                                </div>
                                <button className="btn btn-danger" onClick={() => setShowResetConfirm(true)}>
                                    <FiRefreshCw /> إعادة تعيين النظام
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Reset Confirmation Modal */}
            {showResetConfirm && (
                <div className="modal-overlay" onClick={() => setShowResetConfirm(false)}>
                    <div className="modal danger-modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header danger-header">
                            <h3><FiAlertTriangle /> تأكيد إعادة تعيين النظام</h3>
                        </div>
                        <div className="modal-body">
                            <div className="reset-warning">
                                <FiAlertTriangle size={48} />
                                <h4>هل أنت متأكد؟</h4>
                                <p>سيتم حذف جميع البيانات بشكل نهائي:</p>
                                <ul>
                                    <li>جميع العملاء</li>
                                    <li>جميع الحجوزات</li>
                                    <li>جميع الفواتير</li>
                                    <li>جميع الغرف</li>
                                    <li>جميع المشروبات</li>
                                </ul>
                                <p className="confirm-text">اكتب <strong>"إعادة تعيين"</strong> للتأكيد:</p>
                                <input
                                    className="form-input"
                                    value={resetConfirmText}
                                    onChange={e => setResetConfirmText(e.target.value)}
                                    placeholder="إعادة تعيين"
                                />
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button
                                className="btn btn-danger"
                                onClick={handleSystemReset}
                                disabled={resettingSystem || resetConfirmText !== 'إعادة تعيين'}
                            >
                                {resettingSystem ? 'جاري إعادة التعيين...' : 'تأكيد إعادة التعيين'}
                            </button>
                            <button className="btn btn-secondary" onClick={() => { setShowResetConfirm(false); setResetConfirmText('') }}>
                                إلغاء
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
        .settings-tabs { display: flex; gap: var(--space-2); background: white; padding: var(--space-2); border-radius: var(--radius-lg); box-shadow: var(--shadow-sm); }
        .settings-tab { display: flex; align-items: center; gap: var(--space-2); padding: var(--space-3) var(--space-5); border: none; background: transparent; border-radius: var(--radius-lg); font-size: 0.9rem; font-weight: 600; color: var(--gray-500); cursor: pointer; transition: all var(--transition-fast); }
        .settings-tab:hover { color: var(--gray-700); background: var(--gray-100); }
        .settings-tab.active { background: var(--primary-500); color: white; }
        .message-box { display: flex; align-items: center; gap: var(--space-2); padding: var(--space-3); border-radius: var(--radius-lg); margin-bottom: var(--space-4); font-size: 0.9rem; }
        .message-box.success { background: var(--success-100); color: var(--success-500); }
        .message-box.error { background: var(--error-100); color: var(--error-500); }
        .btn-warning { background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: white; }
        .btn-warning:hover { box-shadow: 0 4px 12px rgba(245, 158, 11, 0.3); }
        
        /* Danger Zone Styles */
        .danger-zone { border: 2px solid var(--error-200); }
        .danger-header { background: var(--error-100); color: var(--error-500); }
        .danger-header h4 { color: var(--error-500); }
        .danger-item { display: flex; flex-direction: column; gap: var(--space-4); }
        .danger-info h5 { display: flex; align-items: center; gap: var(--space-2); font-size: 1.1rem; margin-bottom: var(--space-2); }
        .danger-info p { color: var(--gray-600); font-size: 0.9rem; line-height: 1.6; }
        .danger-warning { color: var(--error-500) !important; font-weight: 600; margin-top: var(--space-2); }
        
        /* Reset Modal */
        .danger-modal { border: 2px solid var(--error-300); }
        .reset-warning { text-align: center; }
        .reset-warning svg { color: var(--error-500); margin-bottom: var(--space-4); }
        .reset-warning h4 { font-size: 1.5rem; margin-bottom: var(--space-3); }
        .reset-warning ul { text-align: right; background: var(--error-50); padding: var(--space-4); border-radius: var(--radius-lg); margin: var(--space-4) 0; }
        .reset-warning li { padding: var(--space-1) 0; color: var(--gray-600); }
        .confirm-text { font-weight: 600; margin-bottom: var(--space-2); }
        .confirm-text strong { color: var(--error-500); }
      `}</style>
        </div>
    )
}

export default Settings
