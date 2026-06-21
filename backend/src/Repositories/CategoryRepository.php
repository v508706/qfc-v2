<?php
namespace App\Repositories;

use App\Database\Database;
use App\Models\UpdateCategoryModel;

class CategoryRepository {
    private $db;

    public function __construct() {
        $this->db = Database::getConnection();
    }

    public function getCategoriesByStore($storeId) {
        $stmt = $this->db->prepare('SELECT * FROM qfc_categories WHERE store_id = ? ORDER BY sort_order ASC');
        $stmt->execute([$storeId]);
        return $stmt->fetchAll();
    }

    public function createCategory($storeId, $name, $sortOrder) {
        $stmt = $this->db->prepare('INSERT INTO qfc_categories (store_id, name, sort_order) VALUES (?, ?, ?)');
        $stmt->execute([$storeId, $name, $sortOrder]);
        return $this->db->lastInsertId();
    }

    public function updateCategory(UpdateCategoryModel $model) {
        $stmt = $this->db->prepare('UPDATE qfc_categories SET name = ?, sort_order = ? WHERE id = ? AND store_id = ?');
        return $stmt->execute([$model->name, $model->sortOrder, $model->id, $model->storeId]);
    }

    public function deleteCategory($id, $storeId) {
        $stmt = $this->db->prepare('DELETE FROM qfc_categories WHERE id = ? AND store_id = ?');
        return $stmt->execute([$id, $storeId]);
    }
}
