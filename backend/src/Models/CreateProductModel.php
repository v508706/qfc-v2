<?php
namespace App\Models;

class CreateProductModel {
    public $storeId;
    public $categoryId;
    public $name;
    public $description;
    public $price;
    public $unit;
    public $stockQuantity;
    public $lowStockThreshold;
    public $imageUrl;
    public $isAvailable;
    public $taxSlabId;
}
