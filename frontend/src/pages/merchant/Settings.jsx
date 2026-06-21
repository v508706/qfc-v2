import React, { useState, useEffect } from 'react';
import { Form, Input, Button, Switch, message, Card, TimePicker, InputNumber, Divider, Space, Tabs } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../../api/api';

const Settings = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const fetchSettings = async () => {
    try {
      const res = await api.get('/settings');
      form.setFieldsValue({
        ...res.data,
        is_open: res.data.is_open === 1,
        accepts_cod: res.data.accepts_cod === 1,
        accepts_upi: res.data.accepts_upi === 1,
        auto_accept_orders: res.data.auto_accept_orders === 1,
        accepts_scheduled_orders: res.data.accepts_scheduled_orders === 1,
        accepts_delivery: res.data.accepts_delivery === 1,
        schedule_buffer_hours: parseFloat(res.data.schedule_buffer_hours) || 2.0,
        schedule_max_days: parseInt(res.data.schedule_max_days) || 7,
        max_open_orders: parseInt(res.data.max_open_orders) || 0,
        opening_time: res.data.opening_time ? dayjs(res.data.opening_time, 'HH:mm:ss') : dayjs('09:00:00', 'HH:mm:ss'),
        closing_time: res.data.closing_time ? dayjs(res.data.closing_time, 'HH:mm:ss') : dayjs('21:00:00', 'HH:mm:ss')
      });
    } catch (err) {
      message.error('Failed to load settings');
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const payload = {
        ...values,
        opening_time: values.opening_time ? values.opening_time.format('HH:mm:ss') : '09:00:00',
        closing_time: values.closing_time ? values.closing_time.format('HH:mm:ss') : '21:00:00'
      };
      await api.put('/settings', payload);
      message.success('Settings updated successfully');
      fetchSettings();
    } catch (err) {
      message.error('Failed to update settings');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card title="Store Settings" style={{ maxWidth: 600, margin: '0 auto' }}>
      <Form form={form} layout="vertical" onFinish={onFinish}>
        <Tabs defaultActiveKey="general" items={[
          {
            key: 'general',
            label: 'General Info',
            children: (
              <>
                <Form.Item name="business_name" label="Business Name" rules={[{ required: true }]}>
                  <Input />
                </Form.Item>
                <Form.Item name="store_name" label="Store Name" rules={[{ required: true }]}>
                  <Input />
                </Form.Item>
                <Form.Item 
                  name="upi_id" 
                  label="UPI ID"
                  dependencies={['accepts_upi']}
                  rules={[
                    ({ getFieldValue }) => ({
                      required: getFieldValue('accepts_upi'),
                      message: 'UPI ID is required if accepting UPI payments',
                    }),
                  ]}
                >
                  <Input placeholder="merchant@upi" />
                </Form.Item>
                <Divider />
                <Form.Item name="address" label="Store Address" rules={[{ required: true, message: 'Please enter store address' }]}>
                  <Input.TextArea rows={3} placeholder="Full address" />
                </Form.Item>
                <Space style={{ display: 'flex' }} align="baseline">
                  <Form.Item name="city" label="City" rules={[{ required: true, message: 'City is required' }]}>
                    <Input placeholder="City" />
                  </Form.Item>
                  <Form.Item name="pincode" label="Pin Code" rules={[{ required: true, message: 'Pin Code is required' }]}>
                    <Input placeholder="Pin Code" />
                  </Form.Item>
                </Space>
              </>
            )
          },
          {
            key: 'preferences',
            label: 'Store Preferences',
            children: (
              <>
                <Form.Item name="is_open" label="Store Open" valuePropName="checked">
                  <Switch />
                </Form.Item>
                <Form.Item name="accepts_cod" label="Accept Cash on Delivery (COD)" valuePropName="checked">
                  <Switch />
                </Form.Item>
                <Form.Item name="accepts_upi" label="Accept UPI Payments" valuePropName="checked">
                  <Switch />
                </Form.Item>
                <Form.Item name="accepts_delivery" label="Accept Door Delivery" valuePropName="checked">
                  <Switch />
                </Form.Item>
                <Form.Item name="auto_accept_orders" label="Auto-Accept Incoming Orders" valuePropName="checked" tooltip="If enabled, new orders bypass the PLACED state and are immediately ACCEPTED.">
                  <Switch />
                </Form.Item>
                <Form.Item name="browser_notifications" label="Browser Push Notifications" valuePropName="checked" tooltip="Receive a browser notification whenever an order is placed or its status changes.">
                  <Switch onChange={(checked) => {
                    if (checked && 'Notification' in window) {
                      Notification.requestPermission();
                    }
                  }} />
                </Form.Item>
                <Form.Item name="max_open_orders" label="Max Open Orders" tooltip="Maximum number of orders in 'PLACED' state allowed at once. New orders will be blocked if this limit is reached. Set to 0 for unlimited." rules={[{ required: true }]}>
                  <InputNumber min={0} style={{ width: '100%' }} />
                </Form.Item>
              </>
            )
          },
          {
            key: 'scheduling',
            label: 'Scheduling & Timings',
            children: (
              <>
                <Form.Item name="accepts_scheduled_orders" label="Accept Scheduled Orders" valuePropName="checked" tooltip="Allow customers to select a pickup/delivery time in the future.">
                  <Switch />
                </Form.Item>
                <Form.Item name="schedule_buffer_hours" label="Minimum Lead Time (Hours)" tooltip="Minimum hours before a scheduled order can be fulfilled." rules={[{ required: true }]}>
                  <InputNumber min={0} step={0.5} style={{ width: '100%' }} />
                </Form.Item>
                <Form.Item name="schedule_max_days" label="Maximum Scheduling Days" tooltip="How many days in advance can customers schedule an order." rules={[{ required: true }]}>
                  <InputNumber min={1} max={30} style={{ width: '100%' }} />
                </Form.Item>
                <Form.Item name="opening_time" label="Store Opening Time" tooltip="Used to block scheduling before this time." rules={[{ required: true }]}>
                  <TimePicker format="HH:mm" style={{ width: '100%' }} />
                </Form.Item>
                <Form.Item name="closing_time" label="Store Closing Time" tooltip="Used to block scheduling after this time." rules={[{ required: true }]}>
                  <TimePicker format="HH:mm" style={{ width: '100%' }} />
                </Form.Item>
              </>
            )
          },
          {
            key: 'taxes',
            label: 'Taxes',
            children: (
              <Form.List name="tax_slabs">
                {(fields, { add, remove }) => (
                  <>
                    {fields.map(({ key, name, ...restField }) => (
                      <Card key={key} size="small" style={{ marginBottom: 16 }} extra={<Button danger size="small" onClick={() => remove(name)}>Remove</Button>}>
                        <Space style={{ display: 'flex', marginBottom: 8 }} align="baseline">
                          <Form.Item {...restField} name={[name, 'id']} rules={[{ required: true, message: 'Missing ID' }]}>
                            <Input placeholder="Slab ID (e.g. t1)" />
                          </Form.Item>
                          <Form.Item {...restField} name={[name, 'name']} rules={[{ required: true, message: 'Missing name' }]}>
                            <Input placeholder="Slab Name (e.g. GST 5%)" />
                          </Form.Item>
                          <Form.Item {...restField} name={[name, 'total_rate']} rules={[{ required: true, message: 'Missing rate' }]}>
                            <InputNumber placeholder="Total Rate %" min={0} max={100} />
                          </Form.Item>
                        </Space>
                        <Form.List name={[name, 'splits']}>
                          {(subFields, subOpt) => (
                            <div style={{ paddingLeft: 16 }}>
                              {subFields.map((subField) => (
                                <Space key={subField.key} style={{ display: 'flex', marginBottom: 8 }} align="baseline">
                                  <Form.Item {...subField} name={[subField.name, 'name']} rules={[{ required: true, message: 'Missing split name' }]}>
                                    <Input placeholder="Split Name (e.g. CGST)" />
                                  </Form.Item>
                                  <Form.Item {...subField} name={[subField.name, 'rate']} rules={[{ required: true, message: 'Missing split rate' }]}>
                                    <InputNumber placeholder="Rate %" min={0} max={100} />
                                  </Form.Item>
                                  <Button danger type="text" onClick={() => subOpt.remove(subField.name)}>Remove</Button>
                                </Space>
                              ))}
                              <Button type="dashed" onClick={() => subOpt.add()} block size="small">Add Tax Split</Button>
                            </div>
                          )}
                        </Form.List>
                      </Card>
                    ))}
                    <Form.Item>
                      <Button type="dashed" onClick={() => add()} block icon={<PlusOutlined />}>Add Tax Slab</Button>
                    </Form.Item>
                  </>
                )}
              </Form.List>
            )
          }
        ]} />

        <Form.Item>
          <Button type="primary" htmlType="submit" loading={loading} block>
            Save Settings
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
};

export default Settings;
