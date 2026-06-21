<?php
// sync_schema.php
$host = '127.0.0.1';
$db   = 'qfc_db';
$user = 'root';
$pass = 'mysqladmin';
$charset = 'utf8mb4';

$dsn = "mysql:host=$host;dbname=$db;charset=$charset";
$options = [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES   => false,
];

try {
    $pdo = new PDO($dsn, $user, $pass, $options);
    
    // Sync Schema
    $tablesQuery = $pdo->query('SHOW TABLES');
    $tables = $tablesQuery->fetchAll(PDO::FETCH_COLUMN);
    
    $schema = "-- QFC Database Schema Dump\n-- Generated on " . date('Y-m-d H:i:s') . "\n\n";
    $schema .= "SET FOREIGN_KEY_CHECKS=0;\n\n";
    
    foreach ($tables as $table) {
        $schema .= "DROP TABLE IF EXISTS `$table`;\n";
        $createTableQuery = $pdo->query("SHOW CREATE TABLE `$table`");
        $createTable = $createTableQuery->fetch(PDO::FETCH_ASSOC);
        $schema .= $createTable['Create Table'] . ";\n\n";
    }
    
    $schema .= "SET FOREIGN_KEY_CHECKS=1;\n";
    file_put_contents(__DIR__ . '/database/schema.sql', $schema);
    echo "Schema synced to database/schema.sql\n";
    
    // Seed Data
    // Clear old data
    $pdo->query('SET FOREIGN_KEY_CHECKS=0');
    $pdo->query('TRUNCATE TABLE qfc_users');
    $pdo->query('TRUNCATE TABLE qfc_merchants');
    $pdo->query('TRUNCATE TABLE qfc_stores');
    $pdo->query('TRUNCATE TABLE qfc_categories');
    $pdo->query('TRUNCATE TABLE qfc_products');
    $pdo->query('TRUNCATE TABLE qfc_orders');
    $pdo->query('TRUNCATE TABLE qfc_order_items');
    $pdo->query('TRUNCATE TABLE qfc_store_staff');
    $pdo->query('TRUNCATE TABLE qfc_rate_limits');
    $pdo->query('TRUNCATE TABLE qfc_otp_requests');
    $pdo->query('TRUNCATE TABLE qfc_captchas');
    $pdo->query('SET FOREIGN_KEY_CHECKS=1');

    // Insert Admin
    $hash = password_hash('password123', PASSWORD_BCRYPT);
    $pdo->query("INSERT INTO qfc_users (phone, role, password_hash) VALUES ('admin_phone', 'admin', '$hash')");
    
    // Insert Merchant Users
    $pdo->query("INSERT INTO qfc_users (id, phone, role, password_hash) VALUES (101, 'owner_phone', 'merchant', '$hash')");
    $pdo->query("INSERT INTO qfc_users (id, phone, role, password_hash) VALUES (102, 'manager_phone', 'merchant', '$hash')");
    $pdo->query("INSERT INTO qfc_users (id, phone, role, password_hash) VALUES (103, 'staff_phone', 'merchant', '$hash')");
    
    // Insert Customer
    $pdo->query("INSERT INTO qfc_users (id, phone, role) VALUES (201, 'customer_test', 'customer')");

    // Insert Merchant and Store
    $pdo->query("INSERT INTO qfc_merchants (id, user_id, business_name, email, status) VALUES (1, 101, 'Super Mart', 'owner@supermart.com', 'approved')");
    $pdo->query("INSERT INTO qfc_stores (id, merchant_id, name, subdomain) VALUES (1, 1, 'Super Mart Central', 'test_store')");

    // Insert Staff
    $pdo->query("INSERT INTO qfc_store_staff (store_id, user_id, store_role) VALUES (1, 102, 'manager')");
    $pdo->query("INSERT INTO qfc_store_staff (store_id, user_id, store_role) VALUES (1, 103, 'staff')");

    // Insert Categories
    $pdo->query("INSERT INTO qfc_categories (id, store_id, name, sort_order) VALUES (1, 1, 'Groceries', 1)");
    $pdo->query("INSERT INTO qfc_categories (id, store_id, name, sort_order) VALUES (2, 1, 'Electronics', 2)");
    $pdo->query("INSERT INTO qfc_categories (id, store_id, name, sort_order) VALUES (3, 1, 'Clothing', 3)");

    // Insert Products
    $pdo->query("INSERT INTO qfc_products (id, store_id, category_id, name, price, stock_quantity, low_stock_threshold, is_available) VALUES 
        (1, 1, 1, 'Organic Apples (1kg)', 150.00, 50, 10, 1),
        (2, 1, 1, 'Whole Wheat Bread', 45.00, 20, 5, 1),
        (3, 1, 1, 'Milk (1L)', 60.00, 100, 20, 1),
        (4, 1, 1, 'Eggs (Dozen)', 80.00, 0, 10, 1),
        (5, 1, 2, 'Wireless Mouse', 499.00, 15, 5, 1),
        (6, 1, 2, 'USB-C Cable', 299.00, 5, 10, 1),
        (7, 1, 3, 'Cotton T-Shirt', 399.00, 30, 10, 1)
    ");

    // Insert Orders (Historical & Today)
    $today = date('Y-m-d H:i:s');
    $yesterday = date('Y-m-d H:i:s', strtotime('-1 day'));
    $lastWeek = date('Y-m-d H:i:s', strtotime('-7 days'));
    $lastMonth = date('Y-m-d H:i:s', strtotime('-30 days'));

    $orders = [
        [1, 1, 201, 450.00, 'COMPLETED', 'UPI', $today],
        [2, 1, 201, 80.00, 'PLACED', 'UPI', $today],
        [3, 1, 201, 499.00, 'COMPLETED', 'COD', $yesterday],
        [4, 1, 201, 299.00, 'COMPLETED', 'UPI', $lastWeek],
        [5, 1, 201, 150.00, 'COMPLETED', 'COD', $lastMonth],
    ];

    $stmtOrder = $pdo->prepare("INSERT INTO qfc_orders (id, store_id, customer_id, total_amount, status, payment_method, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)");
    foreach ($orders as $o) {
        $stmtOrder->execute($o);
    }

    // Insert Order Items
    $orderItems = [
        [1, 1, 1, 1, 150.00],
        [2, 1, 6, 1, 299.00],
        [3, 2, 4, 1, 80.00],
        [4, 3, 5, 1, 499.00],
        [5, 4, 6, 1, 299.00],
        [6, 5, 1, 1, 150.00]
    ];

    $stmtItem = $pdo->prepare("INSERT INTO qfc_order_items (id, order_id, product_id, quantity, price) VALUES (?, ?, ?, ?, ?)");
    foreach ($orderItems as $oi) {
        $stmtItem->execute($oi);
    }

    echo "Database seeded successfully!\n";

} catch (\PDOException $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
