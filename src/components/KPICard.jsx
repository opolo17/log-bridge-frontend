function KPICard({ title, value, change, changeType, icon }) {
  const getIconDisplay = () => {
    if (!icon) return null
    
    // 국기 이모지인지 확인 (한국, 미국, 일본)
    const flagEmojis = ['🇰🇷', '🇺🇸', '🇯🇵']
    if (flagEmojis.includes(icon)) {
      return (
        <div className="w-6 h-6 rounded-full overflow-hidden flex items-center justify-center" style={{ fontSize: '14px', lineHeight: '1' }}>
          {icon}
        </div>
      )
    }
    
    // "all" 텍스트인 경우
    if (icon === 'all' || icon === 'ALL') {
      return (
        <div className="w-6 h-6 rounded-full overflow-hidden flex items-center justify-center bg-gray-200" style={{ fontSize: '8px', lineHeight: '1', fontWeight: 'bold', color: '#242424' }}>
          all
        </div>
      )
    }
    
    // 기타 경우 (기존 이모지 등)
    return (
      <div className="text-2xl">
        {icon}
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow-sm p-5 relative" style={{ border: '3px solid #EDEDED' }}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-600 mb-2">{title}</p>
          <div className="flex items-baseline mb-2 justify-between gap-1">
            <span className="text-3xl font-bold text-gray-800">{value}</span>
            {change && (
              <div className="flex items-baseline gap-1">
                <span className="text-sm text-gray-500">{change}</span>
                <svg 
                  className="w-3 h-3 text-gray-500" 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  {changeType === 'up' ? (
                    // 위쪽 화살표 (증가)
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                  ) : (
                    // 아래쪽 화살표 (감소)
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  )}
                </svg>
              </div>
            )}
          </div>
        </div>
        {icon && (
          <div className="absolute top-4 right-4">
            {getIconDisplay()}
          </div>
        )}
      </div>
    </div>
  )
}

export default KPICard


