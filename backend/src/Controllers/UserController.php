<?php
namespace App\Controllers;

use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use App\Database\Database;

class UserController {
    
    public function updateProfile(Request $request, Response $response): Response {
        $user = $request->getAttribute('user');
        if (empty($user->uid)) return $response->withStatus(401);
        $userId = $user->uid;

        $data = $request->getParsedBody();
        $name = $data['name'] ?? null;
        $newPassword = $data['new_password'] ?? null;
        
        $db = Database::getConnection();
        
        // Fetch current user details
        $stmt = $db->prepare('SELECT * FROM qfc_users WHERE id = ?');
        $stmt->execute([$userId]);
        $currentUser = $stmt->fetch();
        
        if (!$currentUser) {
            return $response->withStatus(404);
        }

        $updates = [];
        $params = [];

        if ($name !== null) {
            $updates[] = 'name = ?';
            $params[] = $name;
        }

        if (!empty($newPassword)) {
            $updates[] = 'password_hash = ?';
            $params[] = password_hash($newPassword, PASSWORD_BCRYPT);
        }

        if (!empty($updates)) {
            $params[] = $userId;
            $sql = 'UPDATE qfc_users SET ' . implode(', ', $updates) . ' WHERE id = ?';
            $stmt = $db->prepare($sql);
            $stmt->execute($params);
        }

        $response->getBody()->write(json_encode(['message' => 'Profile updated successfully']));
        return $response->withHeader('Content-Type', 'application/json');
    }
}
