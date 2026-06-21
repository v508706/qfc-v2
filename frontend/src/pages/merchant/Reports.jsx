import React, { useState } from 'react';
import { Card, Form, Select, DatePicker, Button, Table, Space, message, Typography } from 'antd';
import { FilePdfOutlined, FileExcelOutlined, DownloadOutlined } from '@ant-design/icons';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import api from '../../api/api';

const { Title } = Typography;
const { Option } = Select;
const { RangePicker } = DatePicker;

const Reports = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState([]);
  const [reportType, setReportType] = useState('sales');

  const onGenerate = async (values) => {
    if (!values.dateRange || values.dateRange.length !== 2) {
      message.error('Please select a date range');
      return;
    }

    const startDate = values.dateRange[0].format('YYYY-MM-DD');
    const endDate = values.dateRange[1].format('YYYY-MM-DD');
    const type = values.type;

    setLoading(true);
    setReportType(type);

    try {
      const res = await api.get(`/reports/generate?type=${type}&start_date=${startDate}&end_date=${endDate}`);
      setReportData(res.data.data);
      message.success('Report generated');
    } catch (err) {
      message.error('Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  const getColumns = () => {
    switch (reportType) {
      case 'sales':
        return [
          { title: 'Date', dataIndex: 'date', key: 'date' },
          { title: 'Total Orders', dataIndex: 'total_orders', key: 'total_orders' },
          { title: 'Revenue', dataIndex: 'revenue', key: 'revenue', render: val => `₹${parseFloat(val).toFixed(2)}` }
        ];
      case 'orders':
        return [
          { title: 'Order ID', dataIndex: 'order_id', key: 'order_id' },
          { title: 'Customer Phone', dataIndex: 'customer_phone', key: 'customer_phone' },
          { title: 'Total Amount', dataIndex: 'total_amount', key: 'total_amount', render: val => `₹${parseFloat(val).toFixed(2)}` },
          { title: 'Status', dataIndex: 'status', key: 'status' },
          { title: 'Date', dataIndex: 'created_at', key: 'created_at', render: val => new Date(val).toLocaleString() }
        ];
      case 'products':
        return [
          { title: 'Product Name', dataIndex: 'product_name', key: 'product_name' },
          { title: 'Total Sold', dataIndex: 'total_sold', key: 'total_sold' },
          { title: 'Revenue', dataIndex: 'revenue', key: 'revenue', render: val => `₹${parseFloat(val).toFixed(2)}` }
        ];
      case 'customers':
        return [
          { title: 'Customer Phone', dataIndex: 'customer_phone', key: 'customer_phone' },
          { title: 'Total Orders', dataIndex: 'total_orders', key: 'total_orders' },
          { title: 'Total Spend', dataIndex: 'total_spend', key: 'total_spend', render: val => `₹${parseFloat(val).toFixed(2)}` }
        ];
      default:
        return [];
    }
  };

  const exportCSV = () => {
    if (reportData.length === 0) return message.warning('No data to export');

    const columns = getColumns();
    const headers = columns.map(c => c.title).join(',');
    
    const rows = reportData.map(row => {
      return columns.map(col => {
        let val = row[col.dataIndex];
        if (val === null || val === undefined) val = '';
        return `"${val}"`;
      }).join(',');
    });

    const csvContent = "data:text/csv;charset=utf-8," + headers + "\\n" + rows.join("\\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `qfc_${reportType}_report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportPDF = () => {
    if (reportData.length === 0) return message.warning('No data to export');

    const doc = new jsPDF();
    const columns = getColumns();
    const tableColumn = columns.map(c => c.title);
    const tableRows = [];

    reportData.forEach(row => {
      const rowData = columns.map(col => {
        let val = row[col.dataIndex];
        if (col.dataIndex === 'revenue' || col.dataIndex === 'total_amount' || col.dataIndex === 'total_spend') {
           val = `Rs.${parseFloat(val).toFixed(2)}`;
        }
        return val;
      });
      tableRows.push(rowData);
    });

    doc.text(`QFC ${reportType.toUpperCase()} Report`, 14, 15);
    doc.autoTable({
      head: [tableColumn],
      body: tableRows,
      startY: 20,
    });
    doc.save(`qfc_${reportType}_report.pdf`);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <Title level={2} style={{ margin: 0 }}>Reports & Exports</Title>
        <Space>
          <Button icon={<FileExcelOutlined />} onClick={exportCSV} disabled={reportData.length === 0}>Export CSV</Button>
          <Button icon={<FilePdfOutlined />} onClick={exportPDF} disabled={reportData.length === 0} danger>Export PDF</Button>
        </Space>
      </div>

      <Card style={{ marginBottom: 24 }}>
        <Form form={form} layout="inline" onFinish={onGenerate} initialValues={{ type: 'sales' }}>
          <Form.Item name="type" label="Report Type" rules={[{ required: true }]}>
            <Select style={{ width: 150 }}>
              <Option value="sales">Sales Report</Option>
              <Option value="orders">Order Report</Option>
              <Option value="products">Product Report</Option>
              <Option value="customers">Customer Report</Option>
            </Select>
          </Form.Item>
          <Form.Item name="dateRange" label="Date Range" rules={[{ required: true, message: 'Please select date range' }]}>
            <RangePicker />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" icon={<DownloadOutlined />} loading={loading}>
              Generate
            </Button>
          </Form.Item>
        </Form>
      </Card>

      <Card>
        <Table 
          columns={getColumns()} 
          dataSource={reportData} 
          rowKey={(record, index) => record.id || record.order_id || index}
          loading={loading}
          pagination={{ pageSize: 50 }}
        />
      </Card>
    </div>
  );
};

export default Reports;
