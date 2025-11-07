import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

const mockSalesData = [
  { month: '1월', sales: 1200000 },
  { month: '2월', sales: 1500000 },
  { month: '3월', sales: 1800000 },
  { month: '4월', sales: 2100000 },
  { month: '5월', sales: 1900000 },
  { month: '6월', sales: 2400000 },
  { month: '7월', sales: 2600000 },
  { month: '8월', sales: 2800000 },
  { month: '9월', sales: 3000000 },
  { month: '10월', sales: 3200000 },
  { month: '11월', sales: 3500000 },
  { month: '12월', sales: 3800000 },
]

function SalesChart() {
  const formatCurrency = (value) => {
    return `₩${(value / 1000000).toFixed(1)}M`
  }

  return (
    <div className="bg-white rounded border border-gray-200 p-5">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-gray-900">월별 매출 추이</h2>
        <p className="text-xs text-gray-500 mt-0.5">2024년 기준</p>
      </div>
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={mockSalesData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis 
            dataKey="month" 
            tick={{ fontSize: 12, fill: '#666' }}
            axisLine={{ stroke: '#e5e5e5' }}
          />
          <YAxis 
            tickFormatter={formatCurrency}
            tick={{ fontSize: 12, fill: '#666' }}
            axisLine={{ stroke: '#e5e5e5' }}
          />
          <Tooltip 
            formatter={(value) => formatCurrency(value)}
            contentStyle={{ 
              backgroundColor: '#fff', 
              border: '1px solid #e5e5e5',
              borderRadius: '4px',
              fontSize: '12px'
            }}
          />
          <Line 
            type="monotone" 
            dataKey="sales" 
            stroke="#2563eb" 
            strokeWidth={2.5}
            dot={{ fill: '#2563eb', r: 4 }}
            activeDot={{ r: 6 }}
            name="매출"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export default SalesChart


