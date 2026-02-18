import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import { FiSearch, FiUser, FiCalendar, FiGrid, FiFileText, FiCoffee, FiClock } from 'react-icons/fi'

function Search() {
    const [query, setQuery] = useState('')
    const [searchType, setSearchType] = useState('all')
    const [results, setResults] = useState(null)
    const [loading, setLoading] = useState(false)
    const [dateFilter, setDateFilter] = useState('')

    const handleSearch = async () => {
        if (!query.trim() && !dateFilter) return
        setLoading(true)
        try {
            const params = new URLSearchParams()
            if (query.trim()) params.append('q', query.trim())
            if (searchType !== 'all') params.append('type', searchType)
            if (dateFilter) params.append('date', dateFilter)

            const response = await api.get(`/search?${params}`)
            setResults(response.data)
        } catch (error) {
            console.error('Search failed:', error)
            setResults({ customers: [], bookings: [], rooms: [], invoices: [], drinks: [] })
        }
        finally { setLoading(false) }
    }

    useEffect(() => {
        const timer = setTimeout(() => {
            if (query.trim() || dateFilter) handleSearch()
        }, 300)
        return () => clearTimeout(timer)
    }, [query, searchType, dateFilter])

    const formatDate = (dateStr) => new Date(dateStr).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' })
    const formatTime = (dateStr) => new Date(dateStr).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })

    const ResultCard = ({ type, icon: Icon, title, items, renderItem }) => {
        if (!items || items.length === 0) return null
        return (
            <div className="result-section">
                <div className="result-header">
                    <Icon />
                    <h3>{title}</h3>
                    <span className="result-count">{items.length}</span>
                </div>
                <div className="result-items">
                    {items.map(renderItem)}
                </div>
            </div>
        )
    }

    const hasResults = results && (
        results.customers?.length > 0 ||
        results.bookings?.length > 0 ||
        results.rooms?.length > 0 ||
        results.invoices?.length > 0 ||
        results.drinks?.length > 0
    )

    return (
        <div className="animate-fadeIn">
            <div className="page-header">
                <div className="page-title"><FiSearch /><h1>البحث</h1></div>
            </div>

            {/* Search Box */}
            <div className="card mb-6">
                <div className="card-body">
                    <div className="search-container">
                        <div className="search-input-wrapper">
                            <FiSearch className="search-icon" />
                            <input
                                type="text"
                                className="search-input"
                                placeholder="ابحث عن عميل، حجز، غرفة، فاتورة..."
                                value={query}
                                onChange={e => setQuery(e.target.value)}
                                autoFocus
                            />
                        </div>
                        <div className="search-filters">
                            <select className="form-select" value={searchType} onChange={e => setSearchType(e.target.value)}>
                                <option value="all">الكل</option>
                                <option value="customers">العملاء</option>
                                <option value="bookings">الحجوزات</option>
                                <option value="rooms">الغرف</option>
                                <option value="invoices">الفواتير</option>
                                <option value="drinks">المشروبات</option>
                            </select>
                            <input
                                type="date"
                                className="form-input"
                                value={dateFilter}
                                onChange={e => setDateFilter(e.target.value)}
                                title="البحث بالتاريخ"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Results */}
            {loading ? (
                <div className="loading-container"><div className="spinner"></div></div>
            ) : results ? (
                hasResults ? (
                    <div className="search-results">
                        {/* Customers */}
                        <ResultCard
                            type="customers"
                            icon={FiUser}
                            title="العملاء"
                            items={results.customers}
                            renderItem={customer => (
                                <Link to={`/customers/${customer.id}`} key={customer.id} className="result-item">
                                    <div className="result-item-main">
                                        <strong>{customer.name}</strong>
                                        <span className="result-item-sub">{customer.email}</span>
                                    </div>
                                    <div className="result-item-details">
                                        <span>{customer.phone}</span>
                                        <span className="badge badge-primary">{customer.booking_count || 0} حجز</span>
                                    </div>
                                </Link>
                            )}
                        />

                        {/* Bookings */}
                        <ResultCard
                            type="bookings"
                            icon={FiCalendar}
                            title="الحجوزات"
                            items={results.bookings}
                            renderItem={booking => (
                                <div key={booking.id} className="result-item">
                                    <div className="result-item-main">
                                        <strong>#{booking.booking_number}</strong>
                                        <span className="result-item-sub">{booking.customer_name}</span>
                                    </div>
                                    <div className="result-item-details">
                                        <span><FiGrid /> {booking.room_name}</span>
                                        <span><FiClock /> {formatDate(booking.start_time)} {formatTime(booking.start_time)}</span>
                                        <span className={`badge ${booking.status === 'confirmed' ? 'badge-success' : booking.status === 'cancelled' ? 'badge-error' : 'badge-warning'}`}>
                                            {booking.status === 'confirmed' ? 'مؤكد' : booking.status === 'cancelled' ? 'ملغي' : booking.status === 'completed' ? 'مكتمل' : 'قيد الانتظار'}
                                        </span>
                                        <span className="result-price">{booking.total_price?.toFixed(0)} L.E</span>
                                    </div>
                                </div>
                            )}
                        />

                        {/* Rooms */}
                        <ResultCard
                            type="rooms"
                            icon={FiGrid}
                            title="الغرف"
                            items={results.rooms}
                            renderItem={room => (
                                <div key={room.id} className="result-item">
                                    <div className="result-item-main">
                                        <strong>{room.name}</strong>
                                        <span className="result-item-sub">{room.type === 'meeting' ? 'قاعة اجتماعات' : room.type === 'private' ? 'مكتب خاص' : room.type === 'training' ? 'قاعة تدريب' : 'مساحة مفتوحة'}</span>
                                    </div>
                                    <div className="result-item-details">
                                        <span>السعة: {room.capacity}</span>
                                        <span>{room.price_per_hour} L.E/ساعة</span>
                                        <span className={`badge ${room.is_available ? 'badge-success' : 'badge-error'}`}>
                                            {room.is_available ? 'متاحة' : 'غير متاحة'}
                                        </span>
                                    </div>
                                </div>
                            )}
                        />

                        {/* Invoices */}
                        <ResultCard
                            type="invoices"
                            icon={FiFileText}
                            title="الفواتير"
                            items={results.invoices}
                            renderItem={invoice => (
                                <div key={invoice.id} className="result-item">
                                    <div className="result-item-main">
                                        <strong>#{invoice.invoice_number}</strong>
                                        <span className="result-item-sub">{invoice.customer_name}</span>
                                    </div>
                                    <div className="result-item-details">
                                        <span>{formatDate(invoice.created_at)}</span>
                                        <span className={`badge ${invoice.status === 'paid' ? 'badge-success' : invoice.status === 'cancelled' ? 'badge-error' : 'badge-warning'}`}>
                                            {invoice.status === 'paid' ? 'مدفوعة' : invoice.status === 'cancelled' ? 'ملغاة' : 'معلقة'}
                                        </span>
                                        <span className="result-price">{invoice.total_amount?.toFixed(0)} L.E</span>
                                    </div>
                                </div>
                            )}
                        />

                        {/* Drinks */}
                        <ResultCard
                            type="drinks"
                            icon={FiCoffee}
                            title="المشروبات"
                            items={results.drinks}
                            renderItem={drink => (
                                <div key={drink.id} className="result-item">
                                    <div className="result-item-main">
                                        <strong>{drink.name}</strong>
                                        <span className="result-item-sub">{drink.category === 'hot' ? 'مشروب ساخن' : drink.category === 'cold' ? 'مشروب بارد' : 'وجبة خفيفة'}</span>
                                    </div>
                                    <div className="result-item-details">
                                        <span className="result-price">{drink.price} L.E</span>
                                        <span className={`badge ${drink.is_available ? 'badge-success' : 'badge-error'}`}>
                                            {drink.is_available ? 'متاح' : 'غير متاح'}
                                        </span>
                                    </div>
                                </div>
                            )}
                        />
                    </div>
                ) : (
                    <div className="card">
                        <div className="empty-state">
                            <div className="empty-state-icon">🔍</div>
                            <p>لا توجد نتائج للبحث</p>
                            <small>جرب كلمات بحث مختلفة</small>
                        </div>
                    </div>
                )
            ) : (
                <div className="card">
                    <div className="empty-state">
                        <div className="empty-state-icon">🔍</div>
                        <p>ابدأ البحث</p>
                        <small>اكتب اسم عميل، رقم حجز، أو أي شيء آخر</small>
                    </div>
                </div>
            )}

            <style>{`
        .search-container { display: flex; flex-direction: column; gap: var(--space-4); }
        .search-input-wrapper { position: relative; }
        .search-icon { position: absolute; right: var(--space-4); top: 50%; transform: translateY(-50%); color: var(--gray-400); width: 20px; height: 20px; }
        .search-input { width: 100%; padding: var(--space-4) var(--space-4) var(--space-4) var(--space-4); padding-right: var(--space-12); font-size: 1.1rem; border: 2px solid var(--gray-200); border-radius: var(--radius-xl); transition: all var(--transition-fast); }
        .search-input:focus { outline: none; border-color: var(--primary-500); box-shadow: 0 0 0 4px rgba(var(--primary-500-rgb), 0.1); }
        .search-filters { display: flex; gap: var(--space-3); }
        .search-filters .form-select, .search-filters .form-input { width: auto; }
        
        .search-results { display: flex; flex-direction: column; gap: var(--space-6); }
        .result-section { background: white; border-radius: var(--radius-xl); box-shadow: var(--shadow-sm); overflow: hidden; }
        .result-header { display: flex; align-items: center; gap: var(--space-3); padding: var(--space-4) var(--space-5); background: var(--gray-50); border-bottom: 1px solid var(--gray-200); }
        .result-header svg { width: 20px; height: 20px; color: var(--primary-500); }
        .result-header h3 { font-size: 1rem; font-weight: 600; flex: 1; }
        .result-count { background: var(--primary-100); color: var(--primary-600); padding: 2px 10px; border-radius: var(--radius-full); font-size: 0.85rem; font-weight: 600; }
        
        .result-items { display: flex; flex-direction: column; }
        .result-item { display: flex; justify-content: space-between; align-items: center; padding: var(--space-4) var(--space-5); border-bottom: 1px solid var(--gray-100); transition: background var(--transition-fast); cursor: pointer; text-decoration: none; color: inherit; }
        .result-item:hover { background: var(--gray-50); }
        .result-item:last-child { border-bottom: none; }
        .result-item-main { display: flex; flex-direction: column; gap: 2px; }
        .result-item-main strong { font-size: 0.95rem; }
        .result-item-sub { font-size: 0.85rem; color: var(--gray-500); }
        .result-item-details { display: flex; align-items: center; gap: var(--space-3); font-size: 0.85rem; color: var(--gray-600); }
        .result-item-details svg { width: 14px; height: 14px; }
        .result-price { font-weight: 700; color: var(--primary-600); }
      `}</style>
        </div>
    )
}

export default Search
