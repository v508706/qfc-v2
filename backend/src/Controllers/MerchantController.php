<?php
namespace App\Controllers;

use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use App\Database\Database;
use Firebase\JWT\JWT;

class MerchantController {
    public function onboard(Request $request, Response $response): Response {
        $user = $request->getAttribute('user');
        $userId = $user->uid;

        $data = $request->getParsedBody();
        $businessName = $data['business_name'] ?? '';
        $email = $data['email'] ?? '';
        $upiId = $data['upi_id'] ?? '';
        $storeName = $data['store_name'] ?? '';
        $subdomain = $data['subdomain'] ?? '';
        $isOpen = isset($data['is_open']) ? (int)$data['is_open'] : 0;

        if (empty($businessName) || empty($storeName) || empty($subdomain)) {
            $response->getBody()->write(json_encode(['error' => 'Business Name, Store Name, and Subdomain are required']));
            return $response->withStatus(400)->withHeader('Content-Type', 'application/json');
        }

        $db = Database::getConnection();

        try {
            $db->beginTransaction();

            // 1. Check if merchant already exists for this user
            $stmt = $db->prepare('SELECT id FROM qfc_merchants WHERE user_id = ?');
            $stmt->execute([$userId]);
            $existingMerchant = $stmt->fetch();

            if ($existingMerchant) {
                $merchantId = $existingMerchant['id'];
            } else {
                // Insert merchant
                $stmt = $db->prepare('INSERT INTO qfc_merchants (user_id, business_name, email, upi_id, status) VALUES (?, ?, ?, ?, "approved")');
                $stmt->execute([$userId, $businessName, $email, $upiId]);
                $merchantId = $db->lastInsertId();
            }

            // 2. Check if store exists for this merchant
            $stmt = $db->prepare('SELECT id FROM qfc_stores WHERE merchant_id = ?');
            $stmt->execute([$merchantId]);
            $existingStore = $stmt->fetch();

            if ($existingStore) {
                $storeId = $existingStore['id'];
                // Update existing store
                $stmt = $db->prepare('UPDATE qfc_stores SET name=?, subdomain=?, is_open=? WHERE id=?');
                $stmt->execute([$storeName, $subdomain, $isOpen, $storeId]);
            } else {
                // Insert store
                $stmt = $db->prepare('INSERT INTO qfc_stores (merchant_id, name, subdomain, is_open) VALUES (?, ?, ?, ?)');
                $stmt->execute([$merchantId, $storeName, $subdomain, $isOpen]);
                $storeId = $db->lastInsertId();
            }

            $db->commit();

            // Generate new token with store_id
            $secretKey = getenv('JWT_SECRET') ?: 'default_secret_key_change_me';
            $payload = [
                'iss' => 'qfc',
                'iat' => time(),
                'exp' => time() + (86400 * 30),
                'uid' => $userId,
                'role' => $user->role,
                'merchant_id' => $merchantId,
                'store_id' => $storeId
            ];
            $jwt = JWT::encode($payload, $secretKey, 'HS256');

            $response->getBody()->write(json_encode([
                'message' => 'Onboarding successful',
                'token' => $jwt,
                'store_id' => $storeId
            ]));
            return $response->withStatus(201)->withHeader('Content-Type', 'application/json');

        } catch (\Exception $e) {
            $db->rollBack();
            $response->getBody()->write(json_encode(['error' => 'Onboarding failed: ' . $e->getMessage()]));
            return $response->withStatus(500)->withHeader('Content-Type', 'application/json');
        }
    }

