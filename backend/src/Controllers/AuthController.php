<?php
namespace App\Controllers;

use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use App\Repositories\UserRepository;
use Firebase\JWT\JWT;
use App\Database\Database;
use Gregwar\Captcha\CaptchaBuilder;

class AuthController {
    
    public function generateCaptcha(Request $request, Response $response): Response {
        $builder = new CaptchaBuilder;
        $builder->build();
        
        $db = Database::getConnection();
        
        // Cleanup old captchas
        if (rand(1, 100) <= 5) {
            $db->query("DELETE FROM qfc_captchas WHERE created_at < DATE_SUB(NOW(), INTERVAL 15 MINUTE)");
        }
        
        $token = bin2hex(random_bytes(32));
        $phrase = $builder->getPhrase();
        
        $stmt = $db->prepare('INSERT INTO qfc_captchas (token, phrase, created_at) VALUES (?, ?, NOW())');
        $stmt->execute([$token, $phrase]);
        
        $response->getBody()->write(json_encode([
            'captcha_id' => $token,
            'image' => $builder->inline()
        ]));
        return $response->withHeader('Content-Type', 'application/json');
    }
    
    public function requestOtp(Request $request, Response $response): Response {
        $data = $request->getParsedBody();
        $phone = $data['phone'] ?? '';
        $role = $data['role'] ?? 'customer';

        if ($role !== 'customer') {
            $response->getBody()->write(json_encode(['error' => 'OTP login is only available for customers']));
            return $response->withStatus(403)->withHeader('Content-Type', 'application/json');
        }

        if (empty($phone)) {
            $response->getBody()->write(json_encode(['error' => 'Phone is required']));
            return $response->withStatus(400)->withHeader('Content-Type', 'application/json');
        }

        $db = Database::getConnection();

        // OTP Captcha Logic
        $stmt = $db->prepare('SELECT request_time FROM qfc_otp_requests WHERE phone = ? ORDER BY request_time DESC LIMIT 1');
        $stmt->execute([$phone]);
        $lastRequest = $stmt->fetch();

        if ($lastRequest && strtotime($lastRequest['request_time']) > (time() - 10)) {
            // Requires Captcha
            $captchaId = $data['captcha_id'] ?? '';
            $captcha = $data['captcha'] ?? '';
            
            if (empty($captchaId) || empty($captcha)) {
                $response->getBody()->write(json_encode(['error' => 'Please complete the captcha', 'require_captcha' => true]));
                return $response->withStatus(429)->withHeader('Content-Type', 'application/json');
            }
            
            // Verify Captcha
            $stmt = $db->prepare('SELECT phrase FROM qfc_captchas WHERE token = ?');
            $stmt->execute([$captchaId]);
            $validPhrase = $stmt->fetchColumn();
            
            if (!$validPhrase || strtolower($validPhrase) !== strtolower($captcha)) {
                $response->getBody()->write(json_encode(['error' => 'Invalid captcha. Please try again.', 'require_captcha' => true]));
                return $response->withStatus(400)->withHeader('Content-Type', 'application/json');
            }
            
            // Delete used captcha
            $stmt = $db->prepare('DELETE FROM qfc_captchas WHERE token = ?');
            $stmt->execute([$captchaId]);
        }

        // Log request
        $stmt = $db->prepare('INSERT INTO qfc_otp_requests (phone, request_time) VALUES (?, NOW())');
        $stmt->execute([$phone]);

        // Mock OTP generation
        $mockOtp = '123456';
        
        // In a real app, we would store this OTP in a cache/DB with an expiration
        // and send it via SMS API. Here we just return it for testing.
        
        $response->getBody()->write(json_encode([
            'message' => 'OTP sent successfully',
            'mock_otp' => $mockOtp // For testing only
        ]));
        return $response->withHeader('Content-Type', 'application/json');
    }

