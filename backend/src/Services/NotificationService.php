<?php
namespace App\Services;

use App\Database\Database;
use App\Models\NotificationModel;
use App\Models\CustomerNotificationModel;

class NotificationService {
    
    public static function send(NotificationModel $model) {
        $db = Database::getConnection();
        $stmt = $db->prepare('
            INSERT INTO qfc_notifications 
            (store_id, recipient_type, channel, recipient_address, title, message) 
            VALUES (?, ?, ?, ?, ?, ?)
        ');
        $stmt->execute([$model->storeId, $model->recipientType, $model->channel, $model->recipientAddress, $model->title, $model->message]);
        
        // Log to terminal for visibility during dev
        error_log("[$model->channel] To: $model->recipientAddress | Title: $model->title | Msg: $model->message");
    }

    public static function sendToCustomer(CustomerNotificationModel $model) {
        $notifModel = new NotificationModel();
        $notifModel->storeId = $model->storeId;
        $notifModel->recipientType = 'customer';
        $notifModel->channel = 'whatsapp';
        $notifModel->recipientAddress = $model->customerPhone;
        $notifModel->title = $model->title;
        $notifModel->message = $model->message;
        
        self::send($notifModel);
    }

    public static function sendToMerchant($storeId, $title, $message) {
        // Fetch merchant email & phone (or upi id as substitute if no phone)
        $db = Database::getConnection();
        $stmt = $db->prepare('
            SELECT m.email, u.phone 
            FROM qfc_stores s 
            JOIN qfc_merchants m ON s.merchant_id = m.id 
            JOIN qfc_users u ON m.user_id = u.id 
            WHERE s.id = ?
        ');
        $stmt->execute([$storeId]);
        $merchant = $stmt->fetch();

        if ($merchant) {
            // Send WhatsApp
            $waModel = new NotificationModel();
            $waModel->storeId = $storeId;
            $waModel->recipientType = 'merchant';
            $waModel->channel = 'whatsapp';
            $waModel->recipientAddress = $merchant['phone'];
            $waModel->title = $title;
            $waModel->message = $message;
            self::send($waModel);
            
            // Send Email
            if (!empty($merchant['email'])) {
                $emailModel = new NotificationModel();
                $emailModel->storeId = $storeId;
                $emailModel->recipientType = 'merchant';
                $emailModel->channel = 'email';
                $emailModel->recipientAddress = $merchant['email'];
                $emailModel->title = $title;
                $emailModel->message = $message;
                self::send($emailModel);
            }
        }
    }
}
