import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, InputNumber, Switch, Select, Space, message, Upload } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import ImgCrop from 'antd-img-crop';
import api from '../../api/api';

const { Option } = Select;

const Products = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [taxSlabs, setTaxSlabs] = useState([]);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [fileList, setFileList] = useState([]);
  const [form] = Form.useForm();

  const getBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result);
      reader.onerror = error => reject(error);
    });
  };

  const fetchData = async () => {
    try {
      const [prodRes, catRes, settingsRes] = await Promise.all([
        api.get('/products'),
        api.get('/categories'),
        api.get('/settings')
      ]);
      setProducts(prodRes.data);
      setCategories(catRes.data);
      if (settingsRes.data && settingsRes.data.tax_slabs) {
        setTaxSlabs(settingsRes.data.tax_slabs);
      }
    } catch (err) {
      message.error('Failed to load data');
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAdd = () => {
    setEditingProduct(null);
    form.resetFields();
    setFileList([]);
    setIsModalVisible(true);
  };

  const handleEdit = (record) => {
    setEditingProduct(record);
    form.setFieldsValue({
      ...record,
      is_available: record.is_available === 1
    });
    setFileList(record.image_url ? [{ uid: '-1', name: 'image.jpg', status: 'done', url: record.image_url }] : []);
    setIsModalVisible(true);
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/products/${id}`);
      message.success('Product deleted');
      fetchData();
    } catch (err) {
      message.error('Failed to delete product');
    }
  };

  const onFinish = async (values) => {
    try {
      let payload = { ...values };

      // Handle image upload
      if (fileList.length > 0 && fileList[0].originFileObj) {
        payload.image_base64 = await getBase64(fileList[0].originFileObj);
      } else if (fileList.length === 0) {
        payload.image_url = null; // Removed image
      }

      if (editingProduct) {
        await api.put(`/products/${editingProduct.id}`, payload);
        message.success('Product updated');
      } else {
        await api.post('/products', payload);
        message.success('Product created');
      }
      setIsModalVisible(false);
      fetchData();
    } catch (err) {
      message.error('Failed to save product');
    }
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id' },
    {
      title: 'Image',
      dataIndex: 'image_url',
      key: 'image_url',
      render: (url) => url ? <img src={url} alt="product" style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 4 }} /> : '-'
    },
    { title: 'Name', dataIndex: 'name', key: 'name' },
    {
      title: 'Description',
      dataIndex: 'description',
      key: 'description',
      render: (text) => text ? <span style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', maxWidth: 150 }}>{text}</span> : <span style={{ color: '#ccc' }}>None</span>
    },
    { title: 'Price', dataIndex: 'price', key: 'price', render: (val, record) => `₹${val} / ${record.unit || 'piece'}` },
    {
      title: 'Stock',
      dataIndex: 'stock_quantity',
      key: 'stock_quantity',
      render: (val, record) => {
        if (val <= record.low_stock_threshold) {
          return <span style={{ color: 'red', fontWeight: 'bold' }}>{val} (Low)</span>;
        }
        return val;
      }
    },
    { title: 'Available', dataIndex: 'is_available', key: 'is_available', render: (val) => val ? 'Yes' : 'No' },
    {
      title: 'Action',
      key: 'action',
      render: (_, record) => (
        <Space size="middle">
          <Button icon={<EditOutlined />} onClick={() => handleEdit(record)} />
          <Button danger icon={<DeleteOutlined />} onClick={() => handleDelete(record.id)} />
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2>Products</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>Add Product</Button>
      </div>
      <Table dataSource={products} columns={columns} rowKey="id" />

      <Modal
        title={editingProduct ? 'Edit Product' : 'Add Product'}
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={onFinish} initialValues={{ is_available: true, unit: 'piece', stock_quantity: 0, low_stock_threshold: 5 }}>
          <Form.Item name="name" label="Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="category_id" label="Category" rules={[{ required: true }]}>
            <Select placeholder="Select a category">
              {categories.map(cat => (
                <Option key={cat.id} value={cat.id}>{cat.name}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="price" label="Price" rules={[{ required: true }]}>
            <InputNumber min={0} prefix="₹" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="unit" label="Unit" rules={[{ required: true }]}>
            <Select placeholder="Select a unit">
              <Option value="piece">Piece</Option>
              <Option value="kg">Kg</Option>
              <Option value="gm">gm</Option>
              <Option value="liter">Liter</Option>
              <Option value="pack">Pack</Option>
              <Option value="box">Box</Option>
            </Select>
          </Form.Item>
          <Form.Item name="stock_quantity" label="Stock Quantity" rules={[{ required: true }]}>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="low_stock_threshold" label="Low Stock Threshold" rules={[{ required: true }]}>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item label="Product Image">
            <ImgCrop rotationSlider aspect={1}>
              <Upload
                listType="picture-card"
                fileList={fileList}
                onChange={({ fileList: newFileList }) => setFileList(newFileList)}
                beforeUpload={() => false}
                accept="image/*"
              >
                {fileList.length < 1 && '+ Upload'}
              </Upload>
            </ImgCrop>
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input.TextArea />
          </Form.Item>
          <Form.Item name="tax_slab_id" label="Tax Slab">
            <Select placeholder="Select a tax slab (optional)" allowClear>
              {taxSlabs.map(slab => (
                <Option key={slab.id} value={slab.id}>{slab.name} ({slab.total_rate}%)</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="is_available" label="Available" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>Save</Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default Products;
