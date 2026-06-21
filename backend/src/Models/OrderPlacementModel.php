<?php
namespace App\Models;

class OrderPlacementModel {
    public $storeId;
    public $customerId;
    public $items;
    public $paymentMethod;
    public $notes;
    public $pickupType;
    public $pickupTime;
    public $transactionId;
    public $paymentScreenshotUrl;
    public $totalAmount;
    public $status;
    public $taxAmount;
    public $taxDetails;
    public $deliveryType;
    public $deliveryAddress;
}
