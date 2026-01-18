import { format } from 'date-fns';

interface SaleExport {
  id: string;
  date: string;
  cashier: string;
  total: number;
  subtotal?: number;
  discountAmount?: number;
  discountType?: string;
  items: {
    medicine: string;
    quantity: number;
    unit_price: number;
    subtotal: number;
  }[];
}

export const exportToCSV = (sales: SaleExport[], filename: string) => {
  const headers = ['Receipt #', 'Date', 'Time', 'Cashier', 'Medicine', 'Quantity', 'Unit Price', 'Subtotal', 'Discount Type', 'Discount Amount', 'Total'];
  
  const rows: string[][] = [];
  
  sales.forEach((sale) => {
    sale.items.forEach((item, index) => {
      rows.push([
        index === 0 ? sale.id.slice(0, 8).toUpperCase() : '',
        index === 0 ? format(new Date(sale.date), 'dd/MM/yyyy') : '',
        index === 0 ? format(new Date(sale.date), 'HH:mm:ss') : '',
        index === 0 ? sale.cashier : '',
        item.medicine,
        String(item.quantity),
        item.unit_price.toFixed(2),
        item.subtotal.toFixed(2),
        index === 0 ? (sale.discountType || '-') : '',
        index === 0 ? (sale.discountAmount ? sale.discountAmount.toFixed(2) : '0.00') : '',
        index === 0 ? sale.total.toFixed(2) : '',
      ]);
    });
  });

  const csvContent = [
    headers.join(','),
    ...rows.map((row) => row.map((cell) => `"${cell}"`).join(',')),
  ].join('\n');

  downloadFile(csvContent, `${filename}.csv`, 'text/csv');
};

export const exportSummaryToCSV = (
  summary: {
    totalSales: number;
    totalRevenue: number;
    averageOrderValue: number;
    totalDiscounts: number;
    topProducts: { name: string; quantity: number; revenue: number }[];
  },
  dateRange: string,
  filename: string
) => {
  const lines = [
    `Sales Report - ${dateRange}`,
    '',
    'Summary',
    `Total Sales,${summary.totalSales}`,
    `Total Revenue,₹${summary.totalRevenue.toFixed(2)}`,
    `Total Discounts Given,₹${summary.totalDiscounts.toFixed(2)}`,
    `Average Order Value,₹${summary.averageOrderValue.toFixed(2)}`,
    '',
    'Top Products',
    'Product,Quantity Sold,Revenue',
    ...summary.topProducts.map(
      (p) => `"${p.name}",${p.quantity},₹${p.revenue.toFixed(2)}`
    ),
  ];

  downloadFile(lines.join('\n'), `${filename}.csv`, 'text/csv');
};

const downloadFile = (content: string, filename: string, mimeType: string) => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
