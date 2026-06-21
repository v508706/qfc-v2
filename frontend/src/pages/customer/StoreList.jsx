import React, { useState, useEffect } from 'react';
import { Layout, Typography, Card, Row, Col, Spin, message, Button, Input } from 'antd';
import { ShopOutlined, SearchOutlined, ArrowRightOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import api from '../../api/api';

const { Header, Content } = Layout;
const { Title, Text } = Typography;

const StoreList = () => {
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchStores = async () => {
      try {
        const res = await api.get('/storefront/stores');
        setStores(res.data);
      } catch (err) {
        message.error('Failed to load stores');
      } finally {
        setLoading(false);
      }
    };

    fetchStores();
  }, []);

  const filteredStores = stores.filter(store => 
    store.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    store.business_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Layout style={{ minHeight: '100vh', background: '#f5f5f5' }}>
      <Header style={{ background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)', position: 'sticky', top: 0, zIndex: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 32, height: 32, background: '#1677ff', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ShopOutlined style={{ color: '#fff', fontSize: 18 }} />
          </div>
          <Title level={4} style={{ margin: 0, letterSpacing: '-0.5px' }}>QFC Store Network</Title>
        </div>
      </Header>

      <Content style={{ padding: '32px 24px', maxWidth: 1200, margin: '0 auto', width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <Title level={2}>Find a Store Near You</Title>
          <Text type="secondary" style={{ fontSize: 16 }}>Discover local businesses powered by QFC</Text>
          <div style={{ maxWidth: 500, margin: '24px auto 0' }}>
            <Input 
              size="large" 
              placeholder="Search stores or businesses..." 
              prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{ borderRadius: 8 }}
            />
          </div>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
            <Spin size="large" />
          </div>
        ) : filteredStores.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 60, background: '#fff', borderRadius: 16 }}>
            <ShopOutlined style={{ fontSize: 48, color: '#d9d9d9', marginBottom: 16 }} />
            <Title level={4} style={{ color: '#8c8c8c' }}>No stores found</Title>
            <Text type="secondary">Try a different search term</Text>
          </div>
        ) : (
          <Row gutter={[24, 24]}>
            {filteredStores.map(store => (
              <Col xs={24} sm={12} md={8} lg={6} key={store.id}>
                <Card 
                  hoverable
                  style={{ borderRadius: 16, height: '100%', display: 'flex', flexDirection: 'column' }}
                  bodyStyle={{ display: 'flex', flexDirection: 'column', flex: 1, padding: 20 }}
                  onClick={() => navigate(`/store/${store.subdomain}`)}
                >
                  <div style={{ width: 48, height: 48, background: '#e6f4ff', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                    <ShopOutlined style={{ fontSize: 24, color: '#1677ff' }} />
                  </div>
                  <Title level={4} style={{ margin: '0 0 8px 0', fontSize: 18 }}>{store.name}</Title>
                  <Text type="secondary" style={{ fontSize: 13, marginBottom: 16, flex: 1 }}>By {store.business_name}</Text>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#1677ff', fontWeight: 500, marginTop: 'auto' }}>
                    Visit Store <ArrowRightOutlined />
                  </div>
                </Card>
              </Col>
            ))}
          </Row>
        )}
      </Content>
    </Layout>
  );
};

export default StoreList;
