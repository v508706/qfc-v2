SET FOREIGN_KEY_CHECKS=0;
TRUNCATE TABLE qfc_users;
TRUNCATE TABLE qfc_merchants;
TRUNCATE TABLE qfc_stores;
TRUNCATE TABLE qfc_store_staff;
TRUNCATE TABLE qfc_categories;
TRUNCATE TABLE qfc_products;
TRUNCATE TABLE qfc_orders;
TRUNCATE TABLE qfc_order_items;
SET FOREIGN_KEY_CHECKS=1;

-- Users (1: admin, 2: owner1, 3: mgr1, 4: staff1, 5: owner2, 6: mgr2, 7: staff2, 8: customer)
INSERT INTO qfc_users (id, phone, role) VALUES 
(1, 'admin_phone', 'admin'),
(2, 'owner1', 'merchant'),
(3, 'manager1', 'merchant'),
(4, 'staff1', 'merchant'),
(5, 'owner2', 'merchant'),
(6, 'manager2', 'merchant'),
(7, 'staff2', 'merchant'),
(8, 'customer_phone', 'customer');

-- Merchants
INSERT INTO qfc_merchants (id, user_id, business_name, email, status) VALUES 
(1, 2, 'Fresh Foods Mart', 'owner1@freshfoods.com', 'approved'),
(2, 5, 'Tech Gadgets Pro', 'owner2@techpro.com', 'approved');

-- Stores
INSERT INTO qfc_stores (id, merchant_id, name, subdomain) VALUES 
(1, 1, 'Fresh Foods Downtown', 'freshfoods'),
(2, 2, 'Tech Gadgets Hub', 'techpro');

-- Staff
INSERT INTO qfc_store_staff (store_id, user_id, store_role) VALUES 
(1, 3, 'manager'),
(1, 4, 'staff'),
(2, 6, 'manager'),
(2, 7, 'staff');

-- Categories Store 1 (1-5)
INSERT INTO qfc_categories (id, store_id, name, sort_order) VALUES 
(1, 1, 'Vegetables', 1),
(2, 1, 'Fruits', 2),
(3, 1, 'Dairy', 3),
(4, 1, 'Bakery', 4),
(5, 1, 'Beverages', 5);

-- Categories Store 2 (6-10)
INSERT INTO qfc_categories (id, store_id, name, sort_order) VALUES 
(6, 2, 'Laptops', 1),
(7, 2, 'Smartphones', 2),
(8, 2, 'Accessories', 3),
(9, 2, 'Audio', 4),
(10, 2, 'Smart Home', 5);

-- Products Store 1
INSERT INTO qfc_products (store_id, category_id, name, price, stock_quantity, low_stock_threshold) VALUES 
(1, 1, 'Carrots', 40.00, 100, 10),
(1, 1, 'Broccoli', 60.00, 50, 5),
(1, 1, 'Spinach', 30.00, 80, 20),
(1, 1, 'Tomatoes', 50.00, 200, 30),
(1, 1, 'Potatoes', 35.00, 150, 20),

(1, 2, 'Apples', 120.00, 40, 10),
(1, 2, 'Bananas', 40.00, 80, 15),
(1, 2, 'Oranges', 80.00, 60, 10),
(1, 2, 'Grapes', 90.00, 30, 5),
(1, 2, 'Mangoes', 150.00, 20, 5),

(1, 3, 'Whole Milk', 60.00, 100, 20),
(1, 3, 'Cheddar Cheese', 150.00, 40, 10),
(1, 3, 'Butter', 80.00, 60, 10),
(1, 3, 'Yogurt', 45.00, 70, 15),
(1, 3, 'Cream', 90.00, 30, 5),

(1, 4, 'White Bread', 40.00, 50, 10),
(1, 4, 'Brown Bread', 50.00, 40, 10),
(1, 4, 'Croissant', 30.00, 20, 5),
(1, 4, 'Muffins', 60.00, 30, 5),
(1, 4, 'Baguette', 45.00, 15, 5),

(1, 5, 'Orange Juice', 100.00, 50, 10),
(1, 5, 'Apple Juice', 90.00, 40, 10),
(1, 5, 'Cola', 40.00, 100, 20),
(1, 5, 'Sparkling Water', 60.00, 60, 10),
(1, 5, 'Green Tea', 120.00, 30, 5);

-- Products Store 2
INSERT INTO qfc_products (store_id, category_id, name, price, stock_quantity, low_stock_threshold) VALUES 
(2, 6, 'Pro Laptop 15', 85000.00, 10, 2),
(2, 6, 'Gaming Laptop', 95000.00, 5, 1),
(2, 6, 'Ultrabook 13', 75000.00, 15, 3),
(2, 6, 'Budget Laptop', 35000.00, 20, 5),
(2, 6, 'Student Chromebook', 25000.00, 30, 5),

(2, 7, 'Flagship Phone', 65000.00, 20, 5),
(2, 7, 'Mid-range Phone', 35000.00, 40, 10),
(2, 7, 'Budget Phone', 15000.00, 60, 15),
(2, 7, 'Foldable Phone', 95000.00, 5, 2),
(2, 7, 'Camera Phone', 55000.00, 15, 3),

(2, 8, 'USB-C Cable', 300.00, 100, 20),
(2, 8, 'HDMI Cable', 400.00, 80, 15),
(2, 8, 'Power Bank 10000mAh', 1200.00, 50, 10),
(2, 8, 'Wireless Mouse', 800.00, 60, 10),
(2, 8, 'Mechanical Keyboard', 2500.00, 30, 5),

(2, 9, 'Wireless Earbuds', 2500.00, 40, 10),
(2, 9, 'Over-ear Headphones', 4500.00, 20, 5),
(2, 9, 'Bluetooth Speaker', 3500.00, 30, 5),
(2, 9, 'Soundbar', 8500.00, 10, 2),
(2, 9, 'Studio Microphone', 5500.00, 15, 3),

(2, 10, 'Smart Bulb', 800.00, 100, 20),
(2, 10, 'Smart Plug', 1200.00, 80, 15),
(2, 10, 'Security Camera', 3500.00, 40, 10),
(2, 10, 'Smart Display', 6500.00, 20, 5),
(2, 10, 'Robot Vacuum', 15000.00, 10, 2);

-- Some orders for Store 1
INSERT INTO qfc_orders (id, store_id, customer_id, total_amount, status, payment_method, created_at) VALUES 
(1, 1, 8, 250.00, 'COMPLETED', 'UPI', DATE_SUB(NOW(), INTERVAL 1 DAY)),
(2, 1, 8, 120.00, 'PLACED', 'COD', NOW());

INSERT INTO qfc_order_items (order_id, product_id, quantity, price) VALUES 
(1, 1, 2, 40.00),
(1, 6, 1, 120.00),
(2, 16, 3, 40.00);

-- Some orders for Store 2
INSERT INTO qfc_orders (id, store_id, customer_id, total_amount, status, payment_method, created_at) VALUES 
(3, 2, 8, 85000.00, 'COMPLETED', 'UPI', DATE_SUB(NOW(), INTERVAL 2 DAY)),
(4, 2, 8, 2800.00, 'READY_FOR_PICKUP', 'UPI', NOW());

INSERT INTO qfc_order_items (order_id, product_id, quantity, price) VALUES 
(3, 26, 1, 85000.00),
(4, 36, 1, 300.00),
(4, 40, 1, 2500.00);
