import express from 'express';
import bcrypt from 'bcryptjs';
import db from '../config/database.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// All routes in this file require admin
router.use(requireAdmin);

// Dashboard statistics
router.get('/dashboard', (req, res) => {
    try {
        const today = new Date().toISOString().split('T')[0];

        // Today's stats
        const todayStats = db.get(`
            SELECT 
                COUNT(*) as bookings_count,
                COALESCE(SUM(total_price), 0) as revenue
            FROM bookings 
            WHERE date(start_time) = date(?) AND status != 'cancelled'
        `, [today]) || { bookings_count: 0, revenue: 0 };

        // This week's stats
        const weekStats = db.get(`
            SELECT 
                COUNT(*) as bookings_count,
                COALESCE(SUM(total_price), 0) as revenue
            FROM bookings 
            WHERE start_time >= datetime('now', '-7 days') AND status != 'cancelled'
        `) || { bookings_count: 0, revenue: 0 };

        // This month's stats
        const monthStats = db.get(`
            SELECT 
                COUNT(*) as bookings_count,
                COALESCE(SUM(total_price), 0) as revenue
            FROM bookings 
            WHERE start_time >= datetime('now', 'start of month') AND status != 'cancelled'
        `) || { bookings_count: 0, revenue: 0 };

        // Room usage (most booked rooms)
        const roomUsage = db.all(`
            SELECT r.id, r.name, COUNT(b.id) as booking_count, COALESCE(SUM(b.room_price), 0) as total_revenue
            FROM rooms r
            LEFT JOIN bookings b ON r.id = b.room_id AND b.status != 'cancelled'
            GROUP BY r.id
            ORDER BY booking_count DESC
            LIMIT 5
        `);

        // Top customers
        const topCustomers = db.all(`
            SELECT u.id, u.name, u.email, 
                COUNT(b.id) as booking_count, 
                COALESCE(SUM(b.total_price), 0) as total_spent
            FROM users u
            LEFT JOIN bookings b ON u.id = b.user_id AND b.status != 'cancelled'
            WHERE u.role = 'customer'
            GROUP BY u.id
            ORDER BY total_spent DESC
            LIMIT 5
        `);

        // Recent bookings
        const recentBookings = db.all(`
            SELECT b.*, r.name as room_name, u.name as customer_name
            FROM bookings b
            JOIN rooms r ON b.room_id = r.id
            JOIN users u ON b.user_id = u.id
            ORDER BY b.created_at DESC
            LIMIT 10
        `);

        // Booking status breakdown
        const statusBreakdown = db.all(`
            SELECT status, COUNT(*) as count
            FROM bookings
            GROUP BY status
        `);

        // Total counts
        const customerCount = db.get('SELECT COUNT(*) as count FROM users WHERE role = ?', ['customer']);
        const roomCount = db.get('SELECT COUNT(*) as count FROM rooms');
        const drinkCount = db.get('SELECT COUNT(*) as count FROM drinks');
        const totalRevenue = db.get('SELECT COALESCE(SUM(total_price), 0) as total FROM bookings WHERE status != ?', ['cancelled']);

        res.json({
            today: todayStats,
            week: weekStats,
            month: monthStats,
            roomUsage,
            topCustomers,
            recentBookings,
            statusBreakdown,
            totals: {
                customers: customerCount?.count || 0,
                rooms: roomCount?.count || 0,
                drinks: drinkCount?.count || 0,
                totalRevenue: totalRevenue?.total || 0
            }
        });
    } catch (error) {
        console.error('Dashboard error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Admin action logs
router.get('/logs', (req, res) => {
    try {
        const { limit = 50, offset = 0, admin_id, action } = req.query;

        let query = `
            SELECT al.*, u.name as admin_name
            FROM admin_logs al
            JOIN users u ON al.admin_id = u.id
            WHERE 1=1
        `;
        const params = [];

        if (admin_id) {
            query += ' AND al.admin_id = ?';
            params.push(admin_id);
        }
        if (action) {
            query += ' AND al.action LIKE ?';
            params.push(`%${action}%`);
        }

        query += ' ORDER BY al.created_at DESC LIMIT ? OFFSET ?';
        params.push(parseInt(limit), parseInt(offset));

        const logs = db.all(query, params);
        res.json(logs);
    } catch (error) {
        console.error('Get logs error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Get all settings
router.get('/settings', (req, res) => {
    try {
        const settings = db.all('SELECT * FROM settings');
        const settingsMap = {};
        settings.forEach(s => settingsMap[s.key] = s.value);
        res.json(settingsMap);
    } catch (error) {
        console.error('Get settings error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Update settings
router.put('/settings', (req, res) => {
    try {
        const settings = req.body;

        for (const [key, value] of Object.entries(settings)) {
            // Check if setting exists
            const existing = db.get('SELECT key FROM settings WHERE key = ?', [key]);
            if (existing) {
                db.run('UPDATE settings SET value = ?, updated_at = datetime("now") WHERE key = ?', [value, key]);
            } else {
                db.run('INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime("now"))', [key, value]);
            }
        }

        res.json({ message: 'تم تحديث الإعدادات بنجاح', message_en: 'Settings updated successfully' });
    } catch (error) {
        console.error('Update settings error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Revenue report
router.get('/reports/revenue', (req, res) => {
    try {
        const { start_date, end_date, group_by = 'day' } = req.query;

        let dateFormat;
        switch (group_by) {
            case 'month':
                dateFormat = '%Y-%m';
                break;
            case 'week':
                dateFormat = '%Y-W%W';
                break;
            default:
                dateFormat = '%Y-%m-%d';
        }

        let query = `
            SELECT strftime('${dateFormat}', start_time) as period,
                COUNT(*) as bookings,
                COALESCE(SUM(room_price), 0) as room_revenue,
                COALESCE(SUM(drinks_total), 0) as drinks_revenue,
                COALESCE(SUM(total_price), 0) as total_revenue
            FROM bookings
            WHERE status != 'cancelled'
        `;
        const params = [];

        if (start_date) {
            query += ' AND date(start_time) >= date(?)';
            params.push(start_date);
        }
        if (end_date) {
            query += ' AND date(start_time) <= date(?)';
            params.push(end_date);
        }

        query += ` GROUP BY period ORDER BY period DESC`;

        const report = db.all(query, params);
        res.json(report);
    } catch (error) {
        console.error('Revenue report error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Room utilization report
router.get('/reports/rooms', (req, res) => {
    try {
        const { start_date, end_date } = req.query;

        let query = `
            SELECT r.id, r.name, r.type,
                COUNT(b.id) as total_bookings,
                COALESCE(SUM(b.duration_hours), 0) as total_hours,
                COALESCE(SUM(b.room_price), 0) as revenue,
                ROUND(COALESCE(AVG(b.duration_hours), 0), 2) as avg_duration
            FROM rooms r
            LEFT JOIN bookings b ON r.id = b.room_id AND b.status != 'cancelled'
        `;
        const params = [];

        if (start_date) {
            query += ' AND date(b.start_time) >= date(?)';
            params.push(start_date);
        }
        if (end_date) {
            query += ' AND date(b.start_time) <= date(?)';
            params.push(end_date);
        }

        query += ' GROUP BY r.id ORDER BY total_bookings DESC';

        const report = db.all(query, params);
        res.json(report);
    } catch (error) {
        console.error('Room report error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Create new admin
router.post('/create-admin', (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ error: 'جميع الحقول مطلوبة', error_en: 'All fields are required' });
        }

        if (password.length < 6) {
            return res.status(400).json({ error: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل', error_en: 'Password must be at least 6 characters' });
        }

        // Check if email already exists
        const existing = db.get('SELECT id FROM users WHERE email = ?', [email]);
        if (existing) {
            return res.status(400).json({ error: 'البريد الإلكتروني مستخدم بالفعل', error_en: 'Email already in use' });
        }

        // Hash password
        const password_hash = bcrypt.hashSync(password, 10);

        // Create admin user
        const result = db.run(`
            INSERT INTO users (name, email, password_hash, role)
            VALUES (?, ?, ?, 'admin')
        `, [name, email, password_hash]);

        res.status(201).json({
            message: 'تم إنشاء المدير بنجاح',
            message_en: 'Admin created successfully',
            admin: { id: result.lastInsertRowid, name, email, role: 'admin' }
        });
    } catch (error) {
        console.error('Create admin error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Reset password for any user
router.post('/reset-password', (req, res) => {
    try {
        const { email, new_password } = req.body;

        if (!email || !new_password) {
            return res.status(400).json({ error: 'البريد وكلمة المرور الجديدة مطلوبان', error_en: 'Email and new password are required' });
        }

        if (new_password.length < 6) {
            return res.status(400).json({ error: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل', error_en: 'Password must be at least 6 characters' });
        }

        // Check if user exists
        const user = db.get('SELECT id, name FROM users WHERE email = ?', [email]);
        if (!user) {
            return res.status(404).json({ error: 'المستخدم غير موجود', error_en: 'User not found' });
        }

        // Hash new password
        const password_hash = bcrypt.hashSync(new_password, 10);

        // Update password
        db.run('UPDATE users SET password_hash = ? WHERE email = ?', [password_hash, email]);

        res.json({
            message: 'تم إعادة تعيين كلمة المرور بنجاح',
            message_en: 'Password reset successfully',
            user: { id: user.id, name: user.name }
        });
    } catch (error) {
        console.error('Reset password error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Reset entire system - DANGER!
router.post('/reset-system', (req, res) => {
    try {
        console.log('⚠️ SYSTEM RESET INITIATED');

        // Delete all data from tables
        db.run('DELETE FROM booking_drinks');
        db.run('DELETE FROM invoices');
        db.run('DELETE FROM bookings');
        db.run('DELETE FROM drinks');
        db.run('DELETE FROM rooms');
        db.run('DELETE FROM admin_logs');
        db.run('DELETE FROM users WHERE role != "admin"');

        // Reset settings to defaults
        db.run('DELETE FROM settings');
        const defaultSettings = [
            ['workspace_name', 'مساحة العمل المشتركة'],
            ['workspace_name_en', 'Co-Working Space'],
            ['working_hours_start', '08:00'],
            ['working_hours_end', '22:00'],
            ['tax_rate', '0'],
            ['currency', 'EGP'],
            ['currency_symbol', 'L.E']
        ];
        for (const [key, value] of defaultSettings) {
            db.run('INSERT INTO settings (key, value) VALUES (?, ?)', [key, value]);
        }

        // Ensure at least one admin exists
        const adminExists = db.get('SELECT id FROM users WHERE role = "admin"');
        if (!adminExists) {
            const password_hash = bcrypt.hashSync('admin123', 10);
            db.run(`
                INSERT INTO users (name, email, password_hash, role)
                VALUES (?, ?, ?, 'admin')
            `, ['مدير النظام', 'admin@workspace.com', password_hash]);
        }

        console.log('✅ SYSTEM RESET COMPLETE');

        res.json({
            message: 'تم إعادة تعيين النظام بنجاح',
            message_en: 'System reset successfully'
        });
    } catch (error) {
        console.error('Reset system error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

export default router;
