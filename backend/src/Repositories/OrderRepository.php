<?php
namespace App\Repositories;

use App\Database\Database;
use App\Services\NotificationService;
use App\Models\OrderPlacementModel;
use App\Models\OrderQueryModel;
use App\Models\UpdateOrderItemModel;

class OrderRepository {
    private $db;

    public function __construct() {
        $this->db = Database::getConnection();
    }

    public function insertOrder(OrderPlacementModel $model) {
        $stmt = $this->db->prepare('INSERT INTO qfc_orders (store_id, customer_id, total_amount, payment_method, status, notes, pickup_type, pickup_time, payment_screenshot, transaction_id, tax_amount, tax_details, delivery_type, delivery_address) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
        $stmt->execute([$model->storeId, $model->customerId, $model->totalAmount, $model->paymentMethod, $model->status, $model->notes, $model->pickupType, $model->pickupTime, $model->paymentScreenshotUrl, $model->transactionId, $model->taxAmount, $model->taxDetails, $model->deliveryType, $model->deliveryAddress]);
        return $this->db->lastInsertId();
    }

    public function insertOrderItems($orderId, $items) {
        $stmtItem = $this->db->prepare('INSERT INTO qfc_order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)');
        foreach ($items as $item) {
            $stmtItem->execute([$orderId, $item['product_id'], $item['quantity'], $item['price']]);
        }
    }

    public function getOrdersByStore(OrderQueryModel $model) {
        $params = [$model->storeId];
        $query = '
            SELECT o.*, u.phone as customer_phone 
            FROM qfc_orders o 
            JOIN qfc_users u ON o.customer_id = u.id 
            WHERE o.store_id = ?
        ';

        if ($model->status === 'NOT_CLOSED') {
            $query .= " AND o.status NOT IN ('COMPLETED', 'CANCELLED')";
        } else if ($model->status && $model->status !== 'ALL') {
            $query .= " AND o.status = ?";
            $params[] = $model->status;
        }

        if ($model->scheduledOnly) {
            $query .= " AND o.pickup_type = 'SCHEDULED'";
        }

        if ($model->scheduledOnly) {
            $query .= ' ORDER BY o.pickup_time ASC, o.created_at ASC';
        } else {
            $query .= ' ORDER BY o.created_at DESC';
        }

        $query .= ' LIMIT ' . (int)$model->limit . ' OFFSET ' . (int)$model->offset;

        $stmt = $this->db->prepare($query);
        $stmt->execute($params);
        $orders = $stmt->fetchAll();

        if (empty($orders)) return [];

        $orderIds = array_column($orders, 'id');
        $placeholders = str_repeat('?,', count($orderIds) - 1) . '?';
        
        $stmtItems = $this->db->prepare("
            SELECT oi.*, p.name 
            FROM qfc_order_items oi 
            JOIN qfc_products p ON oi.product_id = p.id 
            WHERE oi.order_id IN ($placeholders)
        ");
        $stmtItems->execute($orderIds);
        $allItems = $stmtItems->fetchAll();

        $itemsByOrder = [];
        foreach ($allItems as $item) {
            $itemsByOrder[$item['order_id']][] = $item;
        }

        foreach ($orders as &$order) {
            $order['items'] = $itemsByOrder[$order['id']] ?? [];
        }

        return $orders;
    }

    public function getOrdersCountByStore($storeId, $status = null, $scheduledOnly = false) {
        $params = [$storeId];
        $query = 'SELECT COUNT(*) as count FROM qfc_orders WHERE store_id = ?';

        if ($status === 'NOT_CLOSED') {
            $query .= " AND status NOT IN ('COMPLETED', 'CANCELLED')";
        } else if ($status && $status !== 'ALL') {
            $query .= " AND status = ?";
            $params[] = $status;
        }

        if ($scheduledOnly) {
            $query .= " AND pickup_type = 'SCHEDULED'";
        }

        $stmt = $this->db->prepare($query);
        $stmt->execute($params);
        $row = $stmt->fetch();
        return $row ? (int)$row['count'] : 0;
    }

    public function getOrderCounts($storeId, $scheduledOnly = false) {
        $params = [$storeId];
        $query = '
            SELECT status, COUNT(*) as count 
            FROM qfc_orders 
            WHERE store_id = ? 
        ';
        
        if ($scheduledOnly) {
            $query .= " AND pickup_type = 'SCHEDULED'";
        }
        
        $query .= ' GROUP BY status';

        $stmt = $this->db->prepare($query);
        $stmt->execute($params);
        $counts = $stmt->fetchAll();

        return $counts;
    }

    public function getOrdersByCustomer($customerId, $storeId = null) {
        $params = [$customerId];
        $query = '
            SELECT o.*, s.name as store_name, s.subdomain as store_subdomain
            FROM qfc_orders o 
            JOIN qfc_stores s ON o.store_id = s.id
            WHERE o.customer_id = ?
        ';

        if ($storeId) {
            $query .= ' AND o.store_id = ?';
            $params[] = $storeId;
        }

        $query .= ' ORDER BY o.created_at DESC';

        $stmt = $this->db->prepare($query);
        $stmt->execute($params);
        $orders = $stmt->fetchAll();

        if (empty($orders)) return [];

        $orderIds = array_column($orders, 'id');
        $placeholders = str_repeat('?,', count($orderIds) - 1) . '?';
        
        $stmtItems = $this->db->prepare("
            SELECT oi.*, p.name 
            FROM qfc_order_items oi 
            JOIN qfc_products p ON oi.product_id = p.id 
            WHERE oi.order_id IN ($placeholders)
        ");
        $stmtItems->execute($orderIds);
        $allItems = $stmtItems->fetchAll();

        $itemsByOrder = [];
        foreach ($allItems as $item) {
            $itemsByOrder[$item['order_id']][] = $item;
        }

        foreach ($orders as &$order) {
            $order['items'] = $itemsByOrder[$order['id']] ?? [];
        }

        return $orders;
    }

    public function updateOrderStatus($orderId, $storeId, $status, $cancelReason = null) {
        if ($status === 'CANCELLED' && $cancelReason !== null) {
            $stmt = $this->db->prepare('UPDATE qfc_orders SET status = ?, cancel_reason = ? WHERE id = ? AND store_id = ?');
            $stmt->execute([$status, $cancelReason, $orderId, $storeId]);
        } else {
            $stmt = $this->db->prepare('UPDATE qfc_orders SET status = ? WHERE id = ? AND store_id = ?');
            $stmt->execute([$status, $orderId, $storeId]);
        }

        $stmtUser = $this->db->prepare('SELECT u.phone FROM qfc_orders o JOIN qfc_users u ON o.customer_id = u.id WHERE o.id = ?');
        $stmtUser->execute([$orderId]);
        return $stmtUser->fetch();
    }

    public function getOrderItems($orderId, $storeId) {
        $stmtOrder = $this->db->prepare('SELECT id FROM qfc_orders WHERE id = ? AND store_id = ?');
        $stmtOrder->execute([$orderId, $storeId]);
        if (!$stmtOrder->fetch()) {
            return false;
        }

        $stmt = $this->db->prepare('
            SELECT oi.*, p.name 
            FROM qfc_order_items oi 
            JOIN qfc_products p ON oi.product_id = p.id 
            WHERE oi.order_id = ?
        ');
        $stmt->execute([$orderId]);
        return $stmt->fetchAll();
    }

    public function getOrderByIdForUpdate($orderId, $storeId) {
        $stmtOrder = $this->db->prepare('SELECT id, status FROM qfc_orders WHERE id = ? AND store_id = ? FOR UPDATE');
        $stmtOrder->execute([$orderId, $storeId]);
        return $stmtOrder->fetch();
    }

    public function getExistingOrderItems($orderId) {
        $stmtOldItems = $this->db->prepare('SELECT * FROM qfc_order_items WHERE order_id = ?');
        $stmtOldItems->execute([$orderId]);
        return $stmtOldItems->fetchAll();
    }

    public function updateOrderItem(UpdateOrderItemModel $model) {
        $stmtUpdateItem = $this->db->prepare('UPDATE qfc_order_items SET quantity = ?, price = ? WHERE order_id = ? AND product_id = ?');
        return $stmtUpdateItem->execute([$model->newQty, $model->newPrice, $model->orderId, $model->productId]);
    }

    public function updateOrderTotal($orderId, $totalAmount) {
        $stmtUpdateOrder = $this->db->prepare('UPDATE qfc_orders SET total_amount = ? WHERE id = ?');
        return $stmtUpdateOrder->execute([$totalAmount, $orderId]);
    }
}
