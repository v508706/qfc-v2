<?php
namespace App\Controllers;

use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use App\Repositories\CategoryRepository;
use App\Models\UpdateCategoryModel;

class CategoryController {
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

        $repo = new CategoryRepository();
        $categories = $repo->getCategoriesByStore($storeId);
        
        $response->getBody()->write(json_encode($categories));
        return $response->withHeader('Content-Type', 'application/json');
    }

    public function create(Request $request, Response $response): Response {
        $user = $request->getAttribute('user');
        if (empty($user->store_id) || ($user->store_role ?? 'owner') === 'staff') return $response->withStatus(403);
        $storeId = $user->store_id;

        $data = $request->getParsedBody();
        $name = $data['name'] ?? '';
        $sortOrder = $data['sort_order'] ?? 0;

        if (empty($name)) {
            $response->getBody()->write(json_encode(['error' => 'Name is required']));
            return $response->withStatus(400)->withHeader('Content-Type', 'application/json');
        }

        $repo = new CategoryRepository();
        $newId = $repo->createCategory($storeId, $name, $sortOrder);
        
        $response->getBody()->write(json_encode(['id' => $newId, 'message' => 'Category created']));
        return $response->withStatus(201)->withHeader('Content-Type', 'application/json');
    }

    public function update(Request $request, Response $response, array $args): Response {
        $user = $request->getAttribute('user');
        if (empty($user->store_id) || ($user->store_role ?? 'owner') === 'staff') return $response->withStatus(403);
        $storeId = $user->store_id;

        $id = $args['id'];
        $data = $request->getParsedBody();
        
        $model = new UpdateCategoryModel();
        $model->id = $id;
        $model->storeId = $storeId;
        $model->name = $data['name'] ?? '';
        $model->sortOrder = $data['sort_order'] ?? 0;

        $repo = new CategoryRepository();
        $repo->updateCategory($model);
        
        $response->getBody()->write(json_encode(['message' => 'Category updated']));
        return $response->withHeader('Content-Type', 'application/json');
    }

    public function delete(Request $request, Response $response, array $args): Response {
        $user = $request->getAttribute('user');
        if (empty($user->store_id) || ($user->store_role ?? 'owner') === 'staff') return $response->withStatus(403);
        $storeId = $user->store_id;

        $id = $args['id'];
        $repo = new CategoryRepository();
        $repo->deleteCategory($id, $storeId);
        
        $response->getBody()->write(json_encode(['message' => 'Category deleted']));
        return $response->withHeader('Content-Type', 'application/json');
    }
}
