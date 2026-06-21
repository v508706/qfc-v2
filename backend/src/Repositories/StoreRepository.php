<?php
namespace App\Repositories;

use App\Database\Database;

class StoreRepository {
    private $db;

    public function __construct() {
        $this->db = Database::getConnection();
    }

    public function getBySubdomain($subdomain) {
        $stmt = $this->db->prepare('
            SELECT s.id, s.name, s.subdomain, s.address, s.is_open, s.accepts_cod, s.accepts_upi, s.accepts_scheduled_orders, s.accepts_delivery, s.schedule_buffer_hours, s.schedule_max_days, s.opening_time, s.closing_time, s.tax_slabs, m.upi_id, m.status as merchant_status
            FROM qfc_stores s 
            JOIN qfc_merchants m ON s.merchant_id = m.id 
            WHERE s.subdomain = ?
        ');
        $stmt->execute([$subdomain]);
        return $stmt->fetch();
    }

    public function getActiveStores() {
        $stmt = $this->db->query('
            SELECT s.id, s.name, s.subdomain, s.address, m.business_name
            FROM qfc_stores s
            JOIN qfc_merchants m ON s.merchant_id = m.id
            WHERE m.status = "approved" AND s.is_open = 1
            ORDER BY s.name ASC
        ');
        return $stmt->fetchAll();
    }

    public function getStoreSettings($storeId) {
        $stmt = $this->db->prepare('SELECT auto_accept_orders, max_open_orders FROM qfc_stores WHERE id = ?');
        $stmt->execute([$storeId]);
        return $stmt->fetch();
    }
}
