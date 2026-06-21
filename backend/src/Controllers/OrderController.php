<?php
namespace App\Controllers;

use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use App\Services\OrderService;
use App\Services\NotificationService;
use App\Models\OrderPlacementModel;
use App\Models\OrderQueryModel;
use App\Models\CustomerNotificationModel;
use App\Repositories\OrderRepository;

class OrderController {
    public function place(Request $request, Response $response): Response {
        $data = $request->getParsedBody();
        
        $model = new OrderPlacementModel();
        $model->storeId = $data['store_id'] ?? 1;
        $model->items = $data['items'] ?? []; // Array of {product_id, quantity, price}
        $model->paymentMethod = $data['payment_method'] ?? 'COD';
        $model->notes = $data['notes'] ?? null;
        $model->pickupType = $data['pickup_type'] ?? 'ASAP';
        $model->pickupTime = $data['pickup_time'] ?? null;
        $model->transactionId = $data['transaction_id'] ?? null;
        $model->taxAmount = $data['tax_amount'] ?? 0;
        $model->taxDetails = isset($data['tax_details']) ? json_encode($data['tax_details']) : null;
        $model->deliveryType = $data['delivery_type'] ?? 'PICKUP';
        $model->deliveryAddress = $data['delivery_address'] ?? null;
        $paymentScreenshotBase64 = $data['payment_screenshot'] ?? null;
        $model->paymentScreenshotUrl = null;
        
        $user = $request->getAttribute('user');
        $model->customerId = $user->uid;

        if ($model->paymentMethod === 'UPI') {
            if (empty($paymentScreenshotBase64)) {
                $response->getBody()->write(json_encode(['error' => 'Payment screenshot is required for UPI payments']));
                return $response->withStatus(400)->withHeader('Content-Type', 'application/json');
            }

            // Decode and save base64 image
            if (preg_match('/^data:image\/(\w+);base64,/', $paymentScreenshotBase64, $type)) {
                $paymentScreenshotBase64 = substr($paymentScreenshotBase64, strpos($paymentScreenshotBase64, ',') + 1);
                $type = strtolower($type[1]); // jpg, png, gif
            
                if (!in_array($type, [ 'jpg', 'jpeg', 'gif', 'png' ])) {
                    throw new \Exception('invalid image type');
                }
                $paymentScreenshotBase64 = str_replace(' ', '+', $paymentScreenshotBase64);
                $paymentScreenshotBase64 = base64_decode($paymentScreenshotBase64);
            
                if ($paymentScreenshotBase64 === false) {
                    throw new \Exception('base64_decode failed');
                }
            } else {
                throw new \Exception('did not match data URI with image data');
            }

            $filename = uniqid('screenshot_') . '.jpg';
            $filepath = __DIR__ . '/../../public/uploads/screenshots/' . $filename;
            
            // Image compression using GD
            $im = @imagecreatefromstring($paymentScreenshotBase64);
            if ($im !== false) {
                $width = imagesx($im);
                $height = imagesy($im);
                $maxDim = 800;
                
                if ($width > $maxDim || $height > $maxDim) {
                    $ratio = min($maxDim / $width, $maxDim / $height);
                    $newWidth = (int)($width * $ratio);
                    $newHeight = (int)($height * $ratio);
                    $newIm = imagecreatetruecolor($newWidth, $newHeight);
                    // Preserve transparency if it was PNG (though we save as JPEG, good to have white bg instead of black)
                    $bg = imagecolorallocate($newIm, 255, 255, 255);
                    imagefill($newIm, 0, 0, $bg);
                    imagecopyresampled($newIm, $im, 0, 0, 0, 0, $newWidth, $newHeight, $width, $height);
                    imagefilter($newIm, IMG_FILTER_GRAYSCALE); // Convert to B&W to save space
                    imagejpeg($newIm, $filepath, 60); // 60 quality JPEG
                    imagedestroy($newIm);
                } else {
                    // Just convert to JPEG with 60 quality if it's already small
                    $bgIm = imagecreatetruecolor($width, $height);
                    $bg = imagecolorallocate($bgIm, 255, 255, 255);
                    imagefill($bgIm, 0, 0, $bg);
                    imagecopy($bgIm, $im, 0, 0, 0, 0, $width, $height);
                    imagefilter($bgIm, IMG_FILTER_GRAYSCALE); // Convert to B&W to save space
                    imagejpeg($bgIm, $filepath, 60);
                    imagedestroy($bgIm);
                }
                imagedestroy($im);
            } else {
                // Fallback if GD fails to parse image for some reason
                file_put_contents($filepath, $paymentScreenshotBase64);
            }

            $model->paymentScreenshotUrl = '/uploads/screenshots/' . $filename;
        }

        if (empty($model->items)) {
            $response->getBody()->write(json_encode(['error' => 'Items are required']));
            return $response->withStatus(400)->withHeader('Content-Type', 'application/json');
        }

        $service = new OrderService();
        
        try {
            $result = $service->placeOrder($model);
            $orderId = $result['orderId'];
            $totalAmount = $result['totalAmount'];
            $customerPhone = $result['customerPhone'];
            
            // Notifications
            try {
                if ($customerPhone) {
                    $notifModel = new CustomerNotificationModel();
                    $notifModel->storeId = $model->storeId;
                    $notifModel->customerPhone = $customerPhone;
                    $notifModel->title = "Order Placed";
                    $notifModel->message = "Your order #$orderId has been placed. Amount: ₹$totalAmount";
                    NotificationService::sendToCustomer($notifModel);
                }
                NotificationService::sendToMerchant($model->storeId, "New Order", "You received a new order #$orderId. Amount: ₹$totalAmount");
            } catch (\Exception $notifE) {
                // Ignore notification errors
            }

            // Save new delivery address
            if ($model->deliveryType === 'DELIVERY' && !empty($model->deliveryAddress)) {
                try {
                    $db = \App\Database\Database::getConnection();
                    $stmt = $db->prepare('SELECT id FROM qfc_user_addresses WHERE user_id = ? AND address = ?');
                    $stmt->execute([$user->uid, $model->deliveryAddress]);
                    if (!$stmt->fetch()) {
                        $ins = $db->prepare('INSERT INTO qfc_user_addresses (user_id, address) VALUES (?, ?)');
                        $ins->execute([$user->uid, $model->deliveryAddress]);
                    }
                } catch (\Exception $e) {}
            }

            $response->getBody()->write(json_encode(['id' => $orderId, 'message' => 'Order placed successfully']));
            return $response->withStatus(201)->withHeader('Content-Type', 'application/json');

        } catch (\Exception $e) {
            $response->getBody()->write(json_encode(['error' => 'Failed to place order: ' . $e->getMessage()]));
            return $response->withStatus(500)->withHeader('Content-Type', 'application/json');
        }
    }

