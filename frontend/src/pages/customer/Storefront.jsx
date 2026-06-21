import React, { useState, useEffect, useRef } from 'react';
import { Layout, Typography, Row, Col, Badge, Form, Input, message, Alert, Spin, Affix, Button, Modal, List, Tag, Drawer } from 'antd';
import { ShoppingCartOutlined, SearchOutlined, ShopOutlined, UserOutlined, MenuOutlined } from '@ant-design/icons';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../../api/api';
import ProductCard from '../../components/customer/ProductCard';
import CartDrawer from '../../components/customer/CartDrawer';
import ProfileModal from '../../components/ProfileModal';

const { Header, Content } = Layout;
const { Title, Text } = Typography;

const Storefront = () => {
  const { subdomain } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [storeInfo, setStoreInfo] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [storeSuspended, setStoreSuspended] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem('customer_token'));
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const categoryContainerRef = useRef(null);

  const handleLogout = () => {
    localStorage.removeItem('customer_token');
    setIsLoggedIn(false);
    message.success('Logged out successfully');
  };

  useEffect(() => {
    const fetchStoreAndCatalog = async () => {
      try {
        const storeRes = await api.get(`/storefront/store/${subdomain}`);
        const store = storeRes.data;
        setStoreInfo(store);
        document.title = store.name;

        const [prodRes, catRes] = await Promise.all([
          api.get(`/storefront/products?store_id=${store.id}`),
          api.get(`/storefront/categories?store_id=${store.id}`)
        ]);
        
        setProducts(prodRes.data);
        setCategories(catRes.data);

        // Load cart from local storage
        const savedCart = localStorage.getItem(`qfc_cart_${store.id}`);
        if (savedCart) {
          setCart(JSON.parse(savedCart));
        } else {
          setCart([]);
        }
      } catch (err) {
        if (err.response?.status === 404) {
          message.error('Store not found');
        } else if (err.response?.status === 403) {
          setStoreSuspended(true);
        } else {
          message.error('Failed to load store data');
        }
      } finally {
        setLoading(false);
      }
    };

    if (subdomain) {
      fetchStoreAndCatalog();
    }
  }, [subdomain]);

  useEffect(() => {
    if (storeInfo && !loading) {
      localStorage.setItem(`qfc_cart_${storeInfo.id}`, JSON.stringify(cart));
    }
  }, [cart, storeInfo, loading]);

  const addToCart = (product) => {
    if (!storeInfo?.is_open) {
      message.warning('Store is currently closed');
      return;
    }
    setCart(prev => {
      const existing = prev.find(item => item.product_id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock_quantity) {
          message.warning(`Only ${product.stock_quantity} available in stock`);
          return prev;
        }
        return prev.map(item => item.product_id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { product_id: product.id, name: product.name, price: product.price, quantity: 1, stock_quantity: product.stock_quantity, tax_slab_id: product.tax_slab_id }];
    });
  };

  const removeFromCart = (productId) => {
    setCart(prev => prev.filter(item => item.product_id !== productId));
  };

  const updateQuantity = (productId, delta) => {
    setCart(prev => prev.map(item => {
      if (item.product_id === productId) {
        const newQ = item.quantity + delta;
        if (newQ > item.stock_quantity) {
          message.warning(`Only ${item.stock_quantity} available in stock`);
          return item;
        }
        return { ...item, quantity: newQ };
      }
      return item;
    }).filter(item => item.quantity > 0));
  };

  const totalAmount = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  if (loading) return <div style={{ height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}><Spin size="large" /></div>;
  if (storeSuspended) {
    return (
      <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', background: '#f8f9fa', padding: 24, textAlign: 'center' }}>
        <img src="/closed_shop.png" alt="Store Closed" style={{ maxWidth: '100%', maxHeight: '50vh', borderRadius: 24, boxShadow: '0 8px 24px rgba(0,0,0,0.1)', marginBottom: 32 }} />
        <Title level={2} style={{ color: '#1f1f1f', marginBottom: 8 }}>Store is currently closed</Title>
        <Text type="secondary" style={{ fontSize: 16, maxWidth: 400 }}>
          This store is temporarily unavailable and not accepting new orders at the moment. Please check back later.
        </Text>
      </div>
    );
  }
  if (!storeInfo) return <div style={{ padding: 50, textAlign: 'center' }}><h2>404 - Store Not Found</h2></div>;

  let filteredProducts = products.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()));
  if (activeCategory !== 'all') {
    filteredProducts = filteredProducts.filter(p => p.category_id === activeCategory);
  }

  // Display all categories or just the active one depending on activeCategory state
  const categoriesToDisplay = activeCategory === 'all' 
    ? categories 
    : categories.filter(c => c.id === activeCategory);

  return (
    <Layout style={{ minHeight: '100vh', background: '#f8f9fa' }}>
      <Affix offsetTop={0}>
        <Header style={{ 
          background: 'rgba(255, 255, 255, 0.9)', 
          backdropFilter: 'blur(8px)',
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          padding: '0 24px', 
          boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
          height: 70,
          zIndex: 10
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 8, background: storeInfo.theme_color || '#1677ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ShopOutlined style={{ color: 'white', fontSize: 20 }} />
            </div>
            <Title level={4} style={{ margin: 0, fontWeight: 700 }}>{storeInfo.name}</Title>
          </div>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <Button type="text" icon={<MenuOutlined style={{ fontSize: 24 }} />} onClick={() => setIsMenuOpen(true)} />
          </div>
        </Header>
      </Affix>

      <Content style={{ padding: '24px 16px', maxWidth: 1200, margin: '0 auto', width: '100%' }}>
        {!storeInfo.is_open && (
          <Alert message="Store is currently closed. You cannot place new orders." type="warning" showIcon style={{ marginBottom: 24, borderRadius: 8 }} />
        )}

        <div style={{ marginBottom: 24, position: 'relative' }}>
          <Input
            placeholder="Search products..." 
            size="large" 
            allowClear 
            prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
            onChange={e => setSearchQuery(e.target.value)}
            style={{ borderRadius: 12, padding: '8px 16px', boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }}
          />
        </div>

        {/* Horizontal Category Navigation */}
        <div 
          ref={categoryContainerRef}
          style={{ 
            display: 'flex', 
            overflowX: 'auto', 
            gap: 12, 
            paddingBottom: 16,
            marginBottom: 16,
            scrollbarWidth: 'none', // Firefox
            msOverflowStyle: 'none', // IE 10+
          }}
          className="hide-scrollbar"
        >
          <div 
            onClick={() => setActiveCategory('all')}
            style={{
              padding: '8px 20px',
              background: activeCategory === 'all' ? (storeInfo.theme_color || '#1677ff') : '#fff',
              color: activeCategory === 'all' ? '#fff' : '#595959',
              borderRadius: 24,
              fontWeight: 600,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
              border: `1px solid ${activeCategory === 'all' ? (storeInfo.theme_color || '#1677ff') : '#e8e8e8'}`,
              transition: 'all 0.2s ease'
            }}
          >
            All Items
          </div>
          {categories.map(cat => (
            <div 
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              style={{
                padding: '8px 20px',
                background: activeCategory === cat.id ? (storeInfo.theme_color || '#1677ff') : '#fff',
                color: activeCategory === cat.id ? '#fff' : '#595959',
                borderRadius: 24,
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
                border: `1px solid ${activeCategory === cat.id ? (storeInfo.theme_color || '#1677ff') : '#e8e8e8'}`,
                transition: 'all 0.2s ease'
              }}
            >
              {cat.name}
            </div>
          ))}
        </div>

        {categoriesToDisplay.map(cat => {
          const categoryProducts = filteredProducts.filter(p => p.category_id === cat.id);
          if (categoryProducts.length === 0) return null;
          return (
            <div key={cat.id} style={{ marginBottom: 40 }}>
              <Title level={4} style={{ marginBottom: 16, fontWeight: 700 }}>{cat.name}</Title>
              <Row gutter={[16, 24]}>
                {categoryProducts.map(item => (
                  <Col xs={24} sm={12} md={8} lg={6} key={item.id}>
                    <ProductCard 
                      product={item} 
                      cartItem={cart.find(c => c.product_id === item.id)}
                      onAdd={addToCart}
                      onUpdate={updateQuantity}
                      storeOpen={storeInfo.is_open}
                    />
                  </Col>
                ))}
              </Row>
            </div>
          );
        })}

        {filteredProducts.length === 0 && (
          <div style={{ textAlign: 'center', padding: '60px 0', color: '#8c8c8c' }}>
            <Title level={5} type="secondary">No products found</Title>
            <Text>Try adjusting your search or category filter.</Text>
          </div>
        )}
      </Content>

      <CartDrawer 
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        storeInfo={storeInfo}
        totalAmount={totalAmount}
        onUpdateQuantity={updateQuantity}
        onRemove={removeFromCart}
        subdomain={subdomain}
      />

      {/* Floating View Cart Button for Mobile (when cart is not empty and drawer is closed) */}
      {totalItems > 0 && !isCartOpen && (
        <div style={{ 
          position: 'fixed', 
          bottom: 24, 
          left: 16, 
          right: 16, 
          zIndex: 99,
          display: 'flex',
          justifyContent: 'center'
        }}>
          <div 
            onClick={() => setIsCartOpen(true)}
            style={{ 
              background: storeInfo.theme_color || '#1677ff', 
              color: 'white', 
              padding: '16px 24px', 
              borderRadius: 32, 
              width: '100%',
              maxWidth: 400,
              display: 'flex', 
              justifyContent: 'space-between',
              alignItems: 'center',
              boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
              cursor: 'pointer'
            }}
          >
            <Text style={{ color: 'white', fontSize: 16, fontWeight: 'bold' }}>{totalItems} items | ₹{totalAmount}</Text>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Text style={{ color: 'white', fontSize: 16, fontWeight: 'bold' }}>View Cart</Text>
              <ShoppingCartOutlined style={{ fontSize: 20 }} />
            </div>
          </div>
        </div>
      )}

      <ProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} />

      <Drawer
        title="Menu"
        placement="right"
        onClose={() => setIsMenuOpen(false)}
        open={isMenuOpen}
        styles={{ body: { padding: 0 } }}
      >
        <List>
          {isLoggedIn ? (
            <>
              <List.Item style={{ padding: 0 }}>
                <Button type="text" block style={{ textAlign: 'left', height: '100%', padding: '16px 24px', borderRadius: 0 }} icon={<UserOutlined />} onClick={() => { setIsMenuOpen(false); setIsProfileOpen(true); }}>Profile</Button>
              </List.Item>
              <List.Item style={{ padding: 0 }}>
                <Button type="text" block style={{ textAlign: 'left', height: '100%', padding: '16px 24px', borderRadius: 0 }} onClick={() => { setIsMenuOpen(false); navigate('/orders'); }}>My Orders</Button>
              </List.Item>
              <List.Item style={{ padding: 0 }}>
                <Button type="text" danger block style={{ textAlign: 'left', height: '100%', padding: '16px 24px', borderRadius: 0 }} onClick={() => { setIsMenuOpen(false); handleLogout(); }}>Logout</Button>
              </List.Item>
            </>
          ) : (
            <List.Item style={{ padding: 24 }}>
              <Button type="primary" block size="large" onClick={() => { setIsMenuOpen(false); navigate(`/login?redirect=/store/${subdomain}`); }}>Login</Button>
            </List.Item>
          )}
        </List>
      </Drawer>
    </Layout>
  );
};

export default Storefront;
