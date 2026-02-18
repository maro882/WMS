import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';

import dbModule from './config/database.js';
import { authenticateToken } from './middleware/auth.js';
import { logAdminAction } from './middleware/adminLogger.js';

import authRoutes from './routes/auth.js';
import roomsRoutes from './routes/rooms.js';
import bookingsRoutes from './routes/bookings.js';
import drinksRoutes from './routes/drinks.js';
import customersRoutes from './routes/customers.js';
import invoicesRoutes from './routes/invoices.js';
import adminRoutes from './routes/admin.js';
import searchRoutes from './routes/search.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize database and start server
async function startServer() {
    try {
        // Initialize database
        await dbModule.initializeDatabase();

        // Seed with demo data if empty
        if (dbModule.needsSeeding()) {
            console.log('📦 Seeding database with demo data...');

            const adminHash = bcrypt.hashSync('admin123', 10);
            const customerHash = bcrypt.hashSync('customer123', 10);

            // Insert admin
            dbModule.run(`
                INSERT INTO users (name, email, phone, password_hash, role) VALUES 
                (?, ?, ?, ?, 'admin')
            `, ['مدير النظام', 'admin@workspace.com', '0501234567', adminHash]);

            // Insert customers
            dbModule.run(`INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, 'customer')`,
                ['أحمد محمد', 'ahmed@email.com', '0551234567', customerHash]);
            dbModule.run(`INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, 'customer')`,
                ['سارة علي', 'sara@email.com', '0561234567', customerHash]);
            dbModule.run(`INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, 'customer')`,
                ['محمد خالد', 'mohammed@email.com', '0571234567', customerHash]);

            // Insert rooms
            const rooms = [
                ['قاعة الاجتماعات الرئيسية', 'Main Meeting Room', 'meeting', 12, 'قاعة اجتماعات مجهزة بالكامل', 150, 500, 900],
                ['المكتب الخاص أ', 'Private Office A', 'private', 1, 'مكتب خاص هادئ', 75, 250, 450],
                ['المكتب الخاص ب', 'Private Office B', 'private', 2, 'مكتب خاص يتسع لشخصين', 100, 350, 600],
                ['المساحة المفتوحة', 'Open Space', 'open', 20, 'مساحة عمل مشتركة مفتوحة', 50, 175, 300],
                ['قاعة التدريب', 'Training Room', 'training', 30, 'قاعة تدريب كبيرة مجهزة', 200, 700, 1200],
                ['غرفة الإبداع', 'Creative Room', 'meeting', 8, 'غرفة للعصف الذهني', 120, 400, 700]
            ];

            for (const room of rooms) {
                dbModule.run(`INSERT INTO rooms (name, name_en, type, capacity, description, price_per_hour, price_half_day, price_full_day, is_available) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`, room);
            }

            // Insert drinks
            const drinks = [
                ['قهوة عربية', 'Arabic Coffee', 10, 'hot'],
                ['قهوة أمريكية', 'Americano', 15, 'hot'],
                ['كابتشينو', 'Cappuccino', 18, 'hot'],
                ['لاتيه', 'Latte', 18, 'hot'],
                ['شاي أخضر', 'Green Tea', 8, 'hot'],
                ['شاي أحمر', 'Black Tea', 8, 'hot'],
                ['عصير برتقال', 'Orange Juice', 12, 'cold'],
                ['عصير تفاح', 'Apple Juice', 12, 'cold'],
                ['مياه معدنية', 'Mineral Water', 5, 'cold'],
                ['كرواسون', 'Croissant', 15, 'snack'],
                ['كيكة الشوكولاتة', 'Chocolate Cake', 20, 'snack']
            ];

            for (const drink of drinks) {
                dbModule.run(`INSERT INTO drinks (name, name_en, price, category, is_available) VALUES (?, ?, ?, ?, 1)`, drink);
            }

            // Insert settings
            const settings = [
                ['workspace_name', 'مساحة العمل المشتركة'],
                ['workspace_name_en', 'Co-Working Space'],
                ['working_hours_start', '08:00'],
                ['working_hours_end', '22:00'],
                ['tax_rate', '0'],
                ['currency', 'EGP'],
                ['currency_symbol', 'L.E']
            ];

            for (const setting of settings) {
                dbModule.run(`INSERT INTO settings (key, value) VALUES (?, ?)`, setting);
            }

            console.log('✅ Database seeded with demo data');
            console.log('📧 Admin: admin@workspace.com / admin123');
            console.log('📧 Customer: ahmed@email.com / customer123');
        }

        // Public routes
        app.use('/api/auth', authRoutes);

        // Public read-only routes for rooms and drinks listing
        app.get('/api/public/rooms', (req, res) => {
            const rooms = dbModule.all('SELECT * FROM rooms WHERE is_available = 1 ORDER BY created_at DESC');
            res.json(rooms);
        });

        app.get('/api/public/drinks', (req, res) => {
            const drinks = dbModule.all('SELECT * FROM drinks WHERE is_available = 1 ORDER BY category, name');
            res.json(drinks);
        });

        // Protected routes (require authentication)
        app.use('/api/rooms', authenticateToken, roomsRoutes);
        app.use('/api/bookings', authenticateToken, bookingsRoutes);
        app.use('/api/drinks', authenticateToken, drinksRoutes);
        app.use('/api/customers', authenticateToken, customersRoutes);
        app.use('/api/invoices', authenticateToken, invoicesRoutes);
        app.use('/api/admin', authenticateToken, logAdminAction, adminRoutes);
        app.use('/api/search', authenticateToken, searchRoutes);

        // Health check
        app.get('/api/health', (req, res) => {
            res.json({
                status: 'ok',
                message: 'نظام إدارة مساحات العمل يعمل بنجاح',
                message_en: 'Workspace Management System is running',
                timestamp: new Date().toISOString()
            });
        });

        // Error handling middleware
        app.use((err, req, res, next) => {
            console.error('Error:', err);
            res.status(500).json({
                error: 'خطأ في الخادم',
                error_en: 'Internal server error'
            });
        });

        // Start server
        app.listen(PORT, () => {
            console.log(`
╔════════════════════════════════════════════════════════════╗
║     نظام إدارة مساحات العمل المشتركة                      ║
║     Workspace Management System                            ║
╠════════════════════════════════════════════════════════════╣
║  🚀 Server running on: http://localhost:${PORT}              ║
║  📚 API Health Check:  http://localhost:${PORT}/api/health   ║
╚════════════════════════════════════════════════════════════╝
            `);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}

startServer();

export default app;