    public function index(Request $request, Response $response): Response {
        $user = $request->getAttribute('user');
        if (empty($user->store_id)) return $response->withStatus(403);
        
        $params = $request->getQueryParams();
        
        $queryModel = new OrderQueryModel();
        $queryModel->storeId = $user->store_id;
        $page = isset($params['page']) ? max(1, (int)$params['page']) : 1;
        $queryModel->limit = isset($params['limit']) ? max(1, (int)$params['limit']) : 20;
        $queryModel->offset = ($page - 1) * $queryModel->limit;
        
        // Default to NOT_CLOSED if status is not provided
        $queryModel->status = $params['status'] ?? 'NOT_CLOSED';
        $queryModel->scheduledOnly = isset($params['scheduled_only']) ? (bool)$params['scheduled_only'] : false;

        $repo = new OrderRepository();
        $orders = $repo->getOrdersByStore($queryModel);
        $total = $repo->getOrdersCountByStore($queryModel->storeId, $queryModel->status, $queryModel->scheduledOnly);
        
        $response->getBody()->write(json_encode([
            'data' => $orders,
            'meta' => [
                'current_page' => $page,
                'per_page' => $queryModel->limit,
                'total' => $total,
                'last_page' => ceil($total / $queryModel->limit)
            ]
        ]));
        return $response->withHeader('Content-Type', 'application/json');
    }

