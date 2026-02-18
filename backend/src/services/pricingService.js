import db from '../config/database.js';

/**
 * Calculate booking price based on duration and room rates
 * Price is always calculated precisely by minutes using the hourly rate
 */
export function calculateBookingPrice(roomId, startTime, endTime) {
    const room = db.get('SELECT * FROM rooms WHERE id = ?', [roomId]);
    if (!room) {
        throw new Error('الغرفة غير موجودة');
    }

    const start = new Date(startTime);
    const end = new Date(endTime);
    const durationMs = end - start;
    const durationMinutes = durationMs / (1000 * 60);
    const durationHours = durationMinutes / 60;

    // Always use hourly rate with precise minute-based calculation
    // Price = (minutes / 60) * price_per_hour
    const pricePerMinute = room.price_per_hour / 60;
    const price = Math.round(durationMinutes * pricePerMinute * 100) / 100;

    return {
        room,
        durationHours: Math.round(durationHours * 100) / 100,
        durationMinutes: Math.round(durationMinutes),
        pricingType: 'hourly',
        roomPrice: price
    };
}

/**
 * Calculate drinks total
 */
export function calculateDrinksTotal(drinks) {
    if (!drinks || !Array.isArray(drinks) || drinks.length === 0) {
        return { items: [], total: 0 };
    }

    const items = drinks.map(item => {
        const drink = db.get('SELECT * FROM drinks WHERE id = ?', [item.drinkId]);
        if (!drink) {
            throw new Error(`المشروب غير موجود: ${item.drinkId}`);
        }
        const quantity = item.quantity || 1;
        return {
            drinkId: drink.id,
            name: drink.name,
            quantity,
            unitPrice: drink.price,
            totalPrice: drink.price * quantity
        };
    });

    const total = items.reduce((sum, item) => sum + item.totalPrice, 0);

    return { items, total };
}

/**
 * Get settings value
 */
export function getSetting(key, defaultValue = null) {
    const result = db.get('SELECT value FROM settings WHERE key = ?', [key]);
    return result ? result.value : defaultValue;
}

/**
 * Calculate tax
 */
export function calculateTax(subtotal) {
    const taxRate = parseFloat(getSetting('tax_rate', '0')) / 100;
    return Math.round(subtotal * taxRate * 100) / 100;
}
