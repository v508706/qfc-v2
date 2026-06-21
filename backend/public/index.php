<?php
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Slim\Factory\AppFactory;
use App\Database\Database;
use App\Middleware\JwtAuthMiddleware;
use App\Middleware\RoleMiddleware;
use App\Middleware\RateLimitMiddleware;
use Slim\Routing\RouteCollectorProxy;

require __DIR__ . '/../vendor/autoload.php';

// Load .env variables if the file exists
if (file_exists(__DIR__ . '/../.env')) {
    $dotenv = Dotenv\Dotenv::createImmutable(__DIR__ . '/../');
    $dotenv->load();
}

$app = AppFactory::create();

// Add Body Parsing Middleware
$app->addBodyParsingMiddleware();

// Add Routing Middleware
$app->addRoutingMiddleware();

// Add Error Middleware
$app->addErrorMiddleware(true, true, true);

// Add CORS Middleware
$app->add(function ($request, $handler) {
    $response = $handler->handle($request);
    return $response
        ->withHeader('Access-Control-Allow-Origin', '*')
        ->withHeader('Access-Control-Allow-Headers', 'X-Requested-With, Content-Type, Accept, Origin, Authorization')
        ->withHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
});

// Health check endpoint
$app->get('/api/health', function (Request $request, Response $response, $args) {
    $dbStatus = 'disconnected';
    try {
        $db = Database::getConnection();
        $db->query('SELECT 1');
        $dbStatus = 'connected';
    } catch (\Exception $e) {
        $dbStatus = 'error: ' . $e->getMessage();
    }
    
    $response->getBody()->write(json_encode([
        'status' => 'ok', 
        'database' => $dbStatus
    ]));
    return $response->withHeader('Content-Type', 'application/json');
});

// Auth Routes
$app->get('/api/auth/captcha', [\App\Controllers\AuthController::class, 'generateCaptcha']);
$app->post('/api/auth/request-otp', [\App\Controllers\AuthController::class, 'requestOtp']);
$app->post('/api/auth/verify-otp', [\App\Controllers\AuthController::class, 'verifyOtp']);
$app->post('/api/auth/login-password', [\App\Controllers\AuthController::class, 'loginPassword']);
$app->post('/api/auth/dev-login', [\App\Controllers\AuthController::class, 'devLogin']);
$app->post('/api/auth/signup', [\App\Controllers\AuthController::class, 'signup']);

// Public Storefront APIs
$app->group('/api/storefront', function (RouteCollectorProxy $group) {
    $group->get('/stores', [\App\Controllers\StoreController::class, 'listActive']);
    $group->get('/store/{subdomain}', [\App\Controllers\StoreController::class, 'getBySubdomain']);
    $group->get('/categories', [\App\Controllers\CategoryController::class, 'index']);
    $group->get('/products', [\App\Controllers\ProductController::class, 'index']);
    $group->post('/orders', [\App\Controllers\OrderController::class, 'place'])->add(new JwtAuthMiddleware());
    $group->get('/orders', [\App\Controllers\OrderController::class, 'customerOrders'])->add(new JwtAuthMiddleware());
    $group->put('/user/profile', [\App\Controllers\UserController::class, 'updateProfile'])->add(new JwtAuthMiddleware());
    $group->get('/customer/addresses', [\App\Controllers\CustomerController::class, 'getAddresses'])->add(new JwtAuthMiddleware());
})->add(new RateLimitMiddleware());

