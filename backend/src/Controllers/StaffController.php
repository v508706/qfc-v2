<?php
namespace App\Controllers;

use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use App\Database\Database;

class StaffController {
    public function index(Request $request, Response $response): Response {
        $user = $request->getAttribute('user');
        if (empty($user->store_id) || ($user->store_role ?? 'owner') !== 'owner') {
            return $response->withStatus(403);
        }

        $db = Database::getConnection();
        $stmt = $db->prepare('
            SELECT ss.id, ss.store_role, ss.created_at, u.phone 
            FROM qfc_store_staff ss 
            JOIN qfc_users u ON ss.user_id = u.id 
            WHERE ss.store_id = ?
        ');
        $stmt->execute([$user->store_id]);
        $staff = $stmt->fetchAll();

        $response->getBody()->write(json_encode($staff));
        return $response->withHeader('Content-Type', 'application/json');
    }

    public function add(Request $request, Response $response): Response {
        $user = $request->getAttribute('user');
        if (empty($user->store_id) || ($user->store_role ?? 'owner') !== 'owner') {
            return $response->withStatus(403);
        }

        $data = $request->getParsedBody();
        $phone = $data['phone'] ?? '';
        $role = $data['role'] ?? 'staff';

        if (empty($phone) || !in_array($role, ['manager', 'staff'])) {
            $response->getBody()->write(json_encode(['error' => 'Valid phone and role are required']));
            return $response->withStatus(400)->withHeader('Content-Type', 'application/json');
        }

        $db = Database::getConnection();
        
        try {
            $db->beginTransaction();

            // Find or create user
            $stmt = $db->prepare('SELECT id FROM qfc_users WHERE phone = ?');
            $stmt->execute([$phone]);
            $targetUser = $stmt->fetch();
            
            if (!$targetUser) {
                // If no password provided, default to 123456
                $passwordValue = !empty($data['password']) ? $data['password'] : '123456';
                $passwordHash = password_hash($passwordValue, PASSWORD_DEFAULT);
                // Provision user as merchant role so they can login via merchant portal
                $stmt = $db->prepare('INSERT INTO qfc_users (phone, role, password_hash) VALUES (?, "merchant", ?)');
                $stmt->execute([$phone, $passwordHash]);
                $targetUserId = $db->lastInsertId();
            } else {
                $targetUserId = $targetUser['id'];
                // Ensure their role is merchant and update password if provided
                if (!empty($data['password'])) {
                    $stmt = $db->prepare('UPDATE qfc_users SET role = "merchant", password_hash = ? WHERE id = ?');
                    $stmt->execute([password_hash($data['password'], PASSWORD_DEFAULT), $targetUserId]);
                } else {
                    $stmt = $db->prepare('UPDATE qfc_users SET role = "merchant" WHERE id = ?');
                    $stmt->execute([$targetUserId]);
                }
            }

            // Check if already staff
            $stmt = $db->prepare('SELECT id FROM qfc_store_staff WHERE store_id = ? AND user_id = ?');
            $stmt->execute([$user->store_id, $targetUserId]);
            if ($stmt->fetch()) {
                throw new \Exception("User is already staff for this store");
            }

            // Insert staff
            $stmt = $db->prepare('INSERT INTO qfc_store_staff (store_id, user_id, store_role) VALUES (?, ?, ?)');
            $stmt->execute([$user->store_id, $targetUserId, $role]);
            
            $db->commit();
            $response->getBody()->write(json_encode(['message' => 'Staff added successfully']));
            return $response->withStatus(201)->withHeader('Content-Type', 'application/json');
        } catch (\Exception $e) {
            $db->rollBack();
            $response->getBody()->write(json_encode(['error' => $e->getMessage()]));
            return $response->withStatus(400)->withHeader('Content-Type', 'application/json');
        }
    }

    public function remove(Request $request, Response $response, array $args): Response {
        $user = $request->getAttribute('user');
        if (empty($user->store_id) || ($user->store_role ?? 'owner') !== 'owner') {
            return $response->withStatus(403);
        }

        $staffId = $args['id'];
        $db = Database::getConnection();
        
        $stmt = $db->prepare('DELETE FROM qfc_store_staff WHERE id = ? AND store_id = ?');
        $stmt->execute([$staffId, $user->store_id]);
        
        $response->getBody()->write(json_encode(['message' => 'Staff removed']));
        return $response->withHeader('Content-Type', 'application/json');
    }
}
