<?php
namespace App\Repositories;

use App\Database\Database;
use App\Models\MerchantOnboardModel;

class MerchantRepository {
    private $db;

    public function __construct() {
        $this->db = Database::getConnection();
    }

    public function getGlobalMetrics() {
        $metrics = [];
        $metrics['total_merchants'] = $this->db->query('SELECT COUNT(*) FROM qfc_merchants')->fetchColumn();
        $metrics['total_stores'] = $this->db->query('SELECT COUNT(*) FROM qfc_stores')->fetchColumn();
        $metrics['total_orders'] = $this->db->query('SELECT COUNT(*) FROM qfc_orders')->fetchColumn();
        $metrics['total_revenue'] = $this->db->query('SELECT IFNULL(SUM(total_amount), 0) FROM qfc_orders WHERE status = "COMPLETED"')->fetchColumn();
        return $metrics;
    }

    public function getAllMerchants() {
        $stmt = $this->db->query('
            SELECT m.id, m.business_name, m.email, m.upi_id, m.status, u.phone as login_phone, s.name as store_name, s.subdomain
            FROM qfc_merchants m
            JOIN qfc_users u ON m.user_id = u.id
            LEFT JOIN qfc_stores s ON m.id = s.merchant_id
            WHERE m.deleted_at IS NULL
            ORDER BY m.created_at DESC
        ');
        return $stmt->fetchAll();
    }

    public function updateMerchantStatus($merchantId, $status) {
        $stmt = $this->db->prepare('UPDATE qfc_merchants SET status = ? WHERE id = ?');
        return $stmt->execute([$status, $merchantId]);
    }

    public function onboardMerchant(MerchantOnboardModel $model) {
        try {
            $this->db->beginTransaction();

            $stmt = $this->db->prepare('SELECT id, role FROM qfc_users WHERE phone = ?');
            $stmt->execute([$model->phone]);
            $existingUser = $stmt->fetch();

            $hash = $model->password ? password_hash($model->password, PASSWORD_BCRYPT) : null;

            if ($existingUser) {
                if ($existingUser['role'] === 'merchant') {
                    throw new \Exception('Phone number is already associated with an existing merchant.');
                }
                $userId = $existingUser['id'];
                if ($hash) {
                    $this->db->prepare('UPDATE qfc_users SET role = "merchant", password_hash = ? WHERE id = ?')->execute([$hash, $userId]);
                } else {
                    $this->db->prepare('UPDATE qfc_users SET role = "merchant" WHERE id = ? AND role = "customer"')->execute([$userId]);
                }
            } else {
                if ($hash) {
                    $stmt = $this->db->prepare('INSERT INTO qfc_users (phone, role, password_hash) VALUES (?, "merchant", ?)');
                    $stmt->execute([$model->phone, $hash]);
                } else {
                    $stmt = $this->db->prepare('INSERT INTO qfc_users (phone, role) VALUES (?, "merchant")');
                    $stmt->execute([$model->phone]);
                }
                $userId = $this->db->lastInsertId();
            }

            $stmt = $this->db->prepare('SELECT id FROM qfc_merchants WHERE user_id = ?');
            $stmt->execute([$userId]);
            $existingMerchant = $stmt->fetch();

            if ($existingMerchant) {
                $merchantId = $existingMerchant['id'];
            } else {
                $stmt = $this->db->prepare('INSERT INTO qfc_merchants (user_id, business_name, email, upi_id, status) VALUES (?, ?, ?, ?, "approved")');
                $stmt->execute([$userId, $model->businessName, $model->email, $model->upiId]);
                $merchantId = $this->db->lastInsertId();
            }

            $stmt = $this->db->prepare('SELECT id FROM qfc_stores WHERE subdomain = ?');
            $stmt->execute([$model->subdomain]);
            if ($stmt->fetch()) {
                throw new \Exception('Subdomain is already taken');
            }

            $stmt = $this->db->prepare('INSERT INTO qfc_stores (merchant_id, name, subdomain, is_open) VALUES (?, ?, ?, 1)');
            $stmt->execute([$merchantId, $model->storeName, $model->subdomain]);
            
            $this->db->commit();
            return true;
        } catch (\Exception $e) {
            $this->db->rollBack();
            throw $e;
        }
    }

    public function updateMerchant($merchantId, $data) {
        try {
            $this->db->beginTransaction();

            $stmt = $this->db->prepare('SELECT user_id FROM qfc_merchants WHERE id = ?');
            $stmt->execute([$merchantId]);
            $userId = $stmt->fetchColumn();

            if (!$userId) throw new \Exception('Merchant not found');

            // Update Merchant
            if (isset($data['business_name']) || isset($data['email']) || isset($data['upi_id'])) {
                $updates = [];
                $params = [];
                if (isset($data['business_name'])) { $updates[] = 'business_name = ?'; $params[] = $data['business_name']; }
                if (isset($data['email'])) { $updates[] = 'email = ?'; $params[] = $data['email']; }
                if (isset($data['upi_id'])) { $updates[] = 'upi_id = ?'; $params[] = $data['upi_id']; }
                $params[] = $merchantId;
                $this->db->prepare('UPDATE qfc_merchants SET ' . implode(', ', $updates) . ' WHERE id = ?')->execute($params);
            }

            // Update User
            if (isset($data['phone']) || isset($data['password'])) {
                $updates = [];
                $params = [];
                if (isset($data['phone'])) { 
                    // Check if new phone is already taken by another user
                    $stmt = $this->db->prepare('SELECT id FROM qfc_users WHERE phone = ? AND id != ?');
                    $stmt->execute([$data['phone'], $userId]);
                    if ($stmt->fetch()) throw new \Exception('Phone number is already in use');
                    $updates[] = 'phone = ?'; 
                    $params[] = $data['phone']; 
                }
                if (!empty($data['password'])) { 
                    $updates[] = 'password_hash = ?'; 
                    $params[] = password_hash($data['password'], PASSWORD_BCRYPT); 
                }
                if (!empty($updates)) {
                    $params[] = $userId;
                    $this->db->prepare('UPDATE qfc_users SET ' . implode(', ', $updates) . ' WHERE id = ?')->execute($params);
                }
            }

            // Update Store
            if (isset($data['store_name']) || isset($data['subdomain'])) {
                $updates = [];
                $params = [];
                if (isset($data['store_name'])) { $updates[] = 'name = ?'; $params[] = $data['store_name']; }
                if (isset($data['subdomain'])) { 
                    $stmt = $this->db->prepare('SELECT id FROM qfc_stores WHERE subdomain = ? AND merchant_id != ?');
                    $stmt->execute([$data['subdomain'], $merchantId]);
                    if ($stmt->fetch()) throw new \Exception('Subdomain is already taken');
                    $updates[] = 'subdomain = ?'; 
                    $params[] = $data['subdomain']; 
                }
                $params[] = $merchantId;
                $this->db->prepare('UPDATE qfc_stores SET ' . implode(', ', $updates) . ' WHERE merchant_id = ?')->execute($params);
            }

            $this->db->commit();
            return true;
        } catch (\Exception $e) {
            $this->db->rollBack();
            throw $e;
        }
    }

    public function getMerchantDetails($merchantId) {
        $stmt = $this->db->prepare('
            SELECT m.id, m.business_name, m.email, m.upi_id, m.status, m.admin_notes, m.created_at, 
                   u.phone as login_phone, 
                   s.name as store_name, s.subdomain, s.is_open, s.accepts_cod, s.accepts_upi, s.auto_accept_orders
            FROM qfc_merchants m
            JOIN qfc_users u ON m.user_id = u.id
            LEFT JOIN qfc_stores s ON m.id = s.merchant_id
            WHERE m.id = ? AND m.deleted_at IS NULL
        ');
        $stmt->execute([$merchantId]);
        $merchant = $stmt->fetch();

        if (!$merchant) return null;

        $stmt = $this->db->prepare('
            SELECT COUNT(id) as total_orders, IFNULL(SUM(total_amount), 0) as total_revenue
            FROM qfc_orders
            WHERE store_id = (SELECT id FROM qfc_stores WHERE merchant_id = ?)
        ');
        $stmt->execute([$merchantId]);
        $stats = $stmt->fetch();
        
        $merchant['total_orders'] = $stats['total_orders'];
        $merchant['total_revenue'] = $stats['total_revenue'];

        $stmt = $this->db->prepare('
            SELECT u.name, u.phone, ss.store_role, ss.created_at
            FROM qfc_store_staff ss
            JOIN qfc_users u ON ss.user_id = u.id
            WHERE ss.store_id = (SELECT id FROM qfc_stores WHERE merchant_id = ?)
        ');
        $stmt->execute([$merchantId]);
        $merchant['staff'] = $stmt->fetchAll();

        return $merchant;
    }

    public function softDeleteMerchant($merchantId) {
        $stmt = $this->db->prepare('UPDATE qfc_merchants SET deleted_at = CURRENT_TIMESTAMP WHERE id = ?');
        return $stmt->execute([$merchantId]);
    }

    public function updateNotes($merchantId, $notes) {
        $stmt = $this->db->prepare('UPDATE qfc_merchants SET admin_notes = ? WHERE id = ?');
        return $stmt->execute([$notes, $merchantId]);
    }
}