    public function getSettings(Request $request, Response $response): Response {
        $user = $request->getAttribute('user');
        if (empty($user->store_id) || empty($user->merchant_id)) return $response->withStatus(403);

        $db = Database::getConnection();
        $stmt = $db->prepare('
            SELECT s.name as store_name, s.is_open, s.accepts_cod, s.accepts_upi, s.auto_accept_orders, s.accepts_scheduled_orders, s.accepts_delivery, s.schedule_buffer_hours, s.schedule_max_days, s.opening_time, s.closing_time, s.tax_slabs, s.max_open_orders, s.browser_notifications, s.address, s.city, s.pincode, m.business_name, m.upi_id 
            FROM qfc_stores s 
            JOIN qfc_merchants m ON s.merchant_id = m.id 
            WHERE s.id = ? AND m.id = ?
        ');
        $stmt->execute([$user->store_id, $user->merchant_id]);
        $settings = $stmt->fetch();
        if ($settings && isset($settings['tax_slabs'])) {
            $settings['tax_slabs'] = json_decode($settings['tax_slabs'], true);
        }

        $response->getBody()->write(json_encode($settings));
        return $response->withHeader('Content-Type', 'application/json');
    }

    public function updateSettings(Request $request, Response $response): Response {
        $user = $request->getAttribute('user');
        if (empty($user->store_id) || empty($user->merchant_id)) return $response->withStatus(403);

        $data = $request->getParsedBody();
        $storeName = $data['store_name'] ?? '';
        $businessName = $data['business_name'] ?? '';
        $upiId = $data['upi_id'] ?? '';
        $isOpen = isset($data['is_open']) ? (int)$data['is_open'] : 0;
        $acceptsCod = isset($data['accepts_cod']) ? (int)$data['accepts_cod'] : 1;
        $acceptsUpi = isset($data['accepts_upi']) ? (int)$data['accepts_upi'] : 1;
        $autoAccept = isset($data['auto_accept_orders']) ? (int)$data['auto_accept_orders'] : 0;
        $acceptsScheduled = isset($data['accepts_scheduled_orders']) ? (int)$data['accepts_scheduled_orders'] : 0;
        $bufferHours = isset($data['schedule_buffer_hours']) ? (float)$data['schedule_buffer_hours'] : 2.0;
        $maxDays = isset($data['schedule_max_days']) ? (int)$data['schedule_max_days'] : 7;
        $openingTime = $data['opening_time'] ?? '09:00:00';
        $closingTime = $data['closing_time'] ?? '21:00:00';
        $taxSlabs = isset($data['tax_slabs']) ? json_encode($data['tax_slabs']) : null;
        $maxOpenOrders = isset($data['max_open_orders']) ? (int)$data['max_open_orders'] : 0;
        $acceptsDelivery = isset($data['accepts_delivery']) ? (int)$data['accepts_delivery'] : 0;
        $browserNotifications = isset($data['browser_notifications']) ? (int)$data['browser_notifications'] : 1;
        $address = $data['address'] ?? null;
        $city = $data['city'] ?? null;
        $pincode = $data['pincode'] ?? null;

        if ($acceptsUpi === 1 && empty(trim($upiId))) {
            $response->getBody()->write(json_encode(['error' => 'UPI ID is required to accept UPI payments']));
            return $response->withStatus(400)->withHeader('Content-Type', 'application/json');
        }

        $db = Database::getConnection();
        
        try {
            $db->beginTransaction();
            
            $stmtM = $db->prepare('UPDATE qfc_merchants SET business_name = ?, upi_id = ? WHERE id = ?');
            $stmtM->execute([$businessName, $upiId, $user->merchant_id]);

            $stmtS = $db->prepare('UPDATE qfc_stores SET name = ?, is_open = ?, accepts_cod = ?, accepts_upi = ?, auto_accept_orders = ?, accepts_scheduled_orders = ?, accepts_delivery = ?, schedule_buffer_hours = ?, schedule_max_days = ?, opening_time = ?, closing_time = ?, tax_slabs = ?, max_open_orders = ?, browser_notifications = ?, address = ?, city = ?, pincode = ? WHERE id = ?');
            $stmtS->execute([$storeName, $isOpen, $acceptsCod, $acceptsUpi, $autoAccept, $acceptsScheduled, $acceptsDelivery, $bufferHours, $maxDays, $openingTime, $closingTime, $taxSlabs, $maxOpenOrders, $browserNotifications, $address, $city, $pincode, $user->store_id]);

            $db->commit();
            $response->getBody()->write(json_encode(['message' => 'Settings updated successfully']));
            return $response->withHeader('Content-Type', 'application/json');
        } catch (\Exception $e) {
            $db->rollBack();
            $response->getBody()->write(json_encode(['error' => 'Update failed']));
            return $response->withStatus(500)->withHeader('Content-Type', 'application/json');
        }
    }
}
