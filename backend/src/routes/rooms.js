import express from 'express';
import db from '../config/database.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Get all rooms (public)
router.get('/', (req, res) => {
    try {
        const { available } = req.query;
        let query = 'SELECT * FROM rooms';
        const params = [];

        if (available === 'true') {
            query += ' WHERE is_available = 1';
        }

        query += ' ORDER BY created_at DESC';
        const rooms = db.all(query, params);
        res.json(rooms);
    } catch (error) {
        console.error('Get rooms error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Get single room
router.get('/:id', (req, res) => {
    try {
        const room = db.get('SELECT * FROM rooms WHERE id = ?', [req.params.id]);
        if (!room) {
            return res.status(404).json({ error: 'الغرفة غير موجودة', error_en: 'Room not found' });
        }
        res.json(room);
    } catch (error) {
        console.error('Get room error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Create room (admin only)
router.post('/', requireAdmin, (req, res) => {
    try {
        const { name, name_en, type, capacity, description, price_per_hour, price_half_day, price_full_day, image_url } = req.body;

        if (!name || !type || !price_per_hour || !price_half_day || !price_full_day) {
            return res.status(400).json({
                error: 'يرجى تعبئة جميع الحقول المطلوبة',
                error_en: 'Please fill all required fields'
            });
        }

        const validTypes = ['meeting', 'private', 'open', 'training'];
        if (!validTypes.includes(type)) {
            return res.status(400).json({
                error: 'نوع الغرفة غير صحيح',
                error_en: 'Invalid room type'
            });
        }

        const result = db.run(`
            INSERT INTO rooms (name, name_en, type, capacity, description, price_per_hour, price_half_day, price_full_day, image_url)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [name, name_en || null, type, parseInt(capacity) || 1, description || null, parseFloat(price_per_hour), parseFloat(price_half_day), parseFloat(price_full_day), image_url || null]);

        const room = db.get('SELECT * FROM rooms WHERE id = ?', [result.lastInsertRowid]);
        res.status(201).json({
            message: 'تم إضافة الغرفة بنجاح',
            message_en: 'Room created successfully',
            room
        });
    } catch (error) {
        console.error('Create room error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Update room (admin only)
router.put('/:id', requireAdmin, (req, res) => {
    try {
        const { name, name_en, type, capacity, description, price_per_hour, price_half_day, price_full_day, is_available, image_url } = req.body;

        const existing = db.get('SELECT * FROM rooms WHERE id = ?', [req.params.id]);
        if (!existing) {
            return res.status(404).json({ error: 'الغرفة غير موجودة', error_en: 'Room not found' });
        }

        // Use existing values for undefined fields
        const updatedName = name !== undefined ? name : existing.name;
        const updatedNameEn = name_en !== undefined ? name_en : existing.name_en;
        const updatedType = type !== undefined ? type : existing.type;
        const updatedCapacity = capacity !== undefined ? parseInt(capacity) : existing.capacity;
        const updatedDescription = description !== undefined ? description : existing.description;
        const updatedPricePerHour = price_per_hour !== undefined ? parseFloat(price_per_hour) : existing.price_per_hour;
        const updatedPriceHalfDay = price_half_day !== undefined ? parseFloat(price_half_day) : existing.price_half_day;
        const updatedPriceFullDay = price_full_day !== undefined ? parseFloat(price_full_day) : existing.price_full_day;
        const updatedAvailable = is_available !== undefined ? (is_available ? 1 : 0) : existing.is_available;
        const updatedImageUrl = image_url !== undefined ? image_url : existing.image_url;

        db.run(`
            UPDATE rooms SET 
                name = ?,
                name_en = ?,
                type = ?,
                capacity = ?,
                description = ?,
                price_per_hour = ?,
                price_half_day = ?,
                price_full_day = ?,
                is_available = ?,
                image_url = ?
            WHERE id = ?
        `, [updatedName, updatedNameEn, updatedType, updatedCapacity, updatedDescription, updatedPricePerHour, updatedPriceHalfDay, updatedPriceFullDay, updatedAvailable, updatedImageUrl, req.params.id]);

        const room = db.get('SELECT * FROM rooms WHERE id = ?', [req.params.id]);
        res.json({
            message: 'تم تحديث الغرفة بنجاح',
            message_en: 'Room updated successfully',
            room
        });
    } catch (error) {
        console.error('Update room error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Delete room (admin only)
router.delete('/:id', requireAdmin, (req, res) => {
    try {
        const existing = db.get('SELECT id FROM rooms WHERE id = ?', [req.params.id]);
        if (!existing) {
            return res.status(404).json({ error: 'الغرفة غير موجودة', error_en: 'Room not found' });
        }

        // Check for active bookings
        const activeBookings = db.get(`
            SELECT COUNT(*) as count FROM bookings 
            WHERE room_id = ? AND status != 'cancelled' AND end_time > datetime('now')
        `, [req.params.id]);

        if (activeBookings && activeBookings.count > 0) {
            return res.status(400).json({
                error: 'لا يمكن حذف الغرفة، يوجد حجوزات نشطة',
                error_en: 'Cannot delete room with active bookings'
            });
        }

        db.run('DELETE FROM rooms WHERE id = ?', [req.params.id]);
        res.json({ message: 'تم حذف الغرفة بنجاح', message_en: 'Room deleted successfully' });
    } catch (error) {
        console.error('Delete room error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Get room availability for a specific date
router.get('/:id/availability', (req, res) => {
    try {
        const { date } = req.query;
        if (!date) {
            return res.status(400).json({ error: 'التاريخ مطلوب', error_en: 'Date is required' });
        }

        const bookings = db.all(`
            SELECT id, start_time, end_time, status 
            FROM bookings 
            WHERE room_id = ? 
            AND date(start_time) = date(?)
            AND status != 'cancelled'
            ORDER BY start_time
        `, [req.params.id, date]);

        res.json({ date, bookings });
    } catch (error) {
        console.error('Get availability error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

export default router;
