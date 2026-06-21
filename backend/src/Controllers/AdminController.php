<?php
namespace App\Controllers;

use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use App\Repositories\MerchantRepository;
use App\Models\MerchantOnboardModel;

class AdminController {
    public function globalDashboard(Request $request, Response $response): Response {
        $user = $request->getAttribute('user');
        if ($user->role !== 'admin') return $response->withStatus(403);

        $repo = new MerchantRepository();
        $metrics = $repo->getGlobalMetrics();

        $response->getBody()->write(json_encode($metrics));
        return $response->withHeader('Content-Type', 'application/json');
    }

    public function merchants(Request $request, Response $response): Response {
        $user = $request->getAttribute('user');
        if ($user->role !== 'admin') return $response->withStatus(403);

        $repo = new MerchantRepository();
        $merchants = $repo->getAllMerchants();

        $response->getBody()->write(json_encode($merchants));
        return $response->withHeader('Content-Type', 'application/json');
    }

    public function updateMerchantStatus(Request $request, Response $response, array $args): Response {
        $user = $request->getAttribute('user');
        if ($user->role !== 'admin') return $response->withStatus(403);

        $merchantId = $args['id'];
        $data = $request->getParsedBody();
        $status = $data['status'] ?? '';

        if (!in_array($status, ['approved', 'suspended'])) {
            return $response->withStatus(400);
        }

        $repo = new MerchantRepository();
        $repo->updateMerchantStatus($merchantId, $status);

        $response->getBody()->write(json_encode(['message' => 'Status updated']));
        return $response->withHeader('Content-Type', 'application/json');
    }

    public function addMerchant(Request $request, Response $response): Response {
        $user = $request->getAttribute('user');
        if ($user->role !== 'admin') return $response->withStatus(403);

        $data = $request->getParsedBody();
        
        $model = new MerchantOnboardModel();
        $model->phone = $data['phone'] ?? '';
        $model->businessName = $data['business_name'] ?? '';
        $model->email = $data['email'] ?? '';
        $model->upiId = $data['upi_id'] ?? '';
        $model->storeName = $data['store_name'] ?? '';
        $model->subdomain = $data['subdomain'] ?? '';
        $model->password = $data['password'] ?? null;

        if (empty($model->phone) || empty($model->businessName) || empty($model->storeName) || empty($model->subdomain)) {
            $response->getBody()->write(json_encode(['error' => 'Phone, Business Name, Store Name, and Subdomain are required']));
            return $response->withStatus(400)->withHeader('Content-Type', 'application/json');
        }

        try {
            $repo = new MerchantRepository();
            $repo->onboardMerchant($model);
            
            $response->getBody()->write(json_encode(['message' => 'Merchant onboarded successfully']));
            return $response->withHeader('Content-Type', 'application/json');
            
        } catch (\Exception $e) {
            $response->getBody()->write(json_encode(['error' => 'Failed to onboard merchant: ' . $e->getMessage()]));
            return $response->withStatus(500)->withHeader('Content-Type', 'application/json');
        }
    }

    public function updateMerchant(Request $request, Response $response, array $args): Response {
        $user = $request->getAttribute('user');
        if ($user->role !== 'admin') return $response->withStatus(403);

        $merchantId = $args['id'];
        $data = $request->getParsedBody();

        try {
            $repo = new MerchantRepository();
            $repo->updateMerchant($merchantId, $data);
            
            $response->getBody()->write(json_encode(['message' => 'Merchant updated successfully']));
            return $response->withHeader('Content-Type', 'application/json');
            
        } catch (\Exception $e) {
            $response->getBody()->write(json_encode(['error' => 'Failed to update merchant: ' . $e->getMessage()]));
            return $response->withStatus(500)->withHeader('Content-Type', 'application/json');
        }
    }

    public function getMerchantDetails(Request $request, Response $response, array $args): Response {
        $user = $request->getAttribute('user');
        if ($user->role !== 'admin') return $response->withStatus(403);

        $merchantId = $args['id'];
        $repo = new MerchantRepository();
        $details = $repo->getMerchantDetails($merchantId);

        if (!$details) return $response->withStatus(404);

        $response->getBody()->write(json_encode($details));
        return $response->withHeader('Content-Type', 'application/json');
    }

    public function deleteMerchant(Request $request, Response $response, array $args): Response {
        $user = $request->getAttribute('user');
        if ($user->role !== 'admin') return $response->withStatus(403);

        $merchantId = $args['id'];
        $repo = new MerchantRepository();
        $repo->softDeleteMerchant($merchantId);

        $response->getBody()->write(json_encode(['message' => 'Merchant deleted successfully']));
        return $response->withHeader('Content-Type', 'application/json');
    }

