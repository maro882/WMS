import express from 'express';
import db from '../config/database.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// All routes require admin
router.use(requireAdmin);

// Global search
router.get('/', (req, res) => {
    try {
        const { q, type, date } = req.query;
        const results = { customers: [], bookings: [], rooms: [], invoices: [], drinks: [] };
        const searchTerm = q ? `%${q}%` : null;

        // Search customers
        if (!type || type === 'all' || type === 'customers') {
            let customerQuery = `
                SELECT u.*, 
                    (SELECT COUNT(*) FROM bookings WHERE user_id = u.id) as booking_count
                FROM users u 
                WHERE u.role = 'customer'
            `;
            const customerParams = [];

            if (searchTerm) {
                customerQuery += ` AND (u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)`;
                customerParams.push(searchTerm, searchTerm, searchTerm);
            }

            customerQuery += ' ORDER BY u.created_at DESC LIMIT 20';
            results.customers = db.all(customerQuery, customerParams);
        }

        // Search bookings
        if (!type || type === 'all' || type === 'bookings') {
            let bookingQuery = `
                SELECT b.*, r.name as room_name, u.name as customer_name
                FROM bookings b
                JOIN rooms r ON b.room_id = r.id
                JOIN users u ON b.user_id = u.id
                WHERE 1=1
            `;
            const bookingParams = [];

            if (searchTerm) {
                bookingQuery += ` AND (b.booking_number LIKE ? OR u.name LIKE ? OR r.name LIKE ?)`;
                bookingParams.push(searchTerm, searchTerm, searchTerm);
            }

            if (date) {
                bookingQuery += ` AND date(b.start_time) = date(?)`;
                bookingParams.push(date);
            }

            bookingQuery += ' ORDER BY b.start_time DESC LIMIT 20';
            results.bookings = db.all(bookingQuery, bookingParams);
        }

        // Search rooms
        if (!type || type === 'all' || type === 'rooms') {
            let roomQuery = 'SELECT * FROM rooms WHERE 1=1';
            const roomParams = [];

            if (searchTerm) {
                roomQuery += ` AND (name LIKE ? OR name_en LIKE ? OR type LIKE ?)`;
                roomParams.push(searchTerm, searchTerm, searchTerm);
            }

            roomQuery += ' ORDER BY name LIMIT 20';
            results.rooms = db.all(roomQuery, roomParams);
        }

        // Search invoices
        if (!type || type === 'all' || type === 'invoices') {
            let invoiceQuery = `
                SELECT i.*, u.name as customer_name
                FROM invoices i
                JOIN users u ON i.user_id = u.id
                WHERE 1=1
            `;
            const invoiceParams = [];

            if (searchTerm) {
                invoiceQuery += ` AND (i.invoice_number LIKE ? OR u.name LIKE ?)`;
                invoiceParams.push(searchTerm, searchTerm);
            }

            if (date) {
                invoiceQuery += ` AND date(i.created_at) = date(?)`;
                invoiceParams.push(date);
            }

            invoiceQuery += ' ORDER BY i.created_at DESC LIMIT 20';
            results.invoices = db.all(invoiceQuery, invoiceParams);
        }

        // Search drinks
        if (!type || type === 'all' || type === 'drinks') {
            let drinkQuery = 'SELECT * FROM drinks WHERE 1=1';
            const drinkParams = [];

            if (searchTerm) {
                drinkQuery += ` AND (name LIKE ? OR name_en LIKE ? OR category LIKE ?)`;
                drinkParams.push(searchTerm, searchTerm, searchTerm);
            }

            drinkQuery += ' ORDER BY name LIMIT 20';
            results.drinks = db.all(drinkQuery, drinkParams);
        }

        res.json(results);
    } catch (error) {
        console.error('Search error:', error);
        res.status(500).json({ error: 'خطأ في البحث', error_en: 'Search error' });
    }
});

export default router;