// Protected APIs
$app->group('/api', function (RouteCollectorProxy $group) {
    // Categories
    $group->get('/categories', [\App\Controllers\CategoryController::class, 'index']);
    $group->post('/categories', [\App\Controllers\CategoryController::class, 'create']);
    $group->put('/categories/{id}', [\App\Controllers\CategoryController::class, 'update']);
    $group->delete('/categories/{id}', [\App\Controllers\CategoryController::class, 'delete']);

    // Products
    $group->get('/products', [\App\Controllers\ProductController::class, 'index']);
    $group->post('/products', [\App\Controllers\ProductController::class, 'create']);
    $group->put('/products/{id}', [\App\Controllers\ProductController::class, 'update']);
    $group->delete('/products/{id}', [\App\Controllers\ProductController::class, 'delete']);

    // Orders (Merchant)
    $group->get('/orders/counts', [\App\Controllers\OrderController::class, 'counts']);
    $group->get('/orders', [\App\Controllers\OrderController::class, 'index']);
    $group->put('/orders/{id}/status', [\App\Controllers\OrderController::class, 'updateStatus']);
    $group->get('/orders/{id}/items', [\App\Controllers\OrderController::class, 'getItems']);
    $group->put('/orders/{id}/items', [\App\Controllers\OrderController::class, 'updateItems']);

    // Analytics & Reports
    $group->get('/analytics', [\App\Controllers\AnalyticsController::class, 'dashboard']);
    $group->get('/analytics/sales', [\App\Controllers\AnalyticsController::class, 'salesTrends']);
    $group->get('/analytics/products', [\App\Controllers\AnalyticsController::class, 'topProducts']);
    $group->get('/reports/generate', [\App\Controllers\ReportController::class, 'generate']);

    // Admin
    $group->get('/admin/dashboard', [\App\Controllers\AdminController::class, 'globalDashboard']);
    $group->get('/admin/merchants', [\App\Controllers\AdminController::class, 'merchants']);
    $group->post('/admin/merchants', [\App\Controllers\AdminController::class, 'addMerchant']);
    $group->get('/admin/merchants/{id}', [\App\Controllers\AdminController::class, 'getMerchantDetails']);
    $group->put('/admin/merchants/{id}', [\App\Controllers\AdminController::class, 'updateMerchant']);
    $group->put('/admin/merchants/{id}/status', [\App\Controllers\AdminController::class, 'updateMerchantStatus']);
    $group->delete('/admin/merchants/{id}', [\App\Controllers\AdminController::class, 'deleteMerchant']);
    $group->put('/admin/merchants/{id}/notes', [\App\Controllers\AdminController::class, 'updateNotes']);

    // Admin Stores
    $group->get('/admin/stores', [\App\Controllers\AdminController::class, 'getStores']);
    $group->post('/admin/stores', [\App\Controllers\AdminController::class, 'addStore']);
    $group->get('/admin/stores/{id}', [\App\Controllers\AdminController::class, 'getStoreDetails']);
    $group->put('/admin/stores/{id}', [\App\Controllers\AdminController::class, 'updateStoreDetails']);
    $group->put('/admin/stores/{id}/status', [\App\Controllers\AdminController::class, 'updateStoreStatus']);
    $group->put('/admin/stores/{id}/notes', [\App\Controllers\AdminController::class, 'updateStoreNotes']);
    $group->delete('/admin/stores/{id}', [\App\Controllers\AdminController::class, 'deleteStore']);

    // Onboarding
    $group->post('/onboarding', [\App\Controllers\MerchantController::class, 'onboard']);

    // Settings
    $group->get('/settings', [\App\Controllers\MerchantController::class, 'getSettings']);
    $group->put('/settings', [\App\Controllers\MerchantController::class, 'updateSettings']);

    // Profile
    $group->put('/user/profile', [\App\Controllers\UserController::class, 'updateProfile']);

    // Notifications
    $group->get('/notifications', [\App\Controllers\NotificationController::class, 'index']);

    // Staff Management
    $group->get('/staff', [\App\Controllers\StaffController::class, 'index']);
    $group->post('/staff', [\App\Controllers\StaffController::class, 'add']);
    $group->delete('/staff/{id}', [\App\Controllers\StaffController::class, 'remove']);
})->add(new RoleMiddleware(['merchant', 'admin']))->add(new JwtAuthMiddleware());

// Options route for CORS
$app->options('/{routes:.+}', function ($request, $response, $args) {
    return $response;
});

// Catch-all route to serve the React SPA from index.html (generated by Vite)
$app->map(['GET', 'POST', 'PUT', 'DELETE', 'PATCH'], '/[{routes:.*}]', function ($request, $response, $args) {
    $file = __DIR__ . '/index.html';
    if (file_exists($file)) {
        $response->getBody()->write(file_get_contents($file));
        return $response;
    }
    return $response->withStatus(404);
});

// Run application
$app->run();
