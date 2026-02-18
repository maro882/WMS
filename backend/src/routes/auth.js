import express from 'express';
import bcrypt from 'bcryptjs';
import db from '../config/database.js';
import { generateToken } from '../middleware/auth.js';

const router = express.Router();

// Admin Login (only route needed)
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const normalizedEmail = email ? email.toLowerCase() : '';

        console.log(`Login attempt for: ${normalizedEmail}`);

        if (!email || !password) {
            return res.status(400).json({
                error: 'البريد الإلكتروني وكلمة المرور مطلوبة',
                error_en: 'Email and password are required'
            });
        }

        // Find admin user
        const user = db.get('SELECT * FROM users WHERE email = ? AND role = ?', [normalizedEmail, 'admin']);
        if (!user) {
            return res.status(401).json({
                error: 'بيانات الدخول غير صحيحة',
                error_en: 'Invalid credentials'
            });
        }

        // Check password
        const validPassword = await bcrypt.compare(password, user.password_hash);
        if (!validPassword) {
            return res.status(401).json({
                error: 'بيانات الدخول غير صحيحة',
                error_en: 'Invalid credentials'
            });
        }

        const token = generateToken(user);

        res.json({
            message: 'تم تسجيل الدخول بنجاح',
            message_en: 'Login successful',
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            },
            token
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Get current user profile
router.get('/me', (req, res) => {
    const user = db.get(`
        SELECT id, name, email, phone, role, created_at 
        FROM users WHERE id = ?
    `, [req.user.id]);

    if (!user) {
        return res.status(404).json({ error: 'المستخدم غير موجود', error_en: 'User not found' });
    }

    res.json(user);
});

export default router;
