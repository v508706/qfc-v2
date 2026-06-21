import React, { useState, useEffect } from 'react';
import { Layout, Typography, Card, List, Tag, Button, Spin, message, Row, Col, Select, DatePicker, Empty } from 'antd';
import { ArrowLeftOutlined, FilterOutlined, ShopOutlined, CalendarOutlined, ClockCircleOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import isBetween from 'dayjs/plugin/isBetween';
import api from '../../api/api';

dayjs.extend(isBetween);

const { Header, Content } = Layout;
const { Title, Text } = Typography;
const { RangePicker } = DatePicker;
const { Option } = Select;
import { Modal, Divider } from 'antd';

const CustomerOrders = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  
  // Filters
  const [shops, setShops] = useState([]);
  const [selectedShop, setSelectedShop] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState([]);
  const [dateRange, setDateRange] = useState(null);
  const [sortBy, setSortBy] = useState('date_desc');
  
  // Modal state
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const prevOrdersRef = React.useRef([]);

  useEffect(() => {
    if ('Notification' in window) {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    // Authentication Check
    if (!localStorage.getItem('customer_token')) {
      navigate('/login?redirect=/orders');
      return;
    }

    const fetchOrders = async (showLoading = true) => {
      try {
        const res = await api.get('/storefront/orders');
        const newOrders = res.data;

        // Notification Logic
        if (!showLoading && 'Notification' in window && Notification.permission === 'granted') {
          newOrders.forEach(order => {
            const prevOrder = prevOrdersRef.current.find(o => o.id === order.id);
            if (prevOrder && prevOrder.status !== order.status) {
              new Notification('Order Status Update', { body: `Your order #QFC-${order.id} is now ${order.status}` });
            }
          });
        }
        
        prevOrdersRef.current = newOrders;
        setOrders(newOrders);

        // Extract unique shops for the filter dropdown
        const uniqueShops = [];
        const shopMap = new Map();
        newOrders.forEach(order => {
          if (!shopMap.has(order.store_id)) {
            shopMap.set(order.store_id, true);
            uniqueShops.push({ id: order.store_id, name: order.store_name, subdomain: order.store_subdomain });
          }
        });
        setShops(uniqueShops);

      } catch (err) {
        if (showLoading) message.error('Failed to load your orders');
        console.error(err);
      } finally {
        if (showLoading) setLoading(false);
      }
    };

    fetchOrders(true);
    
    const interval = setInterval(() => {
      fetchOrders(false);
    }, 30000); // Poll every 30s
    
    return () => clearInterval(interval);
  }, [navigate]);

  // Apply Filters and Sorting
  let filteredOrders = orders.filter(order => {
    // Status Filter
    if (selectedStatus.length > 0 && !selectedStatus.includes(order.status)) {
      return false;
    }
    
    // Shop Filter
    if (selectedShop !== 'all' && order.store_id !== selectedShop) {
      return false;
    }

    // Date Filter
    if (dateRange && dateRange[0] && dateRange[1]) {
      const orderDate = dayjs(order.created_at);
      if (!orderDate.isBetween(dateRange[0], dateRange[1], 'day', '[]')) {
        return false;
      }
    }

    return true;
  });

  // Apply Sorting
  filteredOrders.sort((a, b) => {
    if (sortBy === 'date_desc') return new Date(b.created_at) - new Date(a.created_at);
    if (sortBy === 'date_asc') return new Date(a.created_at) - new Date(b.created_at);
    if (sortBy === 'amount_desc') return b.total_amount - a.total_amount;
    if (sortBy === 'amount_asc') return a.total_amount - b.total_amount;
    return 0;
  });

  const getStatusColor = (status) => {
    switch(status) {
      case 'PENDING': return 'blue';
      case 'ACCEPTED': return 'cyan';
      case 'READY': return 'gold';
      case 'COMPLETED': return 'green';
      case 'CANCELLED': return 'red';
      default: return 'default';
    }
  };

  const handleOrderClick = (order) => {
    setSelectedOrder(order);
    setIsModalVisible(true);
  };

  const handleReorder = (order) => {
    navigate(`/store/${order.store_subdomain}/checkout?reorder=${order.id}`);
  };

  if (loading) {
    return <div style={{ height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', background: '#f5f5f5' }}><Spin size="large" /></div>;
  }

  return (
    <Layout style={{ minHeight: '100vh', background: '#f5f5f5' }}>
      <Header style={{ background: 'white', padding: '0 24px', display: 'flex', alignItems: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', position: 'sticky', top: 0, zIndex: 10 }}>
        <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate('/stores')} style={{ marginRight: 16 }} />
        <Title level={4} style={{ margin: 0 }}>My Orders</Title>
      </Header>
      
      <Content style={{ padding: '24px 16px', maxWidth: 800, margin: '0 auto', width: '100%' }}>
        <Card style={{ marginBottom: 24, borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }} bodyStyle={{ padding: 16 }}>
          <Row gutter={[16, 16]} align="middle">
            <Col xs={24} sm={12} md={6}>
              <Text type="secondary" style={{ display: 'block', marginBottom: 4 }}><ShopOutlined /> Shop</Text>
              <Select value={selectedShop} onChange={setSelectedShop} style={{ width: '100%' }}>
                <Option value="all">All Shops</Option>
                {shops.map(s => <Option key={s.id} value={s.id}>{s.name}</Option>)}
              </Select>
            </Col>
            <Col xs={24} sm={12} md={8}>
              <Text type="secondary" style={{ display: 'block', marginBottom: 4 }}><FilterOutlined /> Status</Text>
              <Select 
                mode="multiple" 
                value={selectedStatus} 
                onChange={setSelectedStatus} 
                style={{ width: '100%' }}
                placeholder="All Statuses"
                maxTagCount="responsive"
              >
                <Option value="PENDING">Pending</Option>
                <Option value="ACCEPTED">Accepted</Option>
                <Option value="READY">Ready</Option>
                <Option value="COMPLETED">Completed</Option>
                <Option value="CANCELLED">Cancelled</Option>
              </Select>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Text type="secondary" style={{ display: 'block', marginBottom: 4 }}><CalendarOutlined /> Date Range</Text>
              <RangePicker style={{ width: '100%' }} onChange={setDateRange} />
            </Col>
            <Col xs={24} sm={12} md={4}>
              <Text type="secondary" style={{ display: 'block', marginBottom: 4 }}>Sort By</Text>
              <Select value={sortBy} onChange={setSortBy} style={{ width: '100%' }}>
                <Option value="date_desc">Newest First</Option>
                <Option value="date_asc">Oldest First</Option>
                <Option value="amount_desc">Amount: High-Low</Option>
                <Option value="amount_asc">Amount: Low-High</Option>
              </Select>
            </Col>
          </Row>
        </Card>

        {filteredOrders.length === 0 ? (
          <Card style={{ borderRadius: 12, textAlign: 'center', padding: '40px 0' }}>
            <Empty description={<Text type="secondary">No orders found matching your filters</Text>} />
          </Card>
        ) : (
          <List
            grid={{ gutter: 16, column: 1 }}
            dataSource={filteredOrders}
            pagination={{
              pageSize: 10,
              showSizeChanger: false,
              align: 'center'
            }}
            renderItem={order => (
              <List.Item>
                <Card 
                  hoverable 
                  onClick={() => handleOrderClick(order)}
                  style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.04)', border: 'none' }}
                  bodyStyle={{ padding: 20 }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <ShopOutlined style={{ color: '#1677ff' }} />
                        <Text 
                          strong 
                          style={{ fontSize: 16, cursor: 'pointer', color: '#1677ff' }}
                          onClick={(e) => { e.stopPropagation(); navigate(`/store/${order.store_subdomain}`); }}
                          className="hover-underline"
                        >
                          {order.store_name}
                        </Text>
                        <Text type="secondary" style={{ fontSize: 13 }}>• #{order.id}</Text>
                      </div>
                      <div style={{ marginTop: 4 }}>
                        <Text type="secondary" style={{ fontSize: 13, marginRight: 16 }}>
                          <ClockCircleOutlined /> {dayjs(order.created_at).format('MMM D, YYYY - h:mm A')}
                        </Text>
                        <Text strong style={{ color: '#1677ff', marginRight: 16 }}>₹{order.total_amount}</Text>
                      </div>
                      <div style={{ marginTop: 4 }}>
                        <Text type="secondary" style={{ fontSize: 13 }}>
                          <span style={{ 
                            display: 'inline-block', 
                            padding: '2px 8px', 
                            background: '#f0f0f0', 
                            borderRadius: 4, 
                            marginRight: 8 
                          }}>
                            {order.delivery_type === 'DELIVERY' ? 'Door Delivery' : 'Store Pickup'}
                          </span>
                          {order.pickup_type === 'SCHEDULED' && !['COMPLETED', 'CANCELLED'].includes(order.status) ? `Scheduled: ${dayjs(order.pickup_time).format('MMM D, h:mm A')}` : ''}
                        </Text>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <Tag color={getStatusColor(order.status)} style={{ margin: 0, padding: '4px 12px', borderRadius: 16, fontWeight: 'bold' }}>
                        {order.status}
                      </Tag>
                      <Button 
                        type="default" 
                        onClick={(e) => { e.stopPropagation(); handleOrderClick(order); }}
                        style={{ borderRadius: 8 }}
                      >
                        View Details
                      </Button>
                      <Button 
                        type="primary" 
                        onClick={(e) => { e.stopPropagation(); handleReorder(order); }}
                        style={{ borderRadius: 8 }}
                      >
                        Reorder
                      </Button>
                    </div>
                  </div>
                </Card>
              </List.Item>
            )}
          />
        )}
      </Content>

      <Modal
        title={<div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><ShopOutlined /> {selectedOrder?.store_name}</div>}
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        footer={[
          <Button key="store" onClick={() => { setIsModalVisible(false); navigate(`/store/${selectedOrder?.store_subdomain}`); }}>
            Visit Store
          </Button>,
          <Button key="reorder" type="primary" onClick={() => { setIsModalVisible(false); handleReorder(selectedOrder); }}>
            Reorder
          </Button>,
          <Button key="close" onClick={() => setIsModalVisible(false)}>
            Close
          </Button>
        ]}
        centered
        width={600}
      >
        {selectedOrder && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text type="secondary">{dayjs(selectedOrder.created_at).format('MMMM D, YYYY - h:mm A')}</Text>
              <Tag color={getStatusColor(selectedOrder.status)}>{selectedOrder.status}</Tag>
            </div>

            <div style={{ background: '#e6f4ff', padding: 12, borderRadius: 8, marginBottom: 16, border: '1px solid #91caff' }}>
              <Text strong style={{ color: '#0050b3' }}>
                {selectedOrder.delivery_type === 'DELIVERY' ? '🚚 Door Delivery' : '🏪 Store Pickup'}
              </Text>
              <div style={{ marginTop: 4 }}>
                <Text>
                  Timing: <Text strong>{selectedOrder.pickup_type === 'SCHEDULED' ? dayjs(selectedOrder.pickup_time).format('MMMM D, YYYY - h:mm A') : 'ASAP'}</Text>
                </Text>
              </div>
              {selectedOrder.delivery_type === 'DELIVERY' && selectedOrder.delivery_address && (
                <div style={{ marginTop: 8 }}>
                  <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>Delivery Address:</Text>
                  <Text>{selectedOrder.delivery_address}</Text>
                </div>
              )}
            </div>
            
            <div style={{ background: '#fafafa', padding: 16, borderRadius: 8, marginBottom: 16 }}>
              <Text strong style={{ display: 'block', marginBottom: 12 }}>Order Items</Text>
              {selectedOrder.items && selectedOrder.items.length > 0 ? (
                selectedOrder.items.map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <Text>{item.quantity} x {item.name}</Text>
                    <Text strong>₹{(item.unit_price * item.quantity).toFixed(2)}</Text>
                  </div>
                ))
              ) : (
                <Text type="secondary">No items found for this order.</Text>
              )}
            </div>

            <div style={{ background: '#fafafa', padding: 16, borderRadius: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <Text>Item Total</Text>
                <Text>₹{selectedOrder.items?.reduce((sum, i) => sum + (i.unit_price * i.quantity), 0).toFixed(2)}</Text>
              </div>
              {selectedOrder.tax_amount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <Text type="secondary">Taxes</Text>
                  <Text type="secondary">₹{parseFloat(selectedOrder.tax_amount).toFixed(2)}</Text>
                </div>
              )}
              <Divider style={{ margin: '8px 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <Text strong>Grand Total</Text>
                <Text strong style={{ color: '#1677ff' }}>₹{selectedOrder.total_amount}</Text>
              </div>
            </div>
            
            {selectedOrder.notes && (
              <div style={{ marginTop: 16 }}>
                <Text type="secondary" style={{ display: 'block', marginBottom: 4 }}>Delivery Instructions</Text>
                <Text>{selectedOrder.notes}</Text>
              </div>
            )}
            
            {selectedOrder.cancel_reason && (
              <div style={{ marginTop: 16, background: '#fff1f0', padding: 12, borderRadius: 8, border: '1px solid #ffa39e' }}>
                <Text type="danger" strong style={{ display: 'block', marginBottom: 4 }}>Cancellation Reason</Text>
                <Text type="danger">{selectedOrder.cancel_reason}</Text>
              </div>
            )}
          </div>
        )}
      </Modal>
    </Layout>
  );
};

export default CustomerOrders;