    public function verifyOtp(Request $request, Response $response): Response {
        $data = $request->getParsedBody();
        $phone = $data['phone'] ?? '';
        $otp = $data['otp'] ?? '';
        $role = $data['role'] ?? 'customer';
        
        if ($role !== 'customer') {
            $response->getBody()->write(json_encode(['error' => 'OTP login is only available for customers']));
            return $response->withStatus(403)->withHeader('Content-Type', 'application/json');
        }

        if (empty($phone) || empty($otp)) {
            $response->getBody()->write(json_encode(['error' => 'Phone and OTP are required']));
            return $response->withStatus(400)->withHeader('Content-Type', 'application/json');
        }

        // Mock OTP Validation
        if ($otp !== '123456') {
            $response->getBody()->write(json_encode(['error' => 'Invalid OTP']));
            return $response->withStatus(401)->withHeader('Content-Type', 'application/json');
        }

        $repo = new UserRepository();
        $user = $repo->findByPhoneAndRole($phone, $role);

        // Auto-provision user if they don't exist
        if (!$user) {
            $user = $repo->createUser($phone, $role);
        }

        $secretKey = $_ENV['JWT_SECRET'] ?? 'default_secret_key_change_me';
        $payload = [
            'iss' => 'qfc',
            'iat' => time(),
            'exp' => time() + (86400 * 30), // 30 days session
            'uid' => $user['id'],
            'role' => $user['role']
        ];

        // Check if merchant has a store
        $hasStore = false;
        $storeRole = null;
        
        if ($user['role'] === 'merchant') {
            $access = $repo->getUserStoreAccess($user['id']);
            if ($access) {
                if ($access['merchant_status'] === 'suspended') {
                    $response->getBody()->write(json_encode(['error' => 'Account suspended']));
                    return $response->withStatus(403)->withHeader('Content-Type', 'application/json');
                }
                if (isset($access['merchant_id'])) {
                    $payload['merchant_id'] = $access['merchant_id'];
                }
                if (!empty($access['store_id'])) {
                    $payload['store_id'] = $access['store_id'];
                    $payload['store_role'] = $access['store_role'];
                    $storeRole = $access['store_role'];
                    $hasStore = true;
                }
            }
        }

        $jwt = JWT::encode($payload, $secretKey, 'HS256');

        $response->getBody()->write(json_encode([
            'token' => $jwt,
            'user' => $user,
            'has_store' => $hasStore,
            'store_role' => $storeRole,
            'store_id' => $payload['store_id'] ?? null,
            'merchant_id' => $payload['merchant_id'] ?? null
        ]));
        return $response->withHeader('Content-Type', 'application/json');
    }

    public function devLogin(Request $request, Response $response): Response {
        // ONLY FOR DEVELOPMENT
        $data = $request->getParsedBody();
        $phone = $data['phone'] ?? '';
        $role = $data['role'] ?? 'merchant';
        
        $repo = new UserRepository();
        $user = $repo->findByPhoneAndRole($phone, $role);

        if (!$user) {
            $user = $repo->createUser($phone, $role);
        }

        $secretKey = $_ENV['JWT_SECRET'] ?? 'default_secret_key_change_me';
        $payload = [
            'iss' => 'qfc',
            'iat' => time(),
            'exp' => time() + (86400 * 30),
            'uid' => $user['id'],
            'role' => $user['role']
        ];

        $hasStore = false;
        $storeRole = null;
        if ($user['role'] === 'merchant') {
            $access = $repo->getUserStoreAccess($user['id']);
            if ($access) {
                if ($access['merchant_status'] === 'suspended') {
                    $response->getBody()->write(json_encode(['error' => 'Account suspended']));
                    return $response->withStatus(403)->withHeader('Content-Type', 'application/json');
                }
                if (isset($access['merchant_id'])) {
                    $payload['merchant_id'] = $access['merchant_id'];
                }
                if (!empty($access['store_id'])) {
                    $payload['store_id'] = $access['store_id'];
                    $payload['store_role'] = $access['store_role'];
                    $storeRole = $access['store_role'];
                    $hasStore = true;
                }
            }
        }

        $jwt = JWT::encode($payload, $secretKey, 'HS256');

        $response->getBody()->write(json_encode([
            'token' => $jwt,
            'user' => $user,
            'has_store' => $hasStore,
            'store_role' => $storeRole,
            'store_id' => $payload['store_id'] ?? null,
            'merchant_id' => $payload['merchant_id'] ?? null
        ]));
        return $response->withHeader('Content-Type', 'application/json');
    }

