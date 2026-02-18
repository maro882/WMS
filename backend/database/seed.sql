-- Workspace Management System - Demo Data

-- Insert admin user (password: admin123)
INSERT INTO users (name, email, phone, password_hash, role) VALUES 
('مدير النظام', 'admin@workspace.com', '0501234567', '$2a$10$rQnM1v.1z4Z5Z5Z5Z5Z5ZOqY5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z', 'admin');

-- Insert sample customers (password: customer123)
INSERT INTO users (name, email, phone, password_hash, role) VALUES 
('أحمد محمد', 'ahmed@email.com', '0551234567', '$2a$10$rQnM1v.1z4Z5Z5Z5Z5Z5ZOqY5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z', 'customer'),
('سارة علي', 'sara@email.com', '0561234567', '$2a$10$rQnM1v.1z4Z5Z5Z5Z5Z5ZOqY5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z', 'customer'),
('محمد خالد', 'mohammed@email.com', '0571234567', '$2a$10$rQnM1v.1z4Z5Z5Z5Z5Z5ZOqY5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z', 'customer');

-- Insert sample rooms
INSERT INTO rooms (name, name_en, type, capacity, description, price_per_hour, price_half_day, price_full_day, is_available) VALUES 
('قاعة الاجتماعات الرئيسية', 'Main Meeting Room', 'meeting', 12, 'قاعة اجتماعات مجهزة بالكامل مع شاشة عرض وسبورة ذكية', 150, 500, 900, 1),
('المكتب الخاص أ', 'Private Office A', 'private', 1, 'مكتب خاص هادئ مع إطلالة رائعة', 75, 250, 450, 1),
('المكتب الخاص ب', 'Private Office B', 'private', 2, 'مكتب خاص يتسع لشخصين', 100, 350, 600, 1),
('المساحة المفتوحة', 'Open Space', 'open', 20, 'مساحة عمل مشتركة مفتوحة', 50, 175, 300, 1),
('قاعة التدريب', 'Training Room', 'training', 30, 'قاعة تدريب كبيرة مجهزة بالكامل', 200, 700, 1200, 1),
('غرفة الإبداع', 'Creative Room', 'meeting', 8, 'غرفة مصممة لجلسات العصف الذهني', 120, 400, 700, 1);

-- Insert sample drinks
INSERT INTO drinks (name, name_en, price, category, is_available) VALUES 
('قهوة عربية', 'Arabic Coffee', 10, 'hot', 1),
('قهوة أمريكية', 'Americano', 15, 'hot', 1),
('كابتشينو', 'Cappuccino', 18, 'hot', 1),
('لاتيه', 'Latte', 18, 'hot', 1),
('شاي أخضر', 'Green Tea', 8, 'hot', 1),
('شاي أحمر', 'Black Tea', 8, 'hot', 1),
('عصير برتقال', 'Orange Juice', 12, 'cold', 1),
('عصير تفاح', 'Apple Juice', 12, 'cold', 1),
('مياه معدنية', 'Mineral Water', 5, 'cold', 1),
('كرواسون', 'Croissant', 15, 'snack', 1),
('كيكة الشوكولاتة', 'Chocolate Cake', 20, 'snack', 1);

-- Insert default settings
INSERT INTO settings (key, value) VALUES 
('workspace_name', 'مساحة العمل المشتركة'),
('workspace_name_en', 'Co-Working Space'),
('working_hours_start', '08:00'),
('working_hours_end', '22:00'),
('tax_rate', '15'),
('currency', 'SAR'),
('currency_symbol', 'ر.س');
