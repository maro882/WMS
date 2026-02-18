import initSqlJs from 'sql.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const dbPath = join(__dirname, '../../database/wms.db');
const schemaPath = join(__dirname, '../../database/schema.sql');

// Ensure database directory exists
const dbDir = dirname(dbPath);
if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
}

let db = null;
let SQL = null;
let inTransaction = false;

// Initialize SQL.js and database
export async function initializeDatabase() {
    SQL = await initSqlJs();

    // Load existing database or create new one
    if (fs.existsSync(dbPath)) {
        const fileBuffer = fs.readFileSync(dbPath);
        db = new SQL.Database(fileBuffer);
    } else {
        db = new SQL.Database();
    }

    // Run schema
    const schema = fs.readFileSync(schemaPath, 'utf8');
    db.run(schema);

    // Save database
    saveDatabase();

    console.log('✅ Database initialized');
    return db;
}

// Save database to file
export function saveDatabase() {
    if (db && !inTransaction) {
        const data = db.export();
        const buffer = Buffer.from(data);
        fs.writeFileSync(dbPath, buffer);
    }
}

// Check if database needs seeding
export function needsSeeding() {
    const result = db.exec('SELECT COUNT(*) as count FROM users');
    return result.length === 0 || result[0].values[0][0] === 0;
}

// Get database instance
export function getDb() {
    return db;
}

// Helper to run a query and return all results
export function all(sql, params = []) {
    try {
        const stmt = db.prepare(sql);
        if (params.length > 0) {
            stmt.bind(params);
        }
        const results = [];
        while (stmt.step()) {
            const row = stmt.getAsObject();
            results.push(row);
        }
        stmt.free();
        return results;
    } catch (error) {
        console.error('SQL Error:', error.message, '\nQuery:', sql);
        throw error;
    }
}

// Helper to run a query and return first result
export function get(sql, params = []) {
    const results = all(sql, params);
    return results.length > 0 ? results[0] : null;
}

// Helper to run an insert/update/delete and return lastInsertRowid
export function run(sql, params = []) {
    try {
        db.run(sql, params);
        const lastId = db.exec('SELECT last_insert_rowid() as id')[0]?.values[0][0] || 0;
        const changes = db.getRowsModified();
        // Only save if not in a transaction
        if (!inTransaction) {
            saveDatabase();
        }
        return { lastInsertRowid: lastId, changes };
    } catch (error) {
        console.error('SQL Error:', error.message, '\nQuery:', sql);
        throw error;
    }
}

// Transaction helper - fixed to handle nested calls properly
export function transaction(fn) {
    if (inTransaction) {
        // Already in a transaction, just run the function
        return fn();
    }

    try {
        inTransaction = true;
        db.run('BEGIN TRANSACTION');
        const result = fn();
        db.run('COMMIT');
        inTransaction = false;
        saveDatabase();
        return result;
    } catch (error) {
        inTransaction = false;
        try {
            db.run('ROLLBACK');
        } catch (rollbackError) {
            // Ignore rollback errors if no transaction was active
        }
        throw error;
    }
}

export default { initializeDatabase, getDb, all, get, run, transaction, needsSeeding, saveDatabase };
