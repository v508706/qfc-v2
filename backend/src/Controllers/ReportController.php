<?php
namespace App\Controllers;

use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use App\Repositories\AnalyticsRepository;
use App\Models\ReportDataQueryModel;

class ReportController {
    public function generate(Request $request, Response $response): Response {
        $user = $request->getAttribute('user');
        if (empty($user->store_id) || ($user->store_role ?? 'owner') === 'staff') return $response->withStatus(403);
        $storeId = $user->store_id;

        $params = $request->getQueryParams();
        
        $model = new ReportDataQueryModel();
        $model->storeId = $storeId;
        $model->type = $params['type'] ?? 'sales';
        $model->startDate = $params['start_date'] ?? date('Y-m-01'); // Default to start of current month
        $model->endDate = $params['end_date'] ?? date('Y-m-d'); // Default to today

        try {
            $repo = new AnalyticsRepository();
            $data = $repo->getReportData($model);

            $response->getBody()->write(json_encode([
                'type' => $model->type,
                'start_date' => $model->startDate,
                'end_date' => $model->endDate,
                'data' => $data
            ]));
            return $response->withHeader('Content-Type', 'application/json');
            
        } catch (\Exception $e) {
            $response->getBody()->write(json_encode(['error' => $e->getMessage()]));
            return $response->withStatus(500)->withHeader('Content-Type', 'application/json');
        }
    }
}
