import db from '../config/database.js';
import { calculateBookingPrice, calculateDrinksTotal, calculateTax } from './pricingService.js';

/**
 * Check for booking time conflicts
 */
export function checkTimeConflict(roomId, startTime, endTime, excludeBookingId = null) {
    let query = `
        SELECT id, booking_number, start_time, end_time 
        FROM bookings 
        WHERE room_id = ? 
        AND status != 'cancelled'
        AND start_time < ? 
        AND end_time > ?
    `;
    const params = [roomId, endTime, startTime];

    if (excludeBookingId) {
        query += ' AND id != ?';
        params.push(excludeBookingId);
    }

    return db.all(query, params);
}

/**
 * Generate unique booking number
 */
function generateBookingNumber() {
    const year = new Date().getFullYear();
    const result = db.get(`
        SELECT COUNT(*) as count FROM bookings 
        WHERE booking_number LIKE ?
    `, [`WMS-${year}-%`]);

    const sequence = ((result?.count || 0) + 1).toString().padStart(5, '0');
    return `WMS-${year}-${sequence}`;
}

/**
 * Generate unique invoice number
 */
function generateInvoiceNumber() {
    const year = new Date().getFullYear();
    const result = db.get(`
        SELECT COUNT(*) as count FROM invoices 
        WHERE invoice_number LIKE ?
    `, [`INV-${year}-%`]);

    const sequence = ((result?.count || 0) + 1).toString().padStart(5, '0');
    return `INV-${year}-${sequence}`;
}

/**
 * Create a new booking with automatic invoice generation
 */
export function createBooking(userId, roomId, startTime, endTime, drinks = [], notes = '', status = 'confirmed') {
    // Validate times
    const start = new Date(startTime);
    const end = new Date(endTime);

    if (start >= end) {
        throw new Error('وقت البداية يجب أن يكون قبل وقت النهاية');
    }

    if (start < new Date()) {
        throw new Error('لا يمكن حجز وقت في الماضي');
    }

    // Check for conflicts
    const conflicts = checkTimeConflict(roomId, startTime, endTime);
    if (conflicts.length > 0) {
        throw new Error('يوجد تعارض مع حجز آخر في نفس الوقت');
    }

    // Calculate pricing
    const { room, durationHours, pricingType, roomPrice } = calculateBookingPrice(roomId, startTime, endTime);
    const { items: drinkItems, total: drinksTotal } = calculateDrinksTotal(drinks);
    const subtotal = roomPrice + drinksTotal;
    const taxAmount = calculateTax(subtotal);
    const totalAmount = subtotal + taxAmount;

    // Create booking in transaction
    return db.transaction(() => {
        const bookingNumber = generateBookingNumber();

        // Insert booking with status
        const bookingResult = db.run(`
            INSERT INTO bookings (booking_number, user_id, room_id, start_time, end_time, 
                duration_hours, pricing_type, room_price, drinks_total, total_price, notes, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            bookingNumber, userId, roomId, startTime, endTime,
            durationHours, pricingType, roomPrice, drinksTotal, totalAmount, notes, status
        ]);

        const bookingId = bookingResult.lastInsertRowid;

        // Insert drinks
        for (const item of drinkItems) {
            db.run(`
                INSERT INTO booking_drinks (booking_id, drink_id, quantity, unit_price, total_price)
                VALUES (?, ?, ?, ?, ?)
            `, [bookingId, item.drinkId, item.quantity, item.unitPrice, item.totalPrice]);
        }

        // Create invoice
        const invoiceNumber = generateInvoiceNumber();
        db.run(`
            INSERT INTO invoices (invoice_number, booking_id, user_id, subtotal, tax_rate, tax_amount, total_amount, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'paid')
        `, [invoiceNumber, bookingId, userId, subtotal, 15, taxAmount, totalAmount]);

        return {
            bookingId,
            bookingNumber,
            invoiceNumber,
            room: { id: room.id, name: room.name },
            startTime,
            endTime,
            durationHours,
            pricingType,
            roomPrice,
            drinks: drinkItems,
            drinksTotal,
            subtotal,
            taxAmount,
            totalAmount
        };
    });
}

/**
 * Cancel a booking
 */
export function cancelBooking(bookingId, userId, isAdmin = false) {
    const booking = db.get('SELECT * FROM bookings WHERE id = ?', [bookingId]);

    if (!booking) {
        throw new Error('الحجز غير موجود');
    }

    if (!isAdmin && booking.user_id !== userId) {
        throw new Error('لا يمكنك إلغاء هذا الحجز');
    }

    if (booking.status === 'cancelled') {
        throw new Error('الحجز ملغي مسبقاً');
    }

    db.run(`UPDATE bookings SET status = 'cancelled' WHERE id = ?`, [bookingId]);
    db.run(`UPDATE invoices SET status = 'cancelled' WHERE booking_id = ?`, [bookingId]);

    return { success: true, message: 'تم إلغاء الحجز بنجاح' };
}

/**
 * Get booking with full details
 */
export function getBookingDetails(bookingId) {
    const booking = db.get(`
        SELECT b.*, r.name as room_name, r.type as room_type, u.name as customer_name, u.email as customer_email
        FROM bookings b
        JOIN rooms r ON b.room_id = r.id
        JOIN users u ON b.user_id = u.id
        WHERE b.id = ?
    `, [bookingId]);

    if (!booking) {
        return null;
    }

    const drinks = db.all(`
        SELECT bd.*, d.name as drink_name
        FROM booking_drinks bd
        JOIN drinks d ON bd.drink_id = d.id
        WHERE bd.booking_id = ?
    `, [bookingId]);

    const invoice = db.get(`
        SELECT * FROM invoices WHERE booking_id = ?
    `, [bookingId]);

    return { ...booking, drinks, invoice };
}
