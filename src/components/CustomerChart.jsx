import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

const mockCustomerData = [
  { category: '20대', count: 1200 },
  { category: '30대', count: 2800 },
  { category: '40대', count: 2100 },
  { category: '50대', count: 1500 },
  { category: '60대+', count: 800 },
]

function CustomerChart() {
  return (
    <div className="bg-white rounded border border-gray-200 p-5">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-gray-900">연령대별 고객 분포</h2>
        <p className="text-xs text-gray-500 mt-0.5">전체 고객 기준</p>
      </div>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={mockCustomerData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis 
            dataKey="category" 
            tick={{ fontSize: 12, fill: '#666' }}
            axisLine={{ stroke: '#e5e5e5' }}
          />
          <YAxis 
            tick={{ fontSize: 12, fill: '#666' }}
            axisLine={{ stroke: '#e5e5e5' }}
          />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: '#fff', 
              border: '1px solid #e5e5e5',
              borderRadius: '4px',
              fontSize: '12px'
            }}
          />
          <Bar 
            dataKey="count" 
            fill="#10b981" 
            name="고객 수"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export default CustomerChart


