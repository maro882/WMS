import express from 'express';
import db from '../config/database.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Get all invoices (admin gets all, customer gets their own)
router.get('/', (req, res) => {
    try {
        let invoices;

        if (req.user.role === 'admin') {
            const { status, date, user_id } = req.query;
            let query = `
                SELECT i.*, b.booking_number, b.room_id, r.name as room_name, u.name as customer_name
                FROM invoices i
                JOIN bookings b ON i.booking_id = b.id
                JOIN rooms r ON b.room_id = r.id
                JOIN users u ON i.user_id = u.id
                WHERE 1=1
            `;
            const params = [];

            if (status) {
                query += ' AND i.status = ?';
                params.push(status);
            }
            if (date) {
                query += ' AND date(i.created_at) = date(?)';
                params.push(date);
            }
            if (user_id) {
                query += ' AND i.user_id = ?';
                params.push(user_id);
            }

            query += ' ORDER BY i.created_at DESC';
            invoices = db.all(query, params);
        } else {
            invoices = db.all(`
                SELECT i.*, b.booking_number, b.room_id, r.name as room_name
                FROM invoices i
                JOIN bookings b ON i.booking_id = b.id
                JOIN rooms r ON b.room_id = r.id
                WHERE i.user_id = ?
                ORDER BY i.created_at DESC
            `, [req.user.id]);
        }

        res.json(invoices);
    } catch (error) {
        console.error('Get invoices error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Get single invoice with full details
router.get('/:id', (req, res) => {
    try {
        const invoice = db.get(`
            SELECT i.*, 
                b.booking_number, b.start_time, b.end_time, b.duration_hours, b.pricing_type, b.room_price, b.drinks_total, b.notes as booking_notes,
                r.name as room_name, r.type as room_type,
                u.name as customer_name, u.email as customer_email, u.phone as customer_phone
            FROM invoices i
            JOIN bookings b ON i.booking_id = b.id
            JOIN rooms r ON b.room_id = r.id
            JOIN users u ON i.user_id = u.id
            WHERE i.id = ?
        `, [req.params.id]);

        if (!invoice) {
            return res.status(404).json({ error: 'الفاتورة غير موجودة', error_en: 'Invoice not found' });
        }

        // Only admin or invoice owner can view
        if (req.user.role !== 'admin' && invoice.user_id !== req.user.id) {
            return res.status(403).json({ error: 'غير مصرح', error_en: 'Unauthorized' });
        }

        // Get drinks for this invoice
        const drinks = db.all(`
            SELECT bd.*, d.name as drink_name, d.name_en as drink_name_en
            FROM booking_drinks bd
            JOIN drinks d ON bd.drink_id = d.id
            WHERE bd.booking_id = ?
        `, [invoice.booking_id]);

        // Get settings for invoice display
        const settings = db.all(`SELECT key, value FROM settings WHERE key IN ('workspace_name', 'currency_symbol')`);
        const settingsMap = {};
        settings.forEach(s => settingsMap[s.key] = s.value);

        res.json({
            ...invoice,
            drinks,
            settings: settingsMap
        });
    } catch (error) {
        console.error('Get invoice error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Update invoice status (admin only)
router.patch('/:id/status', requireAdmin, (req, res) => {
    try {
        const { status, payment_method } = req.body;
        const validStatuses = ['pending', 'paid', 'cancelled'];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({ error: 'حالة غير صحيحة', error_en: 'Invalid status' });
        }

        const existing = db.get('SELECT id FROM invoices WHERE id = ?', [req.params.id]);
        if (!existing) {
            return res.status(404).json({ error: 'الفاتورة غير موجودة', error_en: 'Invoice not found' });
        }

        db.run(`
            UPDATE invoices SET status = ?, payment_method = COALESCE(?, payment_method)
            WHERE id = ?
        `, [status, payment_method, req.params.id]);

        res.json({ message: 'تم تحديث الحالة بنجاح', message_en: 'Status updated successfully' });
    } catch (error) {
        console.error('Update invoice status error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

export default router;
