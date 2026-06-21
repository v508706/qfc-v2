<?php
namespace App\Repositories;

use App\Database\Database;

class UserRepository {
    private $db;

    public function __construct() {
        $this->db = Database::getConnection();
    }

    public function findByPhoneAndRole($phone, $role) {
        $stmt = $this->db->prepare('SELECT * FROM qfc_users WHERE phone = ? AND role = ?');
        $stmt->execute([$phone, $role]);
        return $stmt->fetch();
    }

    public function findByPhone($phone) {
        $stmt = $this->db->prepare('SELECT * FROM qfc_users WHERE phone = ?');
        $stmt->execute([$phone]);
        return $stmt->fetch();
    }

    public function findByPhoneExcludingCustomer($phone) {
        $stmt = $this->db->prepare('SELECT * FROM qfc_users WHERE phone = ? AND role != "customer"');
        $stmt->execute([$phone]);
        return $stmt->fetch();
    }

    public function createUser($phone, $role) {
        $stmt = $this->db->prepare('INSERT INTO qfc_users (phone, role) VALUES (?, ?)');
        $stmt->execute([$phone, $role]);
        $userId = $this->db->lastInsertId();
        return ['id' => $userId, 'phone' => $phone, 'role' => $role];
    }

    public function createUserWithPassword($phone, $password, $name, $role) {
        $hash = password_hash($password, PASSWORD_DEFAULT);
        $stmt = $this->db->prepare('INSERT INTO qfc_users (phone, password_hash, name, role) VALUES (?, ?, ?, ?)');
        $stmt->execute([$phone, $hash, $name, $role]);
        $userId = $this->db->lastInsertId();
        return ['id' => $userId, 'phone' => $phone, 'role' => $role, 'name' => $name];
    }

    public function getUserStoreAccess($userId) {
        $stmt = $this->db->prepare('
            SELECT m.id as merchant_id, s.id as store_id, m.status as merchant_status 
            FROM qfc_merchants m 
            LEFT JOIN qfc_stores s ON m.id = s.merchant_id 
            WHERE m.user_id = ?
        ');
        $stmt->execute([$userId]);
        $storeInfo = $stmt->fetch();
        
        if ($storeInfo) {
            return [
                'type' => 'owner',
                'merchant_status' => $storeInfo['merchant_status'],
                'merchant_id' => $storeInfo['merchant_id'],
                'store_id' => $storeInfo['store_id'],
                'store_role' => 'owner'
            ];
        }

        $stmtStaff = $this->db->prepare('
            SELECT ss.store_id, ss.store_role, m.status as merchant_status 
            FROM qfc_store_staff ss 
            JOIN qfc_stores s ON ss.store_id = s.id 
            JOIN qfc_merchants m ON s.merchant_id = m.id 
            WHERE ss.user_id = ?
        ');
        $stmtStaff->execute([$userId]);
        $staffInfo = $stmtStaff->fetch();
        
        if ($staffInfo) {
            return [
                'type' => 'staff',
                'merchant_status' => $staffInfo['merchant_status'],
                'store_id' => $staffInfo['store_id'],
                'store_role' => $staffInfo['store_role']
            ];
        }

        return null; // No store access
    }

    public function findUserById($userId) {
        $stmt = $this->db->prepare('SELECT * FROM qfc_users WHERE id = ?');
        $stmt->execute([$userId]);
        return $stmt->fetch();
    }
}
