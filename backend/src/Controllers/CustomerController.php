<?php
namespace App\Controllers;

use Psr\Http\Message\ServerRequestInterface as Request;
use Psr\Http\Message\ResponseInterface as Response;
use App\Database\Database;

class CustomerController {
    public function getAddresses(Request $request, Response $response): Response {
        $user = $request->getAttribute('user');
        
        // This is a customer specific endpoint
        if ($user->role !== 'customer') {
            $response->getBody()->write(json_encode(['error' => 'Forbidden']));
            return $response->withStatus(403)->withHeader('Content-Type', 'application/json');
        }

        try {
            $db = Database::getConnection();
            $stmt = $db->prepare('SELECT id, address FROM qfc_user_addresses WHERE user_id = ? ORDER BY id DESC');
            $stmt->execute([$user->uid]);
            $addresses = $stmt->fetchAll(\PDO::FETCH_ASSOC);

            $response->getBody()->write(json_encode($addresses));
            return $response->withHeader('Content-Type', 'application/json');
        } catch (\Exception $e) {
            $response->getBody()->write(json_encode(['error' => 'Database error', 'details' => $e->getMessage()]));
            return $response->withStatus(500)->withHeader('Content-Type', 'application/json');
        }
    }
}
