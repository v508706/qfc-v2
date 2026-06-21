<?php
namespace App\Repositories;

use App\Database\Database;
use App\Models\ReportDataQueryModel;

class AnalyticsRepository {
    private $db;

    public function __construct() {
        $this->db = Database::getConnection();
    }

    public function getDashboardMetrics($storeId) {
        $stmt = $this->db->prepare('
            SELECT COUNT(id) as total_orders, IFNULL(SUM(total_amount), 0) as revenue 
            FROM qfc_orders 
            WHERE store_id = ? AND DATE(created_at) = CURDATE()
        ');
        $stmt->execute([$storeId]);
        $today = $stmt->fetch();

        $stmt = $this->db->prepare('
            SELECT COUNT(id) as total_orders, IFNULL(SUM(total_amount), 0) as revenue 
            FROM qfc_orders
            WHERE store_id = ?
        ');
        $stmt->execute([$storeId]);
        $total = $stmt->fetch();

        $stmt = $this->db->prepare('
            SELECT id, name, stock_quantity, low_stock_threshold 
            FROM qfc_products 
            WHERE store_id = ? AND is_archived = 0 AND stock_quantity <= low_stock_threshold
            ORDER BY stock_quantity ASC
            LIMIT 10
        ');
        $stmt->execute([$storeId]);
        $lowStock = $stmt->fetchAll();

        $stmt = $this->db->prepare('
            SELECT COUNT(DISTINCT customer_id) as total_customers 
            FROM qfc_orders 
            WHERE store_id = ?
        ');
        $stmt->execute([$storeId]);
        $customers = $stmt->fetch();

        return [
            'today' => $today,
            'total' => $total,
            'lowStock' => $lowStock,
            'customers' => $customers
        ];
    }

    public function getSalesTrends($storeId, $period) {
        if ($period === 'monthly') {
            $stmt = $this->db->prepare('
                SELECT DATE_FORMAT(created_at, "%Y-%m") as date, COUNT(id) as orders, SUM(total_amount) as revenue 
                FROM qfc_orders 
                WHERE store_id = ? AND created_at >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
                GROUP BY date 
                ORDER BY date ASC
            ');
        } else {
            // Default to daily (last 7 days)
            $stmt = $this->db->prepare('
                SELECT DATE(created_at) as date, COUNT(id) as orders, SUM(total_amount) as revenue 
                FROM qfc_orders 
                WHERE store_id = ? AND created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
                GROUP BY date 
                ORDER BY date ASC
            ');
        }

        $stmt->execute([$storeId]);
        return $stmt->fetchAll();
    }

    public function getTopProducts($storeId) {
        $stmt = $this->db->prepare('
            SELECT p.id, p.name, SUM(oi.quantity) as total_sold, SUM(oi.quantity * oi.price) as revenue
            FROM qfc_order_items oi
            JOIN qfc_orders o ON oi.order_id = o.id
            JOIN qfc_products p ON oi.product_id = p.id
            WHERE o.store_id = ? AND o.status != "CANCELLED"
            GROUP BY p.id, p.name
            ORDER BY total_sold DESC
            LIMIT 5
        ');
        $stmt->execute([$storeId]);
        return $stmt->fetchAll();
    }

    public function getReportData(ReportDataQueryModel $model) {
        switch ($model->type) {
            case 'sales':
                $stmt = $this->db->prepare('
                    SELECT DATE(created_at) as date, COUNT(id) as total_orders, IFNULL(SUM(total_amount), 0) as revenue 
                    FROM qfc_orders 
                    WHERE store_id = ? AND DATE(created_at) >= ? AND DATE(created_at) <= ?
                    GROUP BY date 
                    ORDER BY date ASC
                ');
                $stmt->execute([$model->storeId, $model->startDate, $model->endDate]);
                return $stmt->fetchAll();
            case 'orders':
                $stmt = $this->db->prepare('
                    SELECT id as order_id, customer_phone, total_amount, status, created_at 
                    FROM qfc_orders 
                    WHERE store_id = ? AND DATE(created_at) >= ? AND DATE(created_at) <= ?
                    ORDER BY created_at DESC
                ');
                $stmt->execute([$model->storeId, $model->startDate, $model->endDate]);
                return $stmt->fetchAll();
            case 'products':
                $stmt = $this->db->prepare('
                    SELECT p.name as product_name, SUM(oi.quantity) as total_sold, SUM(oi.quantity * oi.price) as revenue
                    FROM qfc_order_items oi
                    JOIN qfc_orders o ON oi.order_id = o.id
                    JOIN qfc_products p ON oi.product_id = p.id
                    WHERE o.store_id = ? AND o.status != "CANCELLED" AND DATE(o.created_at) >= ? AND DATE(o.created_at) <= ?
                    GROUP BY p.id, p.name
                    ORDER BY total_sold DESC
                ');
                $stmt->execute([$model->storeId, $model->startDate, $model->endDate]);
                return $stmt->fetchAll();
            case 'customers':
                $stmt = $this->db->prepare('
                    SELECT customer_phone, COUNT(id) as total_orders, IFNULL(SUM(total_amount), 0) as total_spend
                    FROM qfc_orders
                    WHERE store_id = ? AND status != "CANCELLED" AND DATE(created_at) >= ? AND DATE(created_at) <= ?
                    GROUP BY customer_phone
                    ORDER BY total_spend DESC
                ');
                $stmt->execute([$model->storeId, $model->startDate, $model->endDate]);
                return $stmt->fetchAll();
            default:
                throw new \Exception("Invalid report type");
        }
    }
}
