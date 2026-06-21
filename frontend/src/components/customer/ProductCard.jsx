import React from 'react';
import { Card, Button, Typography, Grid } from 'antd';
import { PlusOutlined, MinusOutlined, PictureOutlined } from '@ant-design/icons';

const { Text, Title } = Typography;
const { useBreakpoint } = Grid;

const ProductCard = ({ product, cartItem, onAdd, onUpdate, storeOpen }) => {
  const screens = useBreakpoint();
  const isMobile = !screens.sm; // If it's xs, it's mobile

  const isOutOfStock = !product.is_available || product.stock_quantity <= 0;
  const quantity = cartItem ? cartItem.quantity : 0;

  const imageNode = (
    <div style={{ 
      width: isMobile ? 120 : '100%', 
      minWidth: isMobile ? 120 : '100%',
      height: isMobile ? 120 : 160, 
      background: '#f9f9f9', 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center',
      position: 'relative',
      borderRight: isMobile ? '1px solid #f0f0f0' : 'none',
      borderBottom: isMobile ? 'none' : '1px solid #f0f0f0',
    }}>
      {product.image_url ? (
        <img 
          alt={product.name} 
          src={product.image_url} 
          style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: isOutOfStock ? 0.5 : 1 }} 
        />
      ) : (
        <PictureOutlined style={{ fontSize: isMobile ? 32 : 48, color: '#e0e0e0' }} />
      )}
      {isOutOfStock && (
        <div style={{ position: 'absolute', bottom: 4, left: 4, background: 'rgba(255, 77, 79, 0.9)', color: 'white', padding: '2px 6px', borderRadius: 4, fontSize: 10, fontWeight: 'bold' }}>
          Out of Stock
        </div>
      )}
    </div>
  );

  return (
    <Card 
      hoverable 
      bodyStyle={{ padding: isMobile ? '12px 12px 12px 0' : 12, display: 'flex', flexDirection: 'column', flex: 1 }}
      style={{ 
        height: '100%', 
        display: 'flex', 
        flexDirection: isMobile ? 'row' : 'column',
        borderRadius: 16,
        overflow: 'hidden',
        border: '1px solid #f0f0f0',
        boxShadow: '0 4px 12px rgba(0,0,0,0.03)'
      }}
    >
      {imageNode}
      
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: isMobile ? '0 0 0 12px' : 0 }}>
        <div style={{ flex: 1 }}>
          <Title level={5} style={{ margin: 0, fontSize: isMobile ? 15 : 16, lineHeight: 1.3, opacity: isOutOfStock ? 0.5 : 1, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
            {product.name}
          </Title>
          <Text type="secondary" style={{ fontSize: 13, display: 'block', marginTop: 4 }}>
            {product.unit || 'piece'}
          </Text>
          {!isMobile && product.description && (
            <Text type="secondary" style={{ fontSize: 12, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', marginTop: 4, lineHeight: 1.4 }}>
              {product.description}
            </Text>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: isMobile ? 8 : 16 }}>
          <Text strong style={{ fontSize: isMobile ? 15 : 16, opacity: isOutOfStock ? 0.5 : 1 }}>₹{product.price}</Text>
          
          {quantity > 0 ? (
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              background: '#fff1f0', 
              borderRadius: 8,
              border: '1px solid #ffccc7',
              overflow: 'hidden'
            }}>
              <Button 
                type="text" 
                icon={<MinusOutlined style={{ fontSize: 12, color: '#ff4d4f' }} />} 
                onClick={() => onUpdate(product.id, -1)} 
                style={{ width: 28, height: 28, padding: 0 }}
              />
              <Text strong style={{ width: 20, textAlign: 'center', color: '#cf1322', fontSize: 13 }}>{quantity}</Text>
              <Button 
                type="text" 
                icon={<PlusOutlined style={{ fontSize: 12, color: '#ff4d4f' }} />} 
                onClick={() => onUpdate(product.id, 1)} 
                style={{ width: 28, height: 28, padding: 0 }}
                disabled={quantity >= product.stock_quantity}
              />
            </div>
          ) : (
            <Button 
              type="primary" 
              ghost 
              size={isMobile ? "small" : "middle"}
              style={{ borderRadius: 6, fontWeight: 'bold', borderColor: '#ffccc7', color: '#ff4d4f' }}
              onClick={() => onAdd(product)}
              disabled={isOutOfStock || !storeOpen}
            >
              ADD
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
};

export default ProductCard;
