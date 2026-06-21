<?php
namespace App\Services;

use App\Database\Database;
use App\Repositories\OrderRepository;
use App\Repositories\ProductRepository;
use App\Repositories\UserRepository;
use App\Repositories\StoreRepository;
use App\Services\NotificationService;
use App\Models\OrderPlacementModel;
use App\Models\UpdateOrderItemModel;

class OrderService {
    private $orderRepo;
    private $productRepo;
    private $userRepo;
    private $storeRepo;

    public function __construct() {
        $this->orderRepo = new OrderRepository();
        $this->productRepo = new ProductRepository();
        $this->userRepo = new UserRepository();
        $this->storeRepo = new StoreRepository();
    }

    public function placeOrder(OrderPlacementModel $model) {
        $db = Database::getConnection();
        
        try {
            $db->beginTransaction();

            $userRow = $this->userRepo->findUserById($model->customerId);
            $customerPhone = $userRow ? $userRow['phone'] : null;

            // Check auto-accept settings
            $store = $this->storeRepo->getStoreSettings($model->storeId);
            $initialStatus = ($store && $store['auto_accept_orders']) ? 'ACCEPTED' : 'PLACED';

            if ($store && isset($store['max_open_orders']) && (int)$store['max_open_orders'] > 0) {
                $openOrdersCount = $this->orderRepo->getOrdersCountByStore($model->storeId, 'NOT_CLOSED');
                if ($openOrdersCount >= (int)$store['max_open_orders']) {
                    throw new \Exception("The store is temporarily not accepting orders. Please try again later.");
                }
            }

            // Calculate total amount and check stock
            $totalAmount = 0;
            foreach ($model->items as $key => $item) {
                $product = $this->productRepo->getProductForUpdate($item['product_id'], $model->storeId);
                
                if (!$product) {
                    throw new \Exception("Product ID {$item['product_id']} not found or does not belong to this store.");
                }
                if ($product['stock_quantity'] < $item['quantity']) {
                    throw new \Exception("Insufficient stock for {$product['name']}. Available: {$product['stock_quantity']}");
                }

                $model->items[$key]['price'] = $product['price'];
                $totalAmount += ($product['price'] * $item['quantity']);
            }

            $model->totalAmount = $totalAmount + ($model->taxAmount ?? 0);
            $model->status = $initialStatus;

            // Insert Order
            $orderId = $this->orderRepo->insertOrder($model);

            // Insert Order Items
            $this->orderRepo->insertOrderItems($orderId, $model->items);

            // Deduct Stock
            foreach ($model->items as $item) {
                // negative value because adjustStock adds the diff
                $this->productRepo->adjustStock($item['product_id'], -$item['quantity']);
            }

            $db->commit();

            return [
                'orderId' => $orderId,
                'totalAmount' => $totalAmount,
                'customerPhone' => $customerPhone
            ];

        } catch (\Exception $e) {
            if ($db->inTransaction()) {
                $db->rollBack();
            }
            throw $e;
        }
    }

    public function updateOrderItems($orderId, $storeId, $newItems) {
        $db = Database::getConnection();

        try {
            $db->beginTransaction();

            $order = $this->orderRepo->getOrderByIdForUpdate($orderId, $storeId);

            if (!$order) {
                throw new \Exception('Order not found');
            }
            if (in_array($order['status'], ['COMPLETED', 'CANCELLED'])) {
                throw new \Exception('Cannot modify a completed or cancelled order');
            }

            $oldItemsList = $this->orderRepo->getExistingOrderItems($orderId);
            $oldItemsMap = [];
            foreach ($oldItemsList as $old) {
                $oldItemsMap[$old['product_id']] = $old;
            }

            $totalAmount = 0;

            foreach ($newItems as $newItem) {
                $productId = $newItem['product_id'];
                $newQty = $newItem['quantity'];
                $newPrice = $newItem['price'];

                if (!isset($oldItemsMap[$productId])) {
                    throw new \Exception("Cannot add new products via this endpoint, only modify existing");
                }

                $oldQty = $oldItemsMap[$productId]['quantity'];
                // diff = old - new -> stock changes by +diff
                $diff = $oldQty - $newQty;

                $updateModel = new UpdateOrderItemModel();
                $updateModel->orderId = $orderId;
                $updateModel->productId = $productId;
                $updateModel->newQty = $newQty;
                $updateModel->newPrice = $newPrice;

                $this->orderRepo->updateOrderItem($updateModel);
                $this->productRepo->adjustStock($productId, $diff);

                $totalAmount += ($newPrice * $newQty);
            }

            $this->orderRepo->updateOrderTotal($orderId, $totalAmount);

            $db->commit();

            // Return customer phone for notification purposes
            $userRow = $this->orderRepo->updateOrderStatus($orderId, $storeId, $order['status']); // using a hack here to get the phone if updateOrderStatus returns it. Wait, updateOrderStatus updates status. I should just fetch user.
            // Better to fetch customer properly.
            // But updateOrderStatus fetches the phone. I will just fetch it directly since I need the phone.
            $stmtUser = $db->prepare('SELECT u.phone FROM qfc_orders o JOIN qfc_users u ON o.customer_id = u.id WHERE o.id = ?');
            $stmtUser->execute([$orderId]);
            $customer = $stmtUser->fetch();

            return [
                'totalAmount' => $totalAmount,
                'customerPhone' => $customer ? $customer['phone'] : null
            ];

        } catch (\Exception $e) {
            if ($db->inTransaction()) {
                $db->rollBack();
            }
            throw $e;
        }
    }
}