    public function counts(Request $request, Response $response): Response {
        $user = $request->getAttribute('user');
        if (empty($user->store_id)) return $response->withStatus(403);
        $storeId = $user->store_id;

        $params = $request->getQueryParams();
        $scheduledOnly = isset($params['scheduled_only']) ? (bool)$params['scheduled_only'] : false;

        $repo = new OrderRepository();
        $counts = $repo->getOrderCounts($storeId, $scheduledOnly);

        // Format to map e.g. ["PLACED" => 5]
        $formatted = [];
        $totalAll = 0;
        foreach ($counts as $c) {
            $formatted[$c['status']] = (int)$c['count'];
            $totalAll += (int)$c['count'];
        }
        $formatted['ALL'] = $totalAll;

        $response->getBody()->write(json_encode($formatted));
        return $response->withHeader('Content-Type', 'application/json');
    }

    public function updateStatus(Request $request, Response $response, array $args): Response {
        $user = $request->getAttribute('user');
        if (empty($user->store_id)) return $response->withStatus(403);
        $storeId = $user->store_id;

        $id = $args['id'];
        $data = $request->getParsedBody();
        $status = $data['status'] ?? '';
        $cancelReason = $data['cancel_reason'] ?? null;

        if (empty($status)) {
            $response->getBody()->write(json_encode(['error' => 'Status is required']));
            return $response->withStatus(400)->withHeader('Content-Type', 'application/json');
        }

        $repo = new OrderRepository();
        $customer = $repo->updateOrderStatus($id, $storeId, $status, $cancelReason);
        if ($customer) {
            $notifModel = new CustomerNotificationModel();
            $notifModel->storeId = $storeId;
            $notifModel->customerPhone = $customer['phone'];
            $notifModel->title = "Order Status Update";
            $notifModel->message = "Your order #$id is now $status";
            NotificationService::sendToCustomer($notifModel);
        }
        
        $response->getBody()->write(json_encode([
            'message' => 'Order status updated'
        ]));
        return $response->withHeader('Content-Type', 'application/json');
    }

    public function getItems(Request $request, Response $response, array $args): Response {
        $user = $request->getAttribute('user');
        if (empty($user->store_id)) return $response->withStatus(403);

        $orderId = $args['id'];
        $repo = new OrderRepository();
        $items = $repo->getOrderItems($orderId, $user->store_id);

        if ($items === false) {
            return $response->withStatus(404);
        }

        $response->getBody()->write(json_encode($items));
        return $response->withHeader('Content-Type', 'application/json');
    }

    public function updateItems(Request $request, Response $response, array $args): Response {
        $user = $request->getAttribute('user');
        if (empty($user->store_id)) return $response->withStatus(403);

        $orderId = $args['id'];
        $data = $request->getParsedBody();
        $newItems = $data['items'] ?? [];

        if (empty($newItems)) {
            $response->getBody()->write(json_encode(['error' => 'Items are required']));
            return $response->withStatus(400)->withHeader('Content-Type', 'application/json');
        }

        try {
            $service = new OrderService();
            $result = $service->updateOrderItems($orderId, $user->store_id, $newItems);
            
            $totalAmount = $result['totalAmount'];
            $customerPhone = $result['customerPhone'];
            
            // Trigger Notification
            if ($customerPhone) {
                $notifModel = new CustomerNotificationModel();
                $notifModel->storeId = $user->store_id;
                $notifModel->customerPhone = $customerPhone;
                $notifModel->title = "Order Modified";
                $notifModel->message = "Your order #$orderId has been modified. New total: ₹$totalAmount";
                NotificationService::sendToCustomer($notifModel);
            }

            $response->getBody()->write(json_encode(['message' => 'Order updated successfully', 'total_amount' => $totalAmount]));
            return $response->withHeader('Content-Type', 'application/json');

        } catch (\Exception $e) {
            $response->getBody()->write(json_encode(['error' => 'Update failed: ' . $e->getMessage()]));
            return $response->withStatus(500)->withHeader('Content-Type', 'application/json');
        }
    }

    public function customerOrders(Request $request, Response $response): Response {
        $user = $request->getAttribute('user');
        if (empty($user->uid)) return $response->withStatus(403);
        $customerId = $user->uid;
        
        $storeId = $request->getQueryParams()['store_id'] ?? null;

        $repo = new OrderRepository();
        $orders = $repo->getOrdersByCustomer($customerId, $storeId);
        
        // Optionally fetch items for each order or just return basic order data
        // For simplicity, let's just return the orders. 
        // The frontend can display order ID, total, status, and date.
        
        $response->getBody()->write(json_encode($orders));
        return $response->withHeader('Content-Type', 'application/json');
    }
}
