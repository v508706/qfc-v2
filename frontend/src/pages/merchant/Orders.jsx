import React, { useState, useEffect, useCallback } from 'react';
import { message, Pagination, Spin, Typography } from 'antd';
import api from '../../api/api';

import OrderHeader from './components/OrderHeader';
import OrderFilters from './components/OrderFilters';
import OrderCard from './components/OrderCard';

const { Text } = Typography;

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [settings, setSettings] = useState(null);
  const [filter, setFilter] = useState('ALL');
  const [scheduledOnly, setScheduledOnly] = useState(false);
  const [counts, setCounts] = useState({});
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  const filterRef = React.useRef(filter);
  const scheduledRef = React.useRef(scheduledOnly);
  const pageRef = React.useRef(page);
  const prevOrdersRef = React.useRef([]);

  const fetchData = async (f, p, showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const [ordersRes, settingsRes, countsRes] = await Promise.all([
        api.get('/orders', { params: { status: f, scheduled_only: scheduledRef.current ? 1 : 0, page: p, limit: 20 } }),
        api.get('/settings'),
        api.get('/orders/counts', { params: { scheduled_only: scheduledRef.current ? 1 : 0 } })
      ]);
      const newOrders = ordersRes.data.data;
      const newSettings = settingsRes.data;
      
      // Notification Logic
      if (!showLoading && newSettings.browser_notifications === 1 && 'Notification' in window && Notification.permission === 'granted') {
        newOrders.forEach(order => {
          const prevOrder = prevOrdersRef.current.find(o => o.id === order.id);
          if (!prevOrder) {
            // New order
            new Notification('New Order Received!', { body: `Order #QFC-${order.id} for ₹${order.total_amount} arrived.` });
          } else if (prevOrder.status !== order.status) {
            // Status changed (probably by customer cancelling or system)
            // Note: Merchant mostly changes status themselves, but just in case
            if (order.status === 'CANCELLED') {
              new Notification('Order Cancelled', { body: `Order #QFC-${order.id} was cancelled.` });
            }
          }
        });
      }
      
      prevOrdersRef.current = newOrders;
      setOrders(newOrders);
      setTotal(ordersRes.data.meta.total);
      setSettings(newSettings);
      setCounts(countsRes.data);
    } catch (err) {
      message.error('Failed to load data');
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(filterRef.current, pageRef.current, true);
    const interval = setInterval(() => {
      fetchData(filterRef.current, pageRef.current, false);
    }, 30000); // Polling every 30s
    return () => clearInterval(interval);
  }, []);

  const updateSetting = async (key, value) => {
    if (!settings) return;
    const newSettings = { ...settings, [key]: value ? 1 : 0 };
    setSettings(newSettings);
    try {
      await api.put('/settings', newSettings);
      message.success('Settings updated');
    } catch (err) {
      message.error('Failed to update setting');
      fetchData(filterRef.current, pageRef.current, false); // revert
    }
  };

  const updateStatus = async (id, status, cancelReason = null) => {
    try {
      await api.put(`/orders/${id}/status`, { status, cancel_reason: cancelReason });
      message.success('Order status updated');
      fetchData(filterRef.current, pageRef.current, false);
    } catch (err) {
      message.error('Failed to update status');
    }
  };

  const handleFilterChange = (e) => {
    const newFilter = e.target.value;
    setFilter(newFilter);
    filterRef.current = newFilter;
    setPage(1);
    pageRef.current = 1;
    setLoading(true);
    
    setTimeout(() => {
      fetchData(newFilter, 1, true);
    }, 0);
  };

  const toggleScheduledOnly = (checked) => {
    setScheduledOnly(checked);
    scheduledRef.current = checked;
    setPage(1);
    pageRef.current = 1;
    setLoading(true);

    setTimeout(() => {
      fetchData(filterRef.current, 1, true);
    }, 0);
  };

  const handlePageChange = (p) => {
    setPage(p);
    pageRef.current = p;
    setLoading(true);

    setTimeout(() => {
      fetchData(filterRef.current, p, true);
    }, 0);
  };

  return (
    <div>
      <OrderHeader 
        settings={settings} 
        updateSetting={updateSetting} 
      />

      <OrderFilters 
        filter={filter} 
        handleFilterChange={handleFilterChange} 
        counts={counts} 
        scheduledOnly={scheduledOnly} 
        toggleScheduledOnly={toggleScheduledOnly} 
      />

      <Spin spinning={loading} tip="Loading orders..." size="large">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 24, minHeight: 200, filter: loading ? 'blur(5px)' : 'none', transition: 'filter 0.2s ease-in-out' }}>
          {!loading && orders.length === 0 && (
            <div style={{ textAlign: 'center', padding: 40, background: '#fff', borderRadius: 12 }}>
              <Text type="secondary">No orders found.</Text>
            </div>
          )}
          {orders.map(order => (
            <OrderCard 
              key={order.id} 
              order={order} 
              updateStatus={updateStatus} 
            />
          ))}
        </div>
      </Spin>

      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <Pagination
          current={page}
          pageSize={20}
          total={total}
          onChange={handlePageChange}
          hideOnSinglePage
        />
      </div>
    </div>
  );
};

export default Orders;
