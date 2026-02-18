import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'wms-super-secret-key-change-in-production';

// Verify JWT token middleware
export function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'رمز الدخول مطلوب', error_en: 'Access token required' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'رمز الدخول غير صالح', error_en: 'Invalid access token' });
        }
        req.user = user;
        next();
    });
}

// Check if user is admin
export function requireAdmin(req, res, next) {
    if (!req.user) {
        return res.status(401).json({ error: 'يرجى تسجيل الدخول', error_en: 'Please login' });
    }
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'صلاحيات المدير مطلوبة', error_en: 'Admin access required' });
    }
    next();
}

// Generate JWT token
export function generateToken(user) {
    return jwt.sign(
        { id: user.id, email: user.email, role: user.role, name: user.name },
        JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
}
