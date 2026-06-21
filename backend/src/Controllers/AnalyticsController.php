<?php
namespace App\Controllers;

use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use App\Repositories\AnalyticsRepository;

class AnalyticsController {
    public function dashboard(Request $request, Response $response): Response {
        $user = $request->getAttribute('user');
        if (empty($user->store_id) || ($user->store_role ?? 'owner') === 'staff') return $response->withStatus(403);
        $storeId = $user->store_id;

        $repo = new AnalyticsRepository();
        $metrics = $repo->getDashboardMetrics($storeId);
        
        $response->getBody()->write(json_encode($metrics));
        
        return $response->withHeader('Content-Type', 'application/json');
    }

    public function salesTrends(Request $request, Response $response): Response {
        $user = $request->getAttribute('user');
        if (empty($user->store_id) || ($user->store_role ?? 'owner') === 'staff') return $response->withStatus(403);
        $storeId = $user->store_id;

        $period = $request->getQueryParams()['period'] ?? 'daily';
        $repo = new AnalyticsRepository();
        $trends = $repo->getSalesTrends($storeId, $period);

        $response->getBody()->write(json_encode($trends));
        return $response->withHeader('Content-Type', 'application/json');
    }

    public function topProducts(Request $request, Response $response): Response {
        $user = $request->getAttribute('user');
        if (empty($user->store_id) || ($user->store_role ?? 'owner') === 'staff') return $response->withStatus(403);
        $storeId = $user->store_id;

        $repo = new AnalyticsRepository();
        $products = $repo->getTopProducts($storeId);

        $response->getBody()->write(json_encode($products));
        return $response->withHeader('Content-Type', 'application/json');
    }
}
