import express from 'express';
import db from '../config/database.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Get all drinks (public)
router.get('/', (req, res) => {
    try {
        const { available, category } = req.query;
        let query = 'SELECT * FROM drinks WHERE 1=1';
        const params = [];

        if (available === 'true') {
            query += ' AND is_available = 1';
        }
        if (category) {
            query += ' AND category = ?';
            params.push(category);
        }

        query += ' ORDER BY category, name';
        const drinks = db.all(query, params);
        res.json(drinks);
    } catch (error) {
        console.error('Get drinks error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Get single drink
router.get('/:id', (req, res) => {
    try {
        const drink = db.get('SELECT * FROM drinks WHERE id = ?', [req.params.id]);
        if (!drink) {
            return res.status(404).json({ error: 'المشروب غير موجود', error_en: 'Drink not found' });
        }
        res.json(drink);
    } catch (error) {
        console.error('Get drink error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Create drink (admin only)
router.post('/', requireAdmin, (req, res) => {
    try {
        const { name, name_en, price, category, image_url } = req.body;

        if (!name || price === undefined || price === null) {
            return res.status(400).json({
                error: 'الاسم والسعر مطلوبان',
                error_en: 'Name and price are required'
            });
        }

        const validCategories = ['hot', 'cold', 'snack'];
        if (category && !validCategories.includes(category)) {
            return res.status(400).json({
                error: 'التصنيف غير صحيح',
                error_en: 'Invalid category'
            });
        }

        const result = db.run(`
            INSERT INTO drinks (name, name_en, price, category, image_url)
            VALUES (?, ?, ?, ?, ?)
        `, [name, name_en || null, parseFloat(price), category || 'hot', image_url || null]);

        const drink = db.get('SELECT * FROM drinks WHERE id = ?', [result.lastInsertRowid]);
        res.status(201).json({
            message: 'تم إضافة المشروب بنجاح',
            message_en: 'Drink created successfully',
            drink
        });
    } catch (error) {
        console.error('Create drink error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Update drink (admin only)
router.put('/:id', requireAdmin, (req, res) => {
    try {
        const { name, name_en, price, category, is_available, image_url } = req.body;

        const existing = db.get('SELECT * FROM drinks WHERE id = ?', [req.params.id]);
        if (!existing) {
            return res.status(404).json({ error: 'المشروب غير موجود', error_en: 'Drink not found' });
        }

        // Use existing values for undefined fields
        const updatedName = name !== undefined ? name : existing.name;
        const updatedNameEn = name_en !== undefined ? name_en : existing.name_en;
        const updatedPrice = price !== undefined ? parseFloat(price) : existing.price;
        const updatedCategory = category !== undefined ? category : existing.category;
        const updatedAvailable = is_available !== undefined ? (is_available ? 1 : 0) : existing.is_available;
        const updatedImageUrl = image_url !== undefined ? image_url : existing.image_url;

        db.run(`
            UPDATE drinks SET 
                name = ?,
                name_en = ?,
                price = ?,
                category = ?,
                is_available = ?,
                image_url = ?
            WHERE id = ?
        `, [updatedName, updatedNameEn, updatedPrice, updatedCategory, updatedAvailable, updatedImageUrl, req.params.id]);

        const drink = db.get('SELECT * FROM drinks WHERE id = ?', [req.params.id]);
        res.json({
            message: 'تم تحديث المشروب بنجاح',
            message_en: 'Drink updated successfully',
            drink
        });
    } catch (error) {
        console.error('Update drink error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Delete drink (admin only)
router.delete('/:id', requireAdmin, (req, res) => {
    try {
        const existing = db.get('SELECT id FROM drinks WHERE id = ?', [req.params.id]);
        if (!existing) {
            return res.status(404).json({ error: 'المشروب غير موجود', error_en: 'Drink not found' });
        }

        db.run('DELETE FROM drinks WHERE id = ?', [req.params.id]);
        res.json({ message: 'تم حذف المشروب بنجاح', message_en: 'Drink deleted successfully' });
    } catch (error) {
        console.error('Delete drink error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

export default router;
