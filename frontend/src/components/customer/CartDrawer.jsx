import React from 'react';
import { Drawer, List, Button, Typography, Divider } from 'antd';
import { PlusOutlined, MinusOutlined, LoginOutlined, ShoppingCartOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';

const { Text, Title } = Typography;

const CartDrawer = ({ 
  isOpen, 
  onClose, 
  cart, 
  storeInfo, 
  totalAmount, 
  onUpdateQuantity, 
  subdomain
}) => {
  const navigate = useNavigate();

  const handleCheckoutClick = () => {
    onClose();
    const token = localStorage.getItem('customer_token');
    const role = localStorage.getItem('role');
    
    // In our auth setup, DevLogin sets 'token' and 'has_store'. 
    // Wait, the API returns 'role'. DevLogin sets role? No, DevLogin sets `has_store`, `store_role`. 
    // We can just decode token or just check if token exists. If it exists, they are logged in.
    if (token) {
      navigate(`/store/${subdomain}/checkout`);
    } else {
      navigate(`/login?redirect=/store/${subdomain}/checkout`);
    }
  };

  const getItemTax = (item) => {
    const slabId = item.tax_slab_id;
    if (slabId && Array.isArray(storeInfo?.tax_slabs)) {
      const slab = storeInfo.tax_slabs.find(s => s.id == slabId);
      if (slab && slab.total_rate) {
        return ((item.price * item.quantity) * slab.total_rate) / 100;
      }
    }
    return 0;
  };

  const getTaxCalculations = () => {
    let totalTaxAmount = 0;
    if (!Array.isArray(cart)) return totalTaxAmount;

    cart.forEach(item => {
      const slabId = item.tax_slab_id;
      if (slabId && Array.isArray(storeInfo?.tax_slabs)) {
        const slab = storeInfo.tax_slabs.find(s => s.id == slabId);
        if (slab) {
          const itemTotal = item.price * item.quantity;
          if (slab.total_rate) {
             totalTaxAmount += (itemTotal * slab.total_rate) / 100;
          }
        }
      }
    });
    return totalTaxAmount;
  };

  const totalTaxAmount = getTaxCalculations();
  const grandTotal = totalAmount + totalTaxAmount;

  return (
    <Drawer 
      title={<Title level={4} style={{ margin: 0 }}>Your Cart</Title>} 
      placement="right" 
      onClose={onClose} 
      open={isOpen} 
      width={window.innerWidth < 600 ? '100%' : 400}
      bodyStyle={{ padding: '0 24px 24px', display: 'flex', flexDirection: 'column' }}
      headerStyle={{ borderBottom: 'none', padding: '24px 24px 8px' }}
    >
      {cart.length === 0 ? (
        <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <Text type="secondary">Your cart is empty.</Text>
        </div>
      ) : (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ flex: 1, overflowY: 'auto' }}>
            <List
              itemLayout="horizontal"
              dataSource={cart}
              renderItem={item => (
                <List.Item
                  style={{ borderBottom: '1px solid #f0f0f0', padding: '16px 0' }}
                  actions={[
                    <div style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      background: '#fff1f0', 
                      borderRadius: 8,
                      border: '1px solid #ffccc7',
                      overflow: 'hidden'
                    }}>
                      <Button type="text" icon={<MinusOutlined style={{ fontSize: 12, color: '#ff4d4f' }} />} onClick={() => onUpdateQuantity(item.product_id, -1)} style={{ width: 28, height: 28, padding: 0 }} />
                      <Text strong style={{ width: 20, textAlign: 'center', color: '#cf1322' }}>{item.quantity}</Text>
                      <Button type="text" icon={<PlusOutlined style={{ fontSize: 12, color: '#ff4d4f' }} />} onClick={() => onUpdateQuantity(item.product_id, 1)} style={{ width: 28, height: 28, padding: 0 }} disabled={item.quantity >= item.stock_quantity} />
                    </div>
                  ]}
                >
                  <List.Item.Meta 
                    title={<Text strong>{item.name}</Text>} 
                    description={
                      <div>
                        <Text type="secondary">₹{item.price}</Text>
                        {getItemTax(item) > 0 && (
                          <div style={{ fontSize: 12, color: '#8c8c8c', marginTop: 2 }}>
                            + ₹{getItemTax(item).toFixed(2)} Tax
                          </div>
                        )}
                      </div>
                    } 
                  />
                  <div style={{ marginRight: 16, textAlign: 'right' }}>
                    <Text strong>₹{(item.price * item.quantity).toFixed(2)}</Text>
                  </div>
                </List.Item>
              )}
            />

            <div style={{ background: '#fafafa', padding: 16, borderRadius: 12, marginTop: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: totalTaxAmount > 0 ? 8 : 0 }}>
                <Text>Item Total</Text>
                <Text>₹{totalAmount.toFixed(2)}</Text>
              </div>
              {totalTaxAmount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <Text>Taxes</Text>
                  <Text>₹{totalTaxAmount.toFixed(2)}</Text>
                </div>
              )}
              <Divider style={{ margin: '8px 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text strong style={{ fontSize: 16 }}>Grand Total</Text>
                <Title level={4} style={{ margin: 0, color: '#1677ff' }}>₹{grandTotal.toFixed(2)}</Title>
              </div>
            </div>
          </div>
          
          <div style={{ paddingTop: 16, marginTop: 'auto', background: '#fff', borderTop: '1px solid #f0f0f0' }}>
            <Button 
              type="primary" 
              size="large" 
              block 
              disabled={!storeInfo.is_open} 
              onClick={handleCheckoutClick}
              icon={localStorage.getItem('customer_token') ? <ShoppingCartOutlined /> : <LoginOutlined />}
              style={{ height: 50, borderRadius: 25, fontSize: 16, fontWeight: 'bold' }}
            >
              {localStorage.getItem('customer_token') ? `Process to Checkout • ₹${grandTotal.toFixed(2)}` : `Login to Checkout`}
            </Button>
          </div>
        </div>
      )}
    </Drawer>
  );
};

export default CartDrawer;
