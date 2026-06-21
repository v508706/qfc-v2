<?php
namespace App\Controllers;

use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use App\Database\Database;

class NotificationController {
    public function index(Request $request, Response $response): Response {
        $user = $request->getAttribute('user');
        if (empty($user->store_id) || ($user->store_role ?? 'owner') !== 'owner') return $response->withStatus(403);
        $storeId = $user->store_id;

        $db = Database::getConnection();
        $stmt = $db->prepare('
            SELECT * FROM qfc_notifications 
            WHERE store_id = ? 
            ORDER BY created_at DESC 
            LIMIT 100
        ');
        $stmt->execute([$storeId]);
        $notifications = $stmt->fetchAll();
        
        $response->getBody()->write(json_encode($notifications));
        return $response->withHeader('Content-Type', 'application/json');
    }
}