    public function updateNotes(Request $request, Response $response, array $args): Response {
        $user = $request->getAttribute('user');
        if ($user->role !== 'admin') return $response->withStatus(403);

        $merchantId = $args['id'];
        $data = $request->getParsedBody();
        $notes = $data['notes'] ?? '';

        $repo = new MerchantRepository();
        $repo->updateNotes($merchantId, $notes);

        $response->getBody()->write(json_encode(['message' => 'Notes updated successfully']));
        return $response->withHeader('Content-Type', 'application/json');
    }

    // --- Store Management ---

    public function getStores(Request $request, Response $response): Response {
        $user = $request->getAttribute('user');
        if ($user->role !== 'admin') return $response->withStatus(403);

        $repo = new \App\Repositories\AdminStoreRepository();
        $stores = $repo->getAllStores();

        $response->getBody()->write(json_encode($stores));
        return $response->withHeader('Content-Type', 'application/json');
    }

    public function getStoreDetails(Request $request, Response $response, array $args): Response {
        $user = $request->getAttribute('user');
        if ($user->role !== 'admin') return $response->withStatus(403);

        $storeId = $args['id'];
        $repo = new \App\Repositories\AdminStoreRepository();
        $details = $repo->getStoreDetails($storeId);

        if (!$details) return $response->withStatus(404);

        $response->getBody()->write(json_encode($details));
        return $response->withHeader('Content-Type', 'application/json');
    }

    public function addStore(Request $request, Response $response): Response {
        $user = $request->getAttribute('user');
        if ($user->role !== 'admin') return $response->withStatus(403);

        $data = $request->getParsedBody();
        if (empty($data['merchant_id']) || empty($data['name']) || empty($data['subdomain'])) {
            $response->getBody()->write(json_encode(['error' => 'Merchant, Store Name, and Subdomain are required']));
            return $response->withStatus(400)->withHeader('Content-Type', 'application/json');
        }

        try {
            $repo = new \App\Repositories\AdminStoreRepository();
            $repo->createStore($data);
            
            $response->getBody()->write(json_encode(['message' => 'Store created successfully']));
            return $response->withHeader('Content-Type', 'application/json');
        } catch (\Exception $e) {
            $response->getBody()->write(json_encode(['error' => 'Failed to create store: ' . $e->getMessage()]));
            return $response->withStatus(500)->withHeader('Content-Type', 'application/json');
        }
    }

    public function updateStoreDetails(Request $request, Response $response, array $args): Response {
        $user = $request->getAttribute('user');
        if ($user->role !== 'admin') return $response->withStatus(403);

        $storeId = $args['id'];
        $data = $request->getParsedBody();

        try {
            $repo = new \App\Repositories\AdminStoreRepository();
            $repo->updateStore($storeId, $data);
            
            $response->getBody()->write(json_encode(['message' => 'Store updated successfully']));
            return $response->withHeader('Content-Type', 'application/json');
        } catch (\Exception $e) {
            $response->getBody()->write(json_encode(['error' => 'Failed to update store: ' . $e->getMessage()]));
            return $response->withStatus(500)->withHeader('Content-Type', 'application/json');
        }
    }

    public function updateStoreStatus(Request $request, Response $response, array $args): Response {
        $user = $request->getAttribute('user');
        if ($user->role !== 'admin') return $response->withStatus(403);

        $storeId = $args['id'];
        $data = $request->getParsedBody();
        $status = $data['status'] ?? '';

        if (!in_array($status, ['pending', 'open', 'disabled', 'closed'])) {
            return $response->withStatus(400);
        }

        $repo = new \App\Repositories\AdminStoreRepository();
        $repo->updateStatus($storeId, $status);

        $response->getBody()->write(json_encode(['message' => 'Store status updated']));
        return $response->withHeader('Content-Type', 'application/json');
    }

    public function updateStoreNotes(Request $request, Response $response, array $args): Response {
        $user = $request->getAttribute('user');
        if ($user->role !== 'admin') return $response->withStatus(403);

        $storeId = $args['id'];
        $data = $request->getParsedBody();
        $notes = $data['notes'] ?? '';

        $repo = new \App\Repositories\AdminStoreRepository();
        $repo->updateNotes($storeId, $notes);

        $response->getBody()->write(json_encode(['message' => 'Notes updated successfully']));
        return $response->withHeader('Content-Type', 'application/json');
    }

    public function deleteStore(Request $request, Response $response, array $args): Response {
        $user = $request->getAttribute('user');
        if ($user->role !== 'admin') return $response->withStatus(403);

        $storeId = $args['id'];
        $repo = new \App\Repositories\AdminStoreRepository();
        $repo->softDeleteStore($storeId);

        $response->getBody()->write(json_encode(['message' => 'Store deleted successfully']));
        return $response->withHeader('Content-Type', 'application/json');
    }
}
