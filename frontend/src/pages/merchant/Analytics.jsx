import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Select, Typography, Table, message } from 'antd';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts';
import api from '../../api/api';

const { Title } = Typography;
const { Option } = Select;

const Analytics = () => {
  const [salesData, setSalesData] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [period, setPeriod] = useState('daily');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchSalesData();
    fetchTopProducts();
  }, [period]);

  const fetchSalesData = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/analytics/sales?period=${period}`);
      setSalesData(res.data);
    } catch (err) {
      message.error('Failed to load sales trends');
    } finally {
      setLoading(false);
    }
  };

  const fetchTopProducts = async () => {
    try {
      const res = await api.get('/analytics/products');
      setTopProducts(res.data);
    } catch (err) {
      message.error('Failed to load top products');
    }
  };

  const productColumns = [
    { title: 'Product Name', dataIndex: 'name', key: 'name' },
    { title: 'Total Sold', dataIndex: 'total_sold', key: 'total_sold', align: 'right' },
    { title: 'Revenue Generated', dataIndex: 'revenue', key: 'revenue', align: 'right', render: val => `₹${parseFloat(val).toFixed(2)}` },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <Title level={2} style={{ margin: 0 }}>Advanced Analytics</Title>
        <Select value={period} onChange={setPeriod} style={{ width: 150 }}>
          <Option value="daily">Last 7 Days</Option>
          <Option value="monthly">Last 12 Months</Option>
        </Select>
      </div>

      <Row gutter={[24, 24]}>
        <Col span={24}>
          <Card title="Sales Trends (Revenue)" loading={loading}>
            <div style={{ width: '100%', height: 350 }}>
              <ResponsiveContainer>
                <LineChart data={salesData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip formatter={(value) => `₹${value}`} />
                  <Legend />
                  <Line type="monotone" dataKey="revenue" stroke="#1677ff" activeDot={{ r: 8 }} strokeWidth={3} name="Revenue" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title="Order Volume Trends" loading={loading}>
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <BarChart data={salesData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="orders" fill="#52c41a" name="Number of Orders" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title="Top 5 Best-Selling Products">
            <Table
              dataSource={topProducts}
              columns={productColumns}
              rowKey="id"
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Analytics;
