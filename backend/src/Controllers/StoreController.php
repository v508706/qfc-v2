<?php
namespace App\Controllers;

use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use App\Repositories\StoreRepository;

class StoreController {
    public function getBySubdomain(Request $request, Response $response, array $args): Response {
        $subdomain = $args['subdomain'];
        
        $repo = new StoreRepository();
        $store = $repo->getBySubdomain($subdomain);

        if (!$store) {
            $response->getBody()->write(json_encode(['error' => 'Store not found']));
            return $response->withStatus(404)->withHeader('Content-Type', 'application/json');
        }

        if ($store['merchant_status'] !== 'approved') {
            $response->getBody()->write(json_encode(['error' => 'Store is currently closed', 'suspended' => true]));
            return $response->withStatus(403)->withHeader('Content-Type', 'application/json');
        }

        if ($store && isset($store['tax_slabs'])) {
            $store['tax_slabs'] = json_decode($store['tax_slabs'], true);
        }

        $response->getBody()->write(json_encode($store));
        return $response->withHeader('Content-Type', 'application/json');
    }

    public function listActive(Request $request, Response $response): Response {
        $repo = new StoreRepository();
        $stores = $repo->getActiveStores();

        $response->getBody()->write(json_encode($stores));
        return $response->withHeader('Content-Type', 'application/json');
    }
}
