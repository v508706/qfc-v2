import React, { useState, useEffect } from 'react';
import { Layout, Typography, Card, Form, Input, Button, Radio, Select, DatePicker, TimePicker, message, Upload, Spin, Divider } from 'antd';
import { UploadOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../../api/api';

const { Header, Content } = Layout;
const { Title, Text } = Typography;
const { Option } = Select;

const Checkout = () => {
  const { subdomain } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [storeInfo, setStoreInfo] = useState(null);
  const [cart, setCart] = useState([]);
  const [deliveryType, setDeliveryType] = useState('PICKUP');
  const [pickupType, setPickupType] = useState('ASAP');
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [screenshotBase64, setScreenshotBase64] = useState(null);
  const [transactionRef, setTransactionRef] = useState('');
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [addressMode, setAddressMode] = useState('new');
  const processedReorder = React.useRef(false);

  useEffect(() => {
    setTransactionRef(`QFC-${Date.now()}`);
  }, []);

  useEffect(() => {
    // Check auth
    if (!localStorage.getItem('customer_token')) {
      navigate(`/login?redirect=/store/${subdomain}/checkout`);
      return;
    }

    const loadData = async () => {
      try {
        const [storeRes, addressRes] = await Promise.all([
          api.get(`/storefront/store/${subdomain}`),
          api.get('/storefront/customer/addresses').catch(() => ({ data: [] }))
        ]);
        const store = storeRes.data;
        setStoreInfo(store);
        document.title = `Checkout - ${store.name}`;
        
        if (addressRes.data && addressRes.data.length > 0) {
          setSavedAddresses(addressRes.data);
          setAddressMode('existing');
          form.setFieldsValue({ existing_address: addressRes.data[0].address });
        }

        const reorderId = searchParams.get('reorder');
        let newCart = null;

        if (reorderId && !processedReorder.current) {
          processedReorder.current = true;
          try {
            const [ordersRes, prodRes] = await Promise.all([
              api.get('/storefront/orders'),
              api.get(`/storefront/products?store_id=${store.id}`)
            ]);
            
            const targetOrder = ordersRes.data.find(o => o.id == reorderId);
            if (targetOrder && targetOrder.items) {
              const builtCart = [];
              targetOrder.items.forEach(orderItem => {
                const catalogProduct = prodRes.data.find(p => p.id == orderItem.product_id);
                if (catalogProduct && catalogProduct.stock_quantity > 0 && catalogProduct.is_available === 1) {
                  builtCart.push({
                    product_id: catalogProduct.id,
                    name: catalogProduct.name,
                    price: catalogProduct.price,
                    quantity: Math.min(orderItem.quantity, catalogProduct.stock_quantity),
                    stock_quantity: catalogProduct.stock_quantity,
                    tax_slab_id: catalogProduct.tax_slab_id,
                    unavailable: false
                  });
                } else {
                  // Item is deleted or out of stock
                  builtCart.push({
                    product_id: orderItem.product_id,
                    name: orderItem.name,
                    price: 0,
                    quantity: 0,
                    stock_quantity: 0,
                    tax_slab_id: null,
                    unavailable: true
                  });
                }
              });

              if (builtCart.length > 0) {
                newCart = builtCart;
                if (builtCart.some(i => i.unavailable)) {
                  message.warning('Some items from your previous order are no longer available.');
                } else {
                  message.success('Cart updated with reorder items');
                }
              }
              // Clear the param
              setSearchParams({});
            }
          } catch (e) {
            console.error('Failed to load reorder items', e);
          }
        }

        if (newCart) {
          setCart(newCart);
          localStorage.setItem(`qfc_cart_${store.id}`, JSON.stringify(newCart));
        } else {
          const savedCart = localStorage.getItem(`qfc_cart_${store.id}`);
          if (savedCart) {
            const parsed = JSON.parse(savedCart);
            if (parsed.length === 0) {
              message.warning('Your cart is empty');
              navigate(`/store/${subdomain}`);
            } else {
              setCart(parsed);
            }
          } else {
            navigate(`/store/${subdomain}`);
          }
        }
      } catch (err) {
        message.error('Failed to load store data');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [subdomain, navigate]);

  const itemTotalAmount = Array.isArray(cart) ? cart.reduce((sum, item) => sum + (item.price * item.quantity), 0) : 0;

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
    const taxSplits = {};

    if (!Array.isArray(cart)) return { totalTaxAmount, taxSplits };

    cart.forEach(item => {
      const slabId = item.tax_slab_id;
      if (slabId && Array.isArray(storeInfo?.tax_slabs)) {
        const slab = storeInfo.tax_slabs.find(s => s.id == slabId);
        if (slab) {
          const itemTotal = item.price * item.quantity;
          if (slab.splits && slab.splits.length > 0) {
            slab.splits.forEach(split => {
              const splitAmount = (itemTotal * split.rate) / 100;
              totalTaxAmount += splitAmount;
              taxSplits[split.name] = (taxSplits[split.name] || 0) + splitAmount;
            });
          } else if (slab.total_rate) {
             const amount = (itemTotal * slab.total_rate) / 100;
             totalTaxAmount += amount;
             taxSplits[slab.name] = (taxSplits[slab.name] || 0) + amount;
          }
        }
      }
    });

    return { totalTaxAmount, taxSplits };
  };

  const { totalTaxAmount, taxSplits } = getTaxCalculations();
  const totalAmount = itemTotalAmount + totalTaxAmount;

  const getBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result);
      reader.onerror = error => reject(error);
    });
  };

  const handleUpload = async (info) => {
    const file = info.file.originFileObj || info.file;
    if (file) {
      const isLt3M = file.size / 1024 / 1024 < 3;
      if (!isLt3M) {
        message.error('Screenshot image must be smaller than 3MB!');
        return;
      }
      const base64 = await getBase64(file);
      setScreenshotBase64(base64);
      message.success('Screenshot attached successfully');
    }
  };

  const placeOrder = async (values) => {
    if (paymentMethod === 'UPI' && !screenshotBase64) {
      message.error('Please upload the UPI payment screenshot');
      return;
    }

    const validItems = cart.filter(item => !item.unavailable);
    if (validItems.length === 0) {
      message.error('Cannot place order: No valid items in cart');
      return;
    }

    setSubmitting(true);
    try {
      let finalAddress = '';
      if (deliveryType === 'DELIVERY') {
        if (addressMode === 'existing') {
          finalAddress = values.existing_address;
        } else {
          const parts = [values.addr_line1, values.addr_line2, values.addr_city, values.addr_state, values.addr_pincode];
          finalAddress = parts.filter(Boolean).join(', ');
          if (finalAddress.length > 255) {
            finalAddress = finalAddress.substring(0, 255);
          }
        }
      }
      
      const payload = {
        store_id: storeInfo.id,
        payment_method: values.payment_method,
        payment_screenshot: paymentMethod === 'UPI' ? screenshotBase64 : null,
        transaction_id: paymentMethod === 'UPI' ? transactionRef : null,
        notes: values.notes,
        delivery_type: values.delivery_type,
        delivery_address: finalAddress,
        pickup_type: values.pickup_type,
        pickup_time: (values.pickup_date && values.pickup_time) ? `${values.pickup_date.format('YYYY-MM-DD')} ${values.pickup_time.format('HH:mm:ss')}` : null,
        items: cart.filter(item => !item.unavailable).map(item => ({ product_id: item.product_id, quantity: item.quantity, price: item.price })),
        tax_amount: totalTaxAmount,
        tax_details: Object.keys(taxSplits).length > 0 ? taxSplits : null
      };

      await api.post('/storefront/orders', payload);
      
      message.success('Order placed successfully!');
      localStorage.removeItem(`qfc_cart_${storeInfo.id}`); // Clear cart
      navigate(`/store/${subdomain}`);
    } catch (err) {
      message.error(err.response?.data?.error || 'Failed to place order');
    } finally {
      setSubmitting(false);
    }
  };

  const disabledDate = (current) => {
    if (!current) return false;
    const maxDays = storeInfo?.schedule_max_days ? parseInt(storeInfo.schedule_max_days) : 7;
    return current < dayjs().startOf('day') || current > dayjs().add(maxDays, 'day').endOf('day');
  };

  const disabledTime = () => {
    if (!storeInfo) return {};
    
    const bufferHours = parseFloat(storeInfo.schedule_buffer_hours) || 2;
    const minTime = dayjs().add(bufferHours, 'hour');
    const selectedDate = form.getFieldValue('pickup_date');
    
    const openingParts = (storeInfo.opening_time || '09:00:00').split(':');
    const closingParts = (storeInfo.closing_time || '21:00:00').split(':');
    
    const openHour = parseInt(openingParts[0], 10);
    const closeHour = parseInt(closingParts[0], 10);
    
    return {
      disabledHours: () => {
        const hours = [];
        for (let i = 0; i < 24; i++) {
          if (i < openHour || i > closeHour) {
            hours.push(i);
          } else if (selectedDate && selectedDate.isSame(dayjs(), 'day') && i < minTime.hour()) {
            hours.push(i);
          }
        }
        return hours;
      },
      disabledMinutes: (selectedHour) => {
        const minutes = [];
        if (selectedDate && selectedDate.isSame(dayjs(), 'day') && selectedHour === minTime.hour()) {
          for (let i = 0; i < minTime.minute(); i++) {
            minutes.push(i);
          }
        }
        return minutes;
      }
    };
  };

  if (loading) return <div style={{ height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}><Spin size="large" /></div>;

  return (
    <Layout style={{ minHeight: '100vh', background: '#f5f5f5' }}>
      <Header style={{ background: '#fff', display: 'flex', alignItems: 'center', padding: '0 24px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)', position: 'sticky', top: 0, zIndex: 10 }}>
        <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate(`/store/${subdomain}`)} style={{ marginRight: 16 }} />
        <Title level={4} style={{ margin: 0 }}>Secure Checkout</Title>
      </Header>

      <Content style={{ padding: '24px 16px', maxWidth: 800, margin: '0 auto', width: '100%' }}>
        <Card style={{ borderRadius: 12, marginBottom: 24, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <Title level={5}>Order Summary</Title>
          {cart.map(item => (
            <div key={item.product_id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, opacity: item.unavailable ? 0.5 : 1 }}>
              <div>
                <Text style={{ textDecoration: item.unavailable ? 'line-through' : 'none' }}>
                  {item.quantity} x {item.name} {item.unavailable && '(Unavailable)'}
                </Text>
                {!item.unavailable && getItemTax(item) > 0 && (
                  <div style={{ fontSize: 12, color: '#8c8c8c', marginTop: 2 }}>
                    + ₹{getItemTax(item).toFixed(2)} Tax
                  </div>
                )}
              </div>
              <Text strong style={{ textDecoration: item.unavailable ? 'line-through' : 'none' }}>
                ₹{(item.price * item.quantity).toFixed(2)}
              </Text>
            </div>
          ))}
          <Divider style={{ margin: '12px 0', borderStyle: 'dashed' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <Text>Item Total</Text>
            <Text>₹{itemTotalAmount.toFixed(2)}</Text>
          </div>
          {totalTaxAmount > 0 && (
            <>
              {Object.entries(taxSplits).map(([name, amount]) => (
                <div key={name} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <Text type="secondary">{name}</Text>
                  <Text type="secondary">₹{amount.toFixed(2)}</Text>
                </div>
              ))}
            </>
          )}
          <Divider style={{ margin: '12px 0' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <Title level={4} style={{ margin: 0 }}>Total to Pay</Title>
            <Title level={4} style={{ margin: 0, color: '#1677ff' }}>₹{totalAmount.toFixed(2)}</Title>
          </div>
        </Card>

        <Card style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <Form form={form} layout="vertical" onFinish={placeOrder} initialValues={{ payment_method: 'COD', pickup_type: 'ASAP', delivery_type: 'PICKUP' }}>
            
            <Form.Item name="delivery_type" label={<strong>Fulfillment Method</strong>}>
              <Radio.Group onChange={(e) => setDeliveryType(e.target.value)}>
                <Radio value="PICKUP">Store Pickup</Radio>
                {storeInfo?.accepts_delivery === 1 && (
                  <Radio value="DELIVERY">Door Delivery</Radio>
                )}
              </Radio.Group>
            </Form.Item>

            {deliveryType === 'DELIVERY' && (
              <>
                {savedAddresses.length > 0 && (
                  <Form.Item name="address_mode" label={<strong>Delivery Address</strong>} initialValue={addressMode}>
                    <Radio.Group onChange={(e) => setAddressMode(e.target.value)} buttonStyle="solid">
                      <Radio.Button value="existing">Saved Address</Radio.Button>
                      <Radio.Button value="new">New Address</Radio.Button>
                    </Radio.Group>
                  </Form.Item>
                )}

                {addressMode === 'existing' && savedAddresses.length > 0 ? (
                  <Form.Item name="existing_address" rules={[{ required: true, message: 'Please select an address' }]}>
                    <Select size="large">
                      {savedAddresses.map(addr => (
                        <Option key={addr.id} value={addr.address}>{addr.address}</Option>
                      ))}
                    </Select>
                  </Form.Item>
                ) : (
                  <>
                    <Form.Item name="addr_line1" rules={[{ required: true, message: 'Please enter Address Line 1' }, { max: 100 }]}>
                      <Input placeholder="Address Line 1 (Flat, House no., Building)" style={{ fontWeight: '500' }} />
                    </Form.Item>
                    <Form.Item name="addr_line2" rules={[{ max: 100 }]}>
                      <Input placeholder="Address Line 2 (Area, Street, Sector) - Optional" style={{ fontWeight: '500' }} />
                    </Form.Item>
                    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                      <Form.Item name="addr_city" rules={[{ required: true, message: 'City is required' }, { max: 50 }]} style={{ flex: 1, minWidth: 120 }}>
                        <Input placeholder="City" style={{ fontWeight: '500' }} />
                      </Form.Item>
                      <Form.Item name="addr_state" rules={[{ required: true, message: 'State is required' }, { max: 50 }]} style={{ flex: 1, minWidth: 120 }}>
                        <Input placeholder="State" style={{ fontWeight: '500' }} />
                      </Form.Item>
                      <Form.Item name="addr_pincode" rules={[{ required: true, message: 'Pin Code is required' }, { max: 20 }]} style={{ flex: 1, minWidth: 100 }}>
                        <Input placeholder="Pin Code" style={{ fontWeight: '500' }} />
                      </Form.Item>
                    </div>
                  </>
                )}
              </>
            )}

            <Form.Item name="pickup_type" label={<strong>{deliveryType === 'DELIVERY' ? 'Delivery Timing' : 'Pickup Timing'}</strong>}>
              <Radio.Group onChange={(e) => setPickupType(e.target.value)}>
                <Radio value="ASAP">
                  {deliveryType === 'DELIVERY' ? 'Deliver once order is ready' : 'I will pickup once order is ready'}
                </Radio>
                {storeInfo?.accepts_scheduled_orders === 1 && (
                  <Radio value="SCHEDULED">Scheduled</Radio>
                )}
              </Radio.Group>
            </Form.Item>

            {pickupType === 'SCHEDULED' && (
              <div style={{ display: 'flex', gap: '12px' }}>
                <Form.Item name="pickup_date" label={<strong>Select Date</strong>} rules={[{ required: true, message: 'Please select a date' }]} style={{ flex: 1 }}>
                  <DatePicker 
                    style={{ width: '100%' }} 
                    size="large" 
                    disabledDate={disabledDate}
                    inputReadOnly={true}
                    onChange={() => form.validateFields(['pickup_time'])}
                  />
                </Form.Item>
                <Form.Item name="pickup_time" label={<strong>Select Time</strong>} rules={[{ required: true, message: 'Please select a time' }]} style={{ flex: 1 }}>
                  <TimePicker 
                    format="HH:mm" 
                    style={{ width: '100%' }} 
                    size="large" 
                    disabledTime={disabledTime}
                    inputReadOnly={true}
                  />
                </Form.Item>
              </div>
            )}

            <Form.Item name="notes" label={<strong>Order Notes</strong>}>
              <Input.TextArea placeholder="Any special instructions?" rows={2} />
            </Form.Item>

            <Title level={5} style={{ marginTop: 24 }}>Payment</Title>
            <Form.Item name="payment_method">
              <Select onChange={setPaymentMethod} size="large">
                {storeInfo?.accepts_cod !== 0 && <Option value="COD">Cash / Pay at Store</Option>}
                {storeInfo?.accepts_upi !== 0 && <Option value="UPI">UPI (Pay now)</Option>}
              </Select>
            </Form.Item>

            {paymentMethod === 'UPI' && (
              <div style={{ background: '#e6f4ff', padding: 20, borderRadius: 12, marginBottom: 24, border: '1px solid #91caff' }}>
                <Text strong style={{ fontSize: 16 }}>1. Scan QR Code or Click to Pay:</Text>
                <div style={{ 
                  background: '#fff', 
                  padding: '16px', 
                  borderRadius: 12, 
                  marginTop: 12, 
                  marginBottom: 20, 
                  border: '2px dashed #1677ff',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center'
                }}>
                  {(() => {
                    const upiUrl = `upi://pay?pa=${storeInfo?.upi_id || ''}&pn=${encodeURIComponent(storeInfo?.name || 'Store')}&am=${totalAmount}&tr=${transactionRef}&tn=${encodeURIComponent('Order ' + transactionRef)}&cu=INR`;
                    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiUrl)}`;
                    return (
                      <>
                        <img src={qrUrl} alt="UPI QR Code" style={{ width: 160, height: 160, marginBottom: 16, padding: 8, border: '1px solid #e8e8e8', borderRadius: 8 }} />
                        <Title level={4} style={{ margin: 0, color: '#1677ff', letterSpacing: 1 }}>{storeInfo?.upi_id || 'Not configured'}</Title>
                        <Text type="secondary" style={{ marginBottom: 4 }}>Amount: ₹{totalAmount}</Text>
                        <Text type="secondary" style={{ marginBottom: 20, fontSize: 12 }}>Ref: {transactionRef}</Text>
                        
                        <Divider plain style={{ margin: '0 0 16px 0', color: '#8c8c8c' }}>OR</Divider>

                        <a href={upiUrl} style={{ textDecoration: 'none', width: '100%', maxWidth: 350 }}>
                          <div style={{ 
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'center', 
                            gap: 16, 
                            padding: '12px 16px', 
                            background: '#f0f2f5', 
                            borderRadius: 12, 
                            border: '1px solid #d9d9d9',
                            cursor: 'pointer',
                            transition: 'all 0.3s'
                          }}>
                            <img src="https://upload.wikimedia.org/wikipedia/commons/f/f2/Google_Pay_Logo.svg" alt="GPay" style={{ height: 16 }} />
                            <img src="https://upload.wikimedia.org/wikipedia/commons/7/71/PhonePe_Logo.svg" alt="PhonePe" style={{ height: 20 }} />
                            <img src="https://upload.wikimedia.org/wikipedia/commons/2/24/Paytm_Logo_%28standalone%29.svg" alt="Paytm" style={{ height: 12 }} />
                            <Divider type="vertical" style={{ height: 24, margin: '0 4px' }} />
                            <Text strong style={{ color: '#1677ff' }}>Click to Pay</Text>
                          </div>
                        </a>
                      </>
                    );
                  })()}
                </div>

                <Text strong style={{ fontSize: 16 }}>2. Upload Payment Screenshot:</Text>
                <div style={{ marginTop: 8 }}>
                  <Upload
                    beforeUpload={(file) => { handleUpload({ file }); return false; }}
                    showUploadList={false}
                    accept="image/*"
                  >
                    <Button icon={<UploadOutlined />} size="large" style={{ width: '100%' }}>
                      {screenshotBase64 ? 'Screenshot Attached - Click to Change' : 'Click to Upload Screenshot'}
                    </Button>
                  </Upload>
                  {screenshotBase64 && (
                    <div style={{ marginTop: 12, textAlign: 'center' }}>
                      <img src={screenshotBase64} alt="Payment Proof" style={{ maxWidth: '100%', maxHeight: 200, borderRadius: 8, border: '1px solid #d9d9d9' }} />
                    </div>
                  )}
                </div>
              </div>
            )}

            <Button 
              type="primary" 
              htmlType="submit" 
              size="large" 
              block 
              loading={submitting}
              style={{ height: 50, borderRadius: 8, fontSize: 16, fontWeight: 'bold', marginTop: 16 }}
            >
              Place Order • ₹{totalAmount.toFixed(2)}
            </Button>
          </Form>
        </Card>
      </Content>
    </Layout>
  );
};

export default Checkout;
