import express from 'express';
import db from '../config/database.js';
import { requireAdmin } from '../middleware/auth.js';
import { createBooking, cancelBooking, getBookingDetails, checkTimeConflict } from '../services/bookingService.js';
import { calculateBookingPrice, calculateDrinksTotal, calculateTax } from '../services/pricingService.js';

const router = express.Router();

// All routes require admin
router.use(requireAdmin);

// Get all bookings
router.get('/', (req, res) => {
    try {
        const { status, date, room_id, customer_id } = req.query;
        let query = `
            SELECT b.*, r.name as room_name, r.type as room_type, u.name as customer_name, u.phone as customer_phone
            FROM bookings b
            JOIN rooms r ON b.room_id = r.id
            JOIN users u ON b.user_id = u.id
            WHERE 1=1
        `;
        const params = [];

        if (status) {
            query += ' AND b.status = ?';
            params.push(status);
        }
        if (date) {
            query += ' AND date(b.start_time) = date(?)';
            params.push(date);
        }
        if (room_id) {
            query += ' AND b.room_id = ?';
            params.push(room_id);
        }
        if (customer_id) {
            query += ' AND b.user_id = ?';
            params.push(customer_id);
        }

        query += ' ORDER BY b.created_at DESC';
        const bookings = db.all(query, params);

        res.json(bookings);
    } catch (error) {
        console.error('Get bookings error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Get single booking
router.get('/:id', (req, res) => {
    try {
        const booking = getBookingDetails(req.params.id);

        if (!booking) {
            return res.status(404).json({ error: 'الحجز غير موجود', error_en: 'Booking not found' });
        }

        res.json(booking);
    } catch (error) {
        console.error('Get booking error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Calculate price preview
router.post('/calculate-price', (req, res) => {
    try {
        const { room_id, start_time, end_time, drinks } = req.body;

        if (!room_id || !start_time || !end_time) {
            return res.status(400).json({
                error: 'يرجى تحديد الغرفة ووقت الحجز',
                error_en: 'Please specify room and booking times'
            });
        }

        const pricing = calculateBookingPrice(room_id, start_time, end_time);
        const { items: drinkItems, total: drinksTotal } = calculateDrinksTotal(drinks || []);
        const subtotal = pricing.roomPrice + drinksTotal;
        const taxAmount = calculateTax(subtotal);
        const totalAmount = subtotal + taxAmount;

        // Get actual tax rate from settings
        const taxRateSetting = parseFloat(db.get('SELECT value FROM settings WHERE key = ?', ['tax_rate'])?.value || '0');

        res.json({
            room: { id: pricing.room.id, name: pricing.room.name, pricePerHour: pricing.room.price_per_hour },
            durationHours: pricing.durationHours,
            durationMinutes: pricing.durationMinutes,
            pricingType: pricing.pricingType,
            roomPrice: pricing.roomPrice,
            drinks: drinkItems,
            drinksTotal,
            subtotal,
            taxRate: taxRateSetting,
            taxAmount,
            totalAmount
        });
    } catch (error) {
        console.error('Calculate price error:', error);
        res.status(400).json({ error: error.message });
    }
});

// Check availability
router.post('/check-availability', (req, res) => {
    try {
        const { room_id, start_time, end_time } = req.body;

        if (!room_id || !start_time || !end_time) {
            return res.status(400).json({
                error: 'يرجى تحديد الغرفة ووقت الحجز',
                error_en: 'Please specify room and booking times'
            });
        }

        const conflicts = checkTimeConflict(room_id, start_time, end_time);

        res.json({
            available: conflicts.length === 0,
            conflicts: conflicts.map(c => ({
                bookingNumber: c.booking_number,
                startTime: c.start_time,
                endTime: c.end_time
            }))
        });
    } catch (error) {
        console.error('Check availability error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Create booking (by admin for customer)
router.post('/', (req, res) => {
    try {
        const { customer_id, room_id, start_time, end_time, drinks, notes, status } = req.body;

        if (!customer_id || !room_id || !start_time || !end_time) {
            return res.status(400).json({
                error: 'يرجى تحديد العميل والغرفة ووقت الحجز',
                error_en: 'Please specify customer, room and booking times'
            });
        }

        // Verify customer exists
        const customer = db.get('SELECT id FROM users WHERE id = ? AND role = ?', [customer_id, 'customer']);
        if (!customer) {
            return res.status(400).json({ error: 'العميل غير موجود', error_en: 'Customer not found' });
        }

        const result = createBooking(customer_id, room_id, start_time, end_time, drinks || [], notes || '', status || 'confirmed');

        res.status(201).json({
            message: 'تم إنشاء الحجز بنجاح',
            message_en: 'Booking created successfully',
            booking: result
        });
    } catch (error) {
        console.error('Create booking error:', error);
        res.status(400).json({ error: error.message });
    }
});

// Cancel booking
router.post('/:id/cancel', (req, res) => {
    try {
        const result = cancelBooking(parseInt(req.params.id), req.user.id, true);
        res.json(result);
    } catch (error) {
        console.error('Cancel booking error:', error);
        res.status(400).json({ error: error.message });
    }
});

// Update booking status
router.patch('/:id/status', (req, res) => {
    try {
        const { status } = req.body;
        const validStatuses = ['pending', 'confirmed', 'cancelled', 'completed'];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({ error: 'حالة غير صحيحة', error_en: 'Invalid status' });
        }

        const existing = db.get('SELECT id FROM bookings WHERE id = ?', [req.params.id]);
        if (!existing) {
            return res.status(404).json({ error: 'الحجز غير موجود', error_en: 'Booking not found' });
        }

        db.run('UPDATE bookings SET status = ? WHERE id = ?', [status, req.params.id]);

        if (status === 'cancelled') {
            db.run('UPDATE invoices SET status = ? WHERE booking_id = ?', ['cancelled', req.params.id]);
        }

        res.json({ message: 'تم تحديث الحالة بنجاح', message_en: 'Status updated successfully' });
    } catch (error) {
        console.error('Update status error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Delete booking
router.delete('/:id', (req, res) => {
    try {
        const existing = db.get('SELECT id FROM bookings WHERE id = ?', [req.params.id]);
        if (!existing) {
            return res.status(404).json({ error: 'الحجز غير موجود', error_en: 'Booking not found' });
        }

        // Delete related records
        db.run('DELETE FROM booking_drinks WHERE booking_id = ?', [req.params.id]);
        db.run('DELETE FROM invoices WHERE booking_id = ?', [req.params.id]);
        db.run('DELETE FROM bookings WHERE id = ?', [req.params.id]);

        res.json({ message: 'تم حذف الحجز بنجاح', message_en: 'Booking deleted successfully' });
    } catch (error) {
        console.error('Delete booking error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

// Add drinks to existing booking
router.post('/:id/drinks', (req, res) => {
    try {
        const { drinks } = req.body;
        const bookingId = req.params.id;

        if (!drinks || drinks.length === 0) {
            return res.status(400).json({ error: 'يرجى تحديد المشروبات', error_en: 'Please specify drinks' });
        }

        // Get booking
        const booking = db.get('SELECT * FROM bookings WHERE id = ?', [bookingId]);
        if (!booking) {
            return res.status(404).json({ error: 'الحجز غير موجود', error_en: 'Booking not found' });
        }

        // Check if booking is active (not cancelled or completed)
        if (booking.status === 'cancelled' || booking.status === 'completed') {
            return res.status(400).json({ error: 'لا يمكن إضافة مشروبات لحجز ملغي أو مكتمل', error_en: 'Cannot add drinks to cancelled or completed booking' });
        }

        let addedDrinksTotal = 0;
        const addedDrinks = [];

        // Add each drink
        for (const item of drinks) {
            const drink = db.get('SELECT * FROM drinks WHERE id = ?', [item.drinkId]);
            if (drink) {
                const drinkTotal = drink.price * item.quantity;
                addedDrinksTotal += drinkTotal;

                // Check if drink already exists in booking
                const existingDrink = db.get(
                    'SELECT * FROM booking_drinks WHERE booking_id = ? AND drink_id = ?',
                    [bookingId, item.drinkId]
                );

                if (existingDrink) {
                    // Update quantity
                    db.run(
                        'UPDATE booking_drinks SET quantity = quantity + ?, total_price = total_price + ? WHERE booking_id = ? AND drink_id = ?',
                        [item.quantity, drinkTotal, bookingId, item.drinkId]
                    );
                } else {
                    // Insert new drink
                    db.run(
                        'INSERT INTO booking_drinks (booking_id, drink_id, drink_name, quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?, ?)',
                        [bookingId, drink.id, drink.name, item.quantity, drink.price, drinkTotal]
                    );
                }

                addedDrinks.push({ name: drink.name, quantity: item.quantity, total: drinkTotal });
            }
        }

        // Update booking totals
        const newDrinksTotal = (booking.drinks_total || 0) + addedDrinksTotal;
        const subtotal = (booking.room_price || 0) + newDrinksTotal;
        const taxAmount = calculateTax(subtotal);
        const newTotal = subtotal + taxAmount;

        db.run(
            'UPDATE bookings SET drinks_total = ?, total_price = ? WHERE id = ?',
            [newDrinksTotal, newTotal, bookingId]
        );

        // Update invoice
        db.run(
            'UPDATE invoices SET subtotal = ?, tax_amount = ?, total_amount = ? WHERE booking_id = ?',
            [subtotal, taxAmount, newTotal, bookingId]
        );

        res.json({
            message: 'تم إضافة المشروبات بنجاح',
            message_en: 'Drinks added successfully',
            added: addedDrinks,
            newTotal
        });
    } catch (error) {
        console.error('Add drinks to booking error:', error);
        res.status(500).json({ error: 'خطأ في الخادم', error_en: 'Server error' });
    }
});

export default router;
