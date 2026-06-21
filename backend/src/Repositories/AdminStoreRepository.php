<?php
namespace App\Repositories;

use App\Database\Database;

class AdminStoreRepository {
    private $db;

    public function __construct() {
        $this->db = Database::getConnection();
    }

    public function getAllStores() {
        $stmt = $this->db->query('
            SELECT s.id, s.merchant_id, s.name as store_name, s.subdomain, s.city, s.status, s.is_open, s.created_at,
                   m.business_name, m.email, u.phone as login_phone
            FROM qfc_stores s
            JOIN qfc_merchants m ON s.merchant_id = m.id
            JOIN qfc_users u ON m.user_id = u.id
            WHERE s.deleted_at IS NULL
            ORDER BY s.created_at DESC
        ');
        return $stmt->fetchAll();
    }

    public function getStoreDetails($storeId) {
        $stmt = $this->db->prepare('
            SELECT s.*, m.business_name, m.email, u.phone as login_phone
            FROM qfc_stores s
            JOIN qfc_merchants m ON s.merchant_id = m.id
            JOIN qfc_users u ON m.user_id = u.id
            WHERE s.id = ? AND s.deleted_at IS NULL
        ');
        $stmt->execute([$storeId]);
        $store = $stmt->fetch();

        if (!$store) return null;

        // Stats
        $stmt = $this->db->prepare('
            SELECT COUNT(id) as total_orders, IFNULL(SUM(total_amount), 0) as total_revenue, COUNT(DISTINCT customer_id) as total_customers
            FROM qfc_orders
            WHERE store_id = ?
        ');
        $stmt->execute([$storeId]);
        $stats = $stmt->fetch();
        
        $store['total_orders'] = $stats['total_orders'];
        $store['total_revenue'] = $stats['total_revenue'];
        $store['total_customers'] = $stats['total_customers'];

        $stmt = $this->db->prepare('SELECT COUNT(id) FROM qfc_products WHERE store_id = ?');
        $stmt->execute([$storeId]);
        $store['total_products'] = $stmt->fetchColumn();

        return $store;
    }

    public function createStore($data) {
        try {
            $this->db->beginTransaction();

            $stmt = $this->db->prepare('SELECT id FROM qfc_stores WHERE subdomain = ?');
            $stmt->execute([$data['subdomain']]);
            if ($stmt->fetch()) throw new \Exception('Subdomain is already taken');

            $stmt = $this->db->prepare('
                INSERT INTO qfc_stores (merchant_id, name, subdomain, address, city, pincode, status) 
                VALUES (?, ?, ?, ?, ?, ?, "pending")
            ');
            $stmt->execute([
                $data['merchant_id'],
                $data['name'],
                $data['subdomain'],
                $data['address'] ?? null,
                $data['city'] ?? null,
                $data['pincode'] ?? null
            ]);
            $storeId = $this->db->lastInsertId();

            $this->db->commit();
            return $storeId;
        } catch (\Exception $e) {
            $this->db->rollBack();
            throw $e;
        }
    }

    public function updateStore($storeId, $data) {
        $updates = [];
        $params = [];
        
        $allowedFields = ['name', 'address', 'city', 'pincode', 'subdomain'];
        foreach ($allowedFields as $field) {
            if (isset($data[$field])) {
                if ($field === 'subdomain') {
                    $stmt = $this->db->prepare('SELECT id FROM qfc_stores WHERE subdomain = ? AND id != ?');
                    $stmt->execute([$data['subdomain'], $storeId]);
                    if ($stmt->fetch()) throw new \Exception('Subdomain is already taken');
                }
                $updates[] = "$field = ?";
                $params[] = $data[$field];
            }
        }

        if (empty($updates)) return true;

        $params[] = $storeId;
        $stmt = $this->db->prepare('UPDATE qfc_stores SET ' . implode(', ', $updates) . ' WHERE id = ?');
        return $stmt->execute($params);
    }

    public function updateStatus($storeId, $status) {
        $stmt = $this->db->prepare('UPDATE qfc_stores SET status = ? WHERE id = ?');
        return $stmt->execute([$status, $storeId]);
    }

    public function updateNotes($storeId, $notes) {
        $stmt = $this->db->prepare('UPDATE qfc_stores SET admin_notes = ? WHERE id = ?');
        return $stmt->execute([$notes, $storeId]);
    }

    public function softDeleteStore($storeId) {
        $stmt = $this->db->prepare('UPDATE qfc_stores SET deleted_at = CURRENT_TIMESTAMP WHERE id = ?');
        return $stmt->execute([$storeId]);
    }
}
