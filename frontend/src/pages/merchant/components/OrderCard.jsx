import React, { useState } from 'react';
import { Card, Typography, Space, Tag, Divider, Button, Modal, Input } from 'antd';
import { CheckCircleOutlined, PayCircleOutlined } from '@ant-design/icons';
import api from '../../../api/api';

const { Title, Text } = Typography;

const OrderCard = ({ order, updateStatus }) => {
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isCancelModalVisible, setIsCancelModalVisible] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const getStatusColor = (status) => {
    switch (status) {
      case 'PLACED': return 'gold';
      case 'ACCEPTED': return 'cyan';
      case 'PREPARING': return 'orange';
      case 'READY_FOR_PICKUP': return 'green';
      case 'COMPLETED': return 'purple';
      default: return 'default';
    }
  };

  const isPlaced = order.status === 'PLACED';
  let timingText = 'ASAP';
  if (order.pickup_type === 'SCHEDULED' && order.pickup_time) {
    timingText = `${new Date(order.pickup_time).toLocaleString([], { hour: '2-digit', minute: '2-digit' })} (Scheduled)`;
  }
  
  const fulfillmentType = order.delivery_type === 'DELIVERY' ? 'Door Delivery' : 'Store Pickup';

  const handleUpiClick = () => {
    setIsModalVisible(true);
  };

  const handleCloseModal = () => {
    setIsModalVisible(false);
  };

  const showCancelModal = () => {
    setCancelReason('');
    setIsCancelModalVisible(true);
  };

  const handleCancelOrder = () => {
    if (!cancelReason.trim()) {
      message.error('Please provide a reason for cancellation');
      return;
    }
    updateStatus(order.id, 'CANCELLED', cancelReason.trim());
    setIsCancelModalVisible(false);
  };

  return (
    <>
      <Card style={{ borderRadius: 16, borderColor: isPlaced ? '#fadb14' : '#e8e8e8', boxShadow: isPlaced ? '0 4px 12px rgba(250, 219, 20, 0.15)' : '0 2px 8px rgba(0,0,0,0.04)' }} bodyStyle={{ padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <Title level={4} style={{ margin: 0, color: '#1f2937' }}>Order #QFC-{order.id}</Title>
            <Text type="secondary" style={{ fontSize: 13 }}>Customer: {order.customer_phone || 'Unknown'} • Timing: <strong>{timingText}</strong></Text>
          </div>
          <Space>
            {order.payment_method === 'UPI' && (
              <Tag 
                color="blue" 
                icon={<PayCircleOutlined />} 
                style={{ padding: '4px 8px', borderRadius: 12, cursor: 'pointer' }}
                onClick={handleUpiClick}
              >
                UPI Receipt
              </Tag>
            )}
            {order.payment_method === 'COD' && <Tag color="green" style={{ padding: '4px 8px', borderRadius: 12 }}>COD</Tag>}
            <Tag color={getStatusColor(order.status)} style={{ padding: '4px 12px', borderRadius: 12, fontWeight: 'bold' }}>{order.status.replace(/_/g, ' ')}</Tag>
          </Space>
        </div>

        <Divider style={{ margin: '16px 0', borderColor: '#f0f0f0' }} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {order.items && order.items.map(item => (
            <div key={item.product_id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15 }}>
              <Text><strong style={{ display: 'inline-block', width: 30 }}>{item.quantity}x</strong> {item.name}</Text>
              <Text>₹{(item.price * item.quantity).toFixed(2)}</Text>
            </div>
          ))}
        </div>

        {parseFloat(order.tax_amount) > 0 && (
          <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px dashed #f0f0f0' }}>
            {order.tax_details && Object.entries(JSON.parse(order.tax_details)).map(([name, amount]) => (
              <div key={name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <Text type="secondary">{name}</Text>
                <Text type="secondary">₹{parseFloat(amount).toFixed(2)}</Text>
              </div>
            ))}
          </div>
        )}

        {order.notes && (
          <div style={{ background: '#fffbe6', padding: '10px 14px', marginTop: 16, borderRadius: 8 }}>
            <Text style={{ color: '#d48806' }}><strong style={{ color: '#ad6800' }}>Notes:</strong> {order.notes}</Text>
          </div>
        )}

        <div style={{ background: order.delivery_type === 'DELIVERY' ? '#e6f4ff' : '#f6ffed', padding: '10px 14px', marginTop: 12, borderRadius: 8, border: `1px solid ${order.delivery_type === 'DELIVERY' ? '#91caff' : '#b7eb8f'}` }}>
          <Text strong style={{ color: order.delivery_type === 'DELIVERY' ? '#0050b3' : '#389e0d' }}>
            {order.delivery_type === 'DELIVERY' ? '🚚 Door Delivery' : '🏪 Store Pickup'}
          </Text>
          {order.delivery_type === 'DELIVERY' && order.delivery_address && (
            <div style={{ marginTop: 4 }}>
              <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>Delivery Address:</Text>
              <Text>{order.delivery_address}</Text>
            </div>
          )}
        </div>

        <Divider style={{ margin: '16px 0', borderColor: '#f0f0f0' }} />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <Text type="secondary" style={{ display: 'block', fontSize: 12, marginBottom: -4 }}>Order Total</Text>
            <Title level={3} style={{ margin: 0 }}>₹{order.total_amount}</Title>
          </div>

          <Space size="middle">
            {order.status === 'PLACED' && (
              <>
                <Button size="large" danger type="primary" onClick={showCancelModal} style={{ borderRadius: 20, background: '#ef4444' }}>Cancel</Button>
                <Button size="large" type="primary" onClick={() => updateStatus(order.id, 'ACCEPTED')} style={{ borderRadius: 20, background: '#4f46e5', borderColor: '#4f46e5' }}>Accept Order</Button>
              </>
            )}
            {order.status === 'ACCEPTED' && <Button size="large" type="primary" onClick={() => updateStatus(order.id, 'PREPARING')} style={{ borderRadius: 20, background: '#f59e0b', borderColor: '#f59e0b' }}>Mark Preparing</Button>}
            {order.status === 'PREPARING' && <Button size="large" type="primary" onClick={() => updateStatus(order.id, 'READY_FOR_PICKUP')} style={{ borderRadius: 20, background: '#10b981', borderColor: '#10b981' }}>Mark Ready</Button>}
            {order.status === 'READY_FOR_PICKUP' && <Button size="large" type="primary" icon={<CheckCircleOutlined />} onClick={() => updateStatus(order.id, 'COMPLETED')} style={{ borderRadius: 20, background: '#4f46e5', borderColor: '#4f46e5' }}>Handover & Complete</Button>}
          </Space>
        </div>
      </Card>

      <Modal 
        title={`UPI Receipt - Order #QFC-${order.id}`} 
        open={isModalVisible} 
        onCancel={handleCloseModal} 
        footer={null}
        centered
        destroyOnClose
      >
        {order.payment_screenshot ? (
          <img 
            src={`${api.defaults.baseURL.replace('/api', '')}${order.payment_screenshot}`} 
            alt="UPI Receipt" 
            style={{ width: '100%', maxHeight: '70vh', objectFit: 'contain' }} 
          />
        ) : (
          <Text type="secondary">No receipt uploaded.</Text>
        )}
      </Modal>

      <Modal
        title={`Cancel Order #QFC-${order.id}`}
        open={isCancelModalVisible}
        onOk={handleCancelOrder}
        onCancel={() => setIsCancelModalVisible(false)}
        okText="Confirm Cancellation"
        okButtonProps={{ danger: true }}
        centered
        destroyOnClose
      >
        <Typography.Text style={{ display: 'block', marginBottom: 8 }}>
          Please provide a reason for cancelling this order. This will be shown to the customer.
        </Typography.Text>
        <Input.TextArea 
          rows={3} 
          placeholder="e.g., Items out of stock, Store closing early..." 
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
        />
      </Modal>
    </>
  );
};

export default OrderCard;
