<?php
namespace App\Repositories;

use App\Database\Database;
use App\Models\CreateProductModel;
use App\Models\UpdateProductModel;

class ProductRepository {
    private $db;

    public function __construct() {
        $this->db = Database::getConnection();
    }

    public function getProductsByStore($storeId) {
        $stmt = $this->db->prepare('SELECT * FROM qfc_products WHERE store_id = ? AND is_archived = 0');
        $stmt->execute([$storeId]);
        return $stmt->fetchAll();
    }

    public function createProduct(CreateProductModel $model) {
        $stmt = $this->db->prepare('INSERT INTO qfc_products (category_id, store_id, name, description, price, unit, stock_quantity, low_stock_threshold, image_url, is_available, tax_slab_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
        $stmt->execute([$model->categoryId, $model->storeId, $model->name, $model->description, $model->price, $model->unit, $model->stockQuantity, $model->lowStockThreshold, $model->imageUrl, $model->isAvailable ? 1 : 0, $model->taxSlabId]);
        return $this->db->lastInsertId();
    }

    public function updateProduct(UpdateProductModel $model) {
        $stmt = $this->db->prepare('UPDATE qfc_products SET name = ?, description = ?, price = ?, unit = ?, stock_quantity = ?, low_stock_threshold = ?, image_url = ?, is_available = ?, category_id = ?, tax_slab_id = ? WHERE id = ? AND store_id = ?');
        return $stmt->execute([$model->name, $model->description, $model->price, $model->unit, $model->stockQuantity, $model->lowStockThreshold, $model->imageUrl, $model->isAvailable ? 1 : 0, $model->categoryId, $model->taxSlabId, $model->id, $model->storeId]);
    }

    public function deleteProduct($id, $storeId) {
        $stmt = $this->db->prepare('UPDATE qfc_products SET is_archived = 1 WHERE id = ? AND store_id = ?');
        return $stmt->execute([$id, $storeId]);
    }

    public function getProductForUpdate($id, $storeId) {
        $stmt = $this->db->prepare('SELECT id, name, price, stock_quantity FROM qfc_products WHERE id = ? AND store_id = ? FOR UPDATE');
        $stmt->execute([$id, $storeId]);
        return $stmt->fetch();
    }

    public function adjustStock($id, $quantityDiff) {
        // if quantityDiff is positive, stock increases. if negative, stock decreases.
        $stmt = $this->db->prepare('UPDATE qfc_products SET stock_quantity = stock_quantity + ? WHERE id = ?');
        return $stmt->execute([$quantityDiff, $id]);
    }
}
