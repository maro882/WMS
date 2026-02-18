import db from '../config/database.js';

// Log admin actions for audit trail
export function logAdminAction(req, res, next) {
    // Store original json method
    const originalJson = res.json.bind(res);

    res.json = function (data) {
        // Only log successful mutations
        if (req.user && req.user.role === 'admin' && ['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method)) {
            try {
                const action = `${req.method} ${req.originalUrl}`;
                const entityType = extractEntityType(req.originalUrl);
                const entityId = req.params.id || data?.id || null;

                db.run(`
                    INSERT INTO admin_logs (admin_id, action, entity_type, entity_id, details)
                    VALUES (?, ?, ?, ?, ?)
                `, [
                    req.user.id,
                    action,
                    entityType,
                    entityId,
                    JSON.stringify({ body: req.body, response_status: res.statusCode })
                ]);
            } catch (error) {
                console.error('Failed to log admin action:', error);
            }
        }
        return originalJson(data);
    };

    next();
}

function extractEntityType(url) {
    const parts = url.split('/').filter(Boolean);
    // e.g., /api/rooms/1 -> 'room'
    if (parts.length >= 2) {
        const entity = parts[1];
        // Remove 's' for singular
        return entity.endsWith('s') ? entity.slice(0, -1) : entity;
    }
    return 'unknown';
}