    public function signup(Request $request, Response $response): Response {
        $data = $request->getParsedBody();
        $phone = $data['phone'] ?? '';
        $password = $data['password'] ?? '';
        $name = $data['name'] ?? '';
        $role = $data['role'] ?? 'customer';
        
        if (empty($phone) || empty($password) || empty($name)) {
            $response->getBody()->write(json_encode(['error' => 'Name, phone, and password are required']));
            return $response->withStatus(400)->withHeader('Content-Type', 'application/json');
        }
        
        if (!preg_match('/^\d{10}$/', $phone)) {
            $response->getBody()->write(json_encode(['error' => 'Phone number must be exactly 10 digits']));
            return $response->withStatus(400)->withHeader('Content-Type', 'application/json');
        }

        $repo = new UserRepository();
        $existing = $repo->findByPhone($phone);
        if ($existing) {
            $response->getBody()->write(json_encode(['error' => 'Phone number already registered']));
            return $response->withStatus(400)->withHeader('Content-Type', 'application/json');
        }

        $user = $repo->createUserWithPassword($phone, $password, $name, $role);

        $secretKey = $_ENV['JWT_SECRET'] ?? 'default_secret_key_change_me';
        $payload = [
            'iss' => 'qfc',
            'iat' => time(),
            'exp' => time() + (86400 * 30),
            'uid' => $user['id'],
            'role' => $user['role']
        ];

        $jwt = JWT::encode($payload, $secretKey, 'HS256');

        $response->getBody()->write(json_encode([
            'token' => $jwt,
            'user' => [
                'id' => $user['id'],
                'phone' => $user['phone'],
                'role' => $user['role'],
                'name' => $user['name']
            ],
            'has_store' => false,
            'store_role' => null
        ]));
        return $response->withHeader('Content-Type', 'application/json');
    }

    public function loginPassword(Request $request, Response $response): Response {
        $data = $request->getParsedBody();
        $phone = $data['phone'] ?? '';
        $password = $data['password'] ?? '';
        
        if (empty($phone) || empty($password)) {
            $response->getBody()->write(json_encode(['error' => 'Phone and password are required']));
            return $response->withStatus(400)->withHeader('Content-Type', 'application/json');
        }

        $role = $data['role'] ?? null;
        
        $repo = new UserRepository();
        
        if ($role) {
            $user = $repo->findByPhoneAndRole($phone, $role);
        } else {
            // Priority to non-customer accounts for the merchant/admin portal
            $user = $repo->findByPhoneExcludingCustomer($phone);
            if (!$user) {
                $user = $repo->findByPhone($phone);
            }
        }

        if (!$user || !password_verify($password, $user['password_hash'])) {
            $response->getBody()->write(json_encode(['error' => 'Invalid phone or password']));
            return $response->withStatus(401)->withHeader('Content-Type', 'application/json');
        }

        $secretKey = $_ENV['JWT_SECRET'] ?? 'default_secret_key_change_me';
        $payload = [
            'iss' => 'qfc',
            'iat' => time(),
            'exp' => time() + (86400 * 30),
            'uid' => $user['id'],
            'role' => $user['role']
        ];

        $hasStore = false;
        $storeRole = null;
        if ($user['role'] === 'merchant') {
            $access = $repo->getUserStoreAccess($user['id']);
            if ($access) {
                if ($access['merchant_status'] === 'suspended') {
                    $response->getBody()->write(json_encode(['error' => 'Account suspended']));
                    return $response->withStatus(403)->withHeader('Content-Type', 'application/json');
                }
                if (isset($access['merchant_id'])) {
                    $payload['merchant_id'] = $access['merchant_id'];
                }
                if (!empty($access['store_id'])) {
                    $payload['store_id'] = $access['store_id'];
                    $payload['store_role'] = $access['store_role'];
                    $storeRole = $access['store_role'];
                    $hasStore = true;
                }
            }
        }

        $jwt = JWT::encode($payload, $secretKey, 'HS256');

        $response->getBody()->write(json_encode([
            'token' => $jwt,
            'user' => [
                'id' => $user['id'],
                'phone' => $user['phone'],
                'role' => $user['role'],
                'name' => $user['name']
            ],
            'has_store' => $hasStore,
            'store_role' => $storeRole,
            'store_id' => $payload['store_id'] ?? null,
            'merchant_id' => $payload['merchant_id'] ?? null,
            'store_id' => $payload['store_id'] ?? null,
            'merchant_id' => $payload['merchant_id'] ?? null
        ]));
        return $response->withHeader('Content-Type', 'application/json');
    }
}
