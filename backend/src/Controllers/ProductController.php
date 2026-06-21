<?php
namespace App\Controllers;

use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use App\Repositories\ProductRepository;
use App\Models\CreateProductModel;
use App\Models\UpdateProductModel;

class ProductController {
    private function handleBase64Upload($base64Data, $existingUrl = null) {
        if (empty($base64Data)) return $existingUrl;
        
        if (preg_match('/^data:image\/(\w+);base64,/', $base64Data, $type)) {
            $base64Data = substr($base64Data, strpos($base64Data, ',') + 1);
            $type = strtolower($type[1]);
        
            if (!in_array($type, [ 'jpg', 'jpeg', 'gif', 'png', 'webp' ])) {
                return $existingUrl;
            }
            $base64Data = str_replace(' ', '+', $base64Data);
            $decoded = base64_decode($base64Data);
        
            if ($decoded !== false) {
                $filename = uniqid('product_') . '.' . $type;
                $filepath = __DIR__ . '/../../public/uploads/products/' . $filename;
                file_put_contents($filepath, $decoded);
                return '/uploads/products/' . $filename;
            }
        }
        return $existingUrl;
    }

    public function index(Request $request, Response $response): Response {
        $user = $request->getAttribute('user');
        $queryParams = $request->getQueryParams();
        $storeId = $queryParams['store_id'] ?? null;
        
        if (!$storeId && $user && isset($user->store_id)) {
            $storeId = $user->store_id;
        }

        if (!$storeId) {
            $storeId = 1; // Default for public storefront if not provided
        }

        $repo = new ProductRepository();
        $products = $repo->getProductsByStore($storeId);
        
        $response->getBody()->write(json_encode($products));
        return $response->withHeader('Content-Type', 'application/json');
    }

    public function create(Request $request, Response $response): Response {
        $user = $request->getAttribute('user');
        if (empty($user->store_id) || ($user->store_role ?? 'owner') === 'staff') return $response->withStatus(403);
        $storeId = $user->store_id;

        $data = $request->getParsedBody();

        $model = new CreateProductModel();
        $model->storeId = $storeId;
        $model->categoryId = $data['category_id'] ?? null;
        $model->name = $data['name'] ?? '';
        $model->description = $data['description'] ?? '';
        $model->price = $data['price'] ?? 0.00;
        $model->unit = $data['unit'] ?? 'piece';
        $model->stockQuantity = isset($data['stock_quantity']) ? (int)$data['stock_quantity'] : 0;
        $model->lowStockThreshold = isset($data['low_stock_threshold']) ? (int)$data['low_stock_threshold'] : 5;
        $model->imageUrl = $this->handleBase64Upload($data['image_base64'] ?? null, $data['image_url'] ?? null);
        $model->isAvailable = $data['is_available'] ?? true;
        $model->taxSlabId = $data['tax_slab_id'] ?? null;

        if (empty($model->name) || !$model->categoryId) {
            $response->getBody()->write(json_encode(['error' => 'Name and Category are required']));
            return $response->withStatus(400)->withHeader('Content-Type', 'application/json');
        }

        $repo = new ProductRepository();
        $newId = $repo->createProduct($model);
        
        $response->getBody()->write(json_encode(['id' => $newId, 'message' => 'Product created']));
        return $response->withStatus(201)->withHeader('Content-Type', 'application/json');
    }

    public function update(Request $request, Response $response, array $args): Response {
        $user = $request->getAttribute('user');
        if (empty($user->store_id) || ($user->store_role ?? 'owner') === 'staff') return $response->withStatus(403);
        $storeId = $user->store_id;

        $id = $args['id'];
        $data = $request->getParsedBody();
        
        $model = new UpdateProductModel();
        $model->id = $id;
        $model->storeId = $storeId;
        $model->categoryId = $data['category_id'] ?? null;
        $model->name = $data['name'] ?? '';
        $model->description = $data['description'] ?? '';
        $model->price = $data['price'] ?? 0.00;
        $model->unit = $data['unit'] ?? 'piece';
        $model->stockQuantity = isset($data['stock_quantity']) ? (int)$data['stock_quantity'] : 0;
        $model->lowStockThreshold = isset($data['low_stock_threshold']) ? (int)$data['low_stock_threshold'] : 5;
        $model->imageUrl = $this->handleBase64Upload($data['image_base64'] ?? null, $data['image_url'] ?? null);
        $model->isAvailable = $data['is_available'] ?? true;
        $model->taxSlabId = $data['tax_slab_id'] ?? null;

        $repo = new ProductRepository();
        $repo->updateProduct($model);
        
        $response->getBody()->write(json_encode(['message' => 'Product updated']));
        return $response->withHeader('Content-Type', 'application/json');
    }

    public function delete(Request $request, Response $response, array $args): Response {
        $user = $request->getAttribute('user');
        if (empty($user->store_id) || ($user->store_role ?? 'owner') === 'staff') return $response->withStatus(403);
        $storeId = $user->store_id;

        $id = $args['id'];
        $repo = new ProductRepository();
        $repo->deleteProduct($id, $storeId);
        
        $response->getBody()->write(json_encode(['message' => 'Product deleted']));
        return $response->withHeader('Content-Type', 'application/json');
    }
}
