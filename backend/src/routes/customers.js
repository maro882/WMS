import express from 'express';
import db from '../config/database.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// All routes require admin
router.use(requireAdmin);

// Get all customers
router.get('/', (req, res) => {
    try {
        const { search } = req.query;
        let query = `
            SELECT u.id, u.name, u.email, u.phone, u.notes, u.created_at
            FROM users u
            WHERE u.role = 'customer'
        `;
        const params = [];

        if (search) {
            query += ' AND (u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)';
            const searchTerm = `%${search}%`;
            params.push(searchTerm, searchTerm, searchTerm);
        }

        query += ' ORDER BY u.created_at DESC';
        const customers = db.all(query, params);

        // Add stats to each customer
        const customersWithStats = customers.map(c => {
            const stats = db.get(`
                SELECT 
                    COUNT(*) as total_bookings,
                    COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_price ELSE 0 END), 0) as total_spent
                FROM bookings WHERE user_id = ?
            `, [c.id]);
            return { ...c, ...stats };
        });

        res.json(customersWithStats);
    } catch (error) {
        console.error('Get customers error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Get customer with full history
router.get('/:id', (req, res) => {
    try {
        const customer = db.get(`
            SELECT id, name, email, phone, notes, role, created_at 
            FROM users WHERE id = ? AND role = 'customer'
        `, [req.params.id]);

        if (!customer) {
            return res.status(404).json({ error: 'العميل غير موجود', error_en: 'Customer not found' });
        }

        // Get bookings
        const bookings = db.all(`
            SELECT b.*, r.name as room_name, r.type as room_type
            FROM bookings b
            JOIN rooms r ON b.room_id = r.id
            WHERE b.user_id = ?
            ORDER BY b.created_at DESC
        `, [req.params.id]);

        // Get invoices
        const invoices = db.all(`
            SELECT i.*, b.booking_number
            FROM invoices i
            JOIN bookings b ON i.booking_id = b.id
            WHERE i.user_id = ?
            ORDER BY i.created_at DESC
        `, [req.params.id]);

        // Get drinks history
        const drinksHistory = db.all(`
            SELECT d.name as drink_name, bd.quantity, bd.total_price, b.booking_number, b.start_time
            FROM booking_drinks bd
            JOIN drinks d ON bd.drink_id = d.id
            JOIN bookings b ON bd.booking_id = b.id
            WHERE b.user_id = ?
            ORDER BY b.created_at DESC
        `, [req.params.id]);

        // Calculate stats
        const stats = db.get(`
            SELECT 
                COUNT(*) as total_bookings,
                COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_price ELSE 0 END), 0) as total_spent,
                COALESCE(SUM(CASE WHEN status != 'cancelled' THEN drinks_total ELSE 0 END), 0) as total_drinks_spent,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_bookings,
                SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled_bookings
            FROM bookings WHERE user_id = ?
        `, [req.params.id]);

        res.json({
            ...customer,
            stats,
            bookings,
            invoices,
            drinksHistory
        });
    } catch (error) {
        console.error('Get customer profile error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Create new customer (by admin)
router.post('/', (req, res) => {
    try {
        const { name, email, phone, notes } = req.body;

        if (!name) {
            return res.status(400).json({
                error: 'اسم العميل مطلوب',
                error_en: 'Customer name is required'
            });
        }

        // Check if email exists (if provided)
        if (email) {
            const existingUser = db.get('SELECT id FROM users WHERE email = ?', [email]);
            if (existingUser) {
                return res.status(400).json({
                    error: 'البريد الإلكتروني مستخدم مسبقاً',
                    error_en: 'Email already in use'
                });
            }
        }

        // Insert customer (no password needed)
        const result = db.run(`
            INSERT INTO users (name, email, phone, notes, role, password_hash)
            VALUES (?, ?, ?, ?, 'customer', '')
        `, [name, email || null, phone || null, notes || null]);

        const customer = db.get('SELECT id, name, email, phone, notes, created_at FROM users WHERE id = ?', [result.lastInsertRowid]);

        res.status(201).json({
            message: 'تم إضافة العميل بنجاح',
            message_en: 'Customer added successfully',
            customer
        });
    } catch (error) {
        console.error('Create customer error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Update customer
router.put('/:id', (req, res) => {
    try {
        const { name, email, phone, notes } = req.body;

        const existing = db.get('SELECT id FROM users WHERE id = ? AND role = ?', [req.params.id, 'customer']);
        if (!existing) {
            return res.status(404).json({ error: 'العميل غير موجود', error_en: 'Customer not found' });
        }

        // Check email uniqueness if changed
        if (email) {
            const emailExists = db.get('SELECT id FROM users WHERE email = ? AND id != ?', [email, req.params.id]);
            if (emailExists) {
                return res.status(400).json({ error: 'البريد الإلكتروني مستخدم', error_en: 'Email already in use' });
            }
        }

        db.run(`
            UPDATE users SET 
                name = COALESCE(?, name),
                email = COALESCE(?, email),
                phone = COALESCE(?, phone),
                notes = COALESCE(?, notes),
                updated_at = datetime('now')
            WHERE id = ?
        `, [name, email, phone, notes, req.params.id]);

        const customer = db.get('SELECT id, name, email, phone, notes FROM users WHERE id = ?', [req.params.id]);
        res.json({
            message: 'تم تحديث البيانات بنجاح',
            message_en: 'Customer updated successfully',
            customer
        });
    } catch (error) {
        console.error('Update customer error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Delete customer
router.delete('/:id', (req, res) => {
    try {
        const existing = db.get('SELECT id FROM users WHERE id = ? AND role = ?', [req.params.id, 'customer']);
        if (!existing) {
            return res.status(404).json({ error: 'العميل غير موجود', error_en: 'Customer not found' });
        }

        // Check for active bookings
        const activeBookings = db.get(`
            SELECT COUNT(*) as count FROM bookings 
            WHERE user_id = ? AND status IN ('confirmed', 'pending') AND end_time > datetime('now')
        `, [req.params.id]);

        if (activeBookings && activeBookings.count > 0) {
            return res.status(400).json({
                error: 'لا يمكن حذف العميل، يوجد حجوزات نشطة',
                error_en: 'Cannot delete customer with active bookings'
            });
        }

        db.run('DELETE FROM users WHERE id = ?', [req.params.id]);
        res.json({ message: 'تم حذف العميل بنجاح', message_en: 'Customer deleted successfully' });
    } catch (error) {
        console.error('Delete customer error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

export default router;
