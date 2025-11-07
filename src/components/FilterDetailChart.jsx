import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useState, useEffect, useMemo } from 'react'
import { chatsApi, formatDateToISO, formatEndDateToISO } from '../utils/api'

function FilterDetailChart({ filterName, tagHierarchy, hideButtons = false, selectedCountry = null, startDate = null, endDate = null, tags = [] }) {
  const [chartData, setChartData] = useState([])
  const [loading, setLoading] = useState(false)
  const [chartSeries, setChartSeries] = useState([])
  
  // tagHierarchy 구조: { middleTags: [], bottomTagsMap: {} }
  const middleTags = tagHierarchy?.middleTags || []
  const bottomTagsMap = tagHierarchy?.bottomTagsMap || {}
  
  // 선택된 중위 태그 (기본값: null - 선택되지 않은 상태)
  const [selectedMiddleTag, setSelectedMiddleTag] = useState(null)
  
  // 선택된 중위 태그에 해당하는 하위 태그들
  const currentBottomTags = selectedMiddleTag && bottomTagsMap[selectedMiddleTag] 
    ? Array.from(bottomTagsMap[selectedMiddleTag]) 
    : []
  
  // 선택된 하위 태그들
  const [selectedBottomTags, setSelectedBottomTags] = useState([])
  
  // 중위 태그 선택 핸들러 (토글 방식)
  const handleMiddleTagClick = (middleTag) => {
    if (selectedMiddleTag === middleTag) {
      // 이미 선택된 중위 태그를 다시 클릭하면 선택 해제
      setSelectedMiddleTag(null)
      setSelectedBottomTags([])
    } else {
      // 다른 중위 태그 선택
      setSelectedMiddleTag(middleTag)
      // 중위 태그 변경 시 하위 태그 선택 초기화
      setSelectedBottomTags([])
    }
  }
  
  // 하위 태그 토글 핸들러
  const handleBottomTagToggle = (bottomTag) => {
    if (selectedBottomTags.includes(bottomTag)) {
      // 이미 선택된 경우 제거
      setSelectedBottomTags(selectedBottomTags.filter(t => t !== bottomTag))
    } else {
      // 선택 추가
      setSelectedBottomTags([...selectedBottomTags, bottomTag])
    }
  }
  
  // 하위 태그 제거 핸들러
  const handleBottomTagRemove = (bottomTag) => {
    setSelectedBottomTags(selectedBottomTags.filter(t => t !== bottomTag))
  }
  
  // API에서 차트 데이터 가져오기
  useEffect(() => {
    const fetchChartData = async () => {
      if (!startDate || !endDate || !filterName || tags.length === 0) return
      
      try {
        setLoading(true)
        
        // 선택된 태그들 찾기
        const selectedTagIds = []
        
        // 최상위 태그 찾기 (filterName과 일치하는 '/' 없는 태그)
        const topTag = tags.find(tag => {
          const parts = tag.name.split('/')
          return parts.length === 1 && parts[0] === filterName
        })
        
        if (topTag) {
          selectedTagIds.push(topTag.id)
        }
        
        // 선택된 중위 태그가 있으면 해당 태그 찾기
        if (selectedMiddleTag) {
          const middleTagName = `${filterName}/${selectedMiddleTag}`
          const middleTag = tags.find(tag => tag.name === middleTagName)
          if (middleTag) {
            selectedTagIds.push(middleTag.id)
          }
          
          // 선택된 하위 태그들이 있으면 해당 태그들 찾기
          if (selectedBottomTags.length > 0) {
            selectedBottomTags.forEach(bottomTag => {
              const bottomTagName = `${filterName}/${selectedMiddleTag}/${bottomTag}`
              const bottomTagObj = tags.find(tag => tag.name === bottomTagName)
              if (bottomTagObj) {
                selectedTagIds.push(bottomTagObj.id)
              }
            })
          }
        }
        // 중위 태그가 선택되지 않으면 상위 태그만 사용 (이미 topTag.id가 추가됨)
        
        if (selectedTagIds.length === 0) {
          setChartData([])
          setChartSeries([])
          return
        }
        
        // 날짜 형식 변환
        const startDateISO = formatDateToISO(startDate)
        const endDateISO = formatEndDateToISO(endDate)
        
        // 통계 데이터 조회
        const statistics = await chatsApi.getStatistics(startDateISO, endDateISO, selectedTagIds)
        
        // API 응답을 차트 형식으로 변환
        const transformedData = statistics.dates.map((date, index) => {
          const dataPoint = { date }
          statistics.series.forEach(series => {
            dataPoint[series.tagName] = series.data[index]
          })
          return dataPoint
        })
        
        setChartData(transformedData)
        setChartSeries(statistics.series)
      } catch (error) {
        console.error('차트 데이터 조회 실패:', error)
        setChartData([])
        setChartSeries([])
      } finally {
        setLoading(false)
      }
    }
    
    fetchChartData()
  }, [filterName, startDate, endDate, tags, hideButtons, selectedMiddleTag, selectedBottomTags])

  // filterName이 변경될 때만 기본 상태로 리셋 (중위 태그는 선택되지 않은 상태)
  // tagHierarchy는 객체 참조가 변경될 수 있으므로 filterName만 의존성으로 사용
  useEffect(() => {
    setSelectedMiddleTag(null)
    setSelectedBottomTags([])
  }, [filterName])


  // 제목 텍스트 설정
  const getTitle = () => {
    if (filterName === '매장문의') {
      return '매장 문의'
    } else if (filterName === '결제 / 환불') {
      return '결제 / 환불 문의'
    } else if (filterName === '상품문의') {
      return '상품 문의'
    }
    return `${filterName} 문의`
  }

  return (
    <div className="mt-6">
      {/* 제목 */}
      <h2 className="text-xl font-bold mb-4" style={{ color: '#424242' }}>{getTitle()}</h2>

      {/* 필터 버튼들 */}
      {!hideButtons && (
      <div className="mb-4">
        {/* 중위 태그 버튼들 (flex items-center gap-2 flex-wrap) */}
        {middleTags.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            {middleTags.map((middleTag) => {
              const isActive = selectedMiddleTag === middleTag
              return (
                <button
                  key={middleTag}
                  onClick={() => handleMiddleTagClick(middleTag)}
                  className={`px-5 py-2.5 rounded-full text-sm font-semibold transition-colors ${
                    isActive
                      ? 'text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                  style={isActive ? { backgroundColor: '#5E56F0' } : {}}
                >
                  {middleTag}
                </button>
              )
            })}
          </div>
        )}

        {/* 가로 선 (하위 태그가 있는 경우) */}
        {currentBottomTags.length > 0 && (
          <div className="border-t border-gray-200 my-3"></div>
        )}

        {/* 하위 태그 버튼들 */}
        {currentBottomTags.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            {currentBottomTags.map((bottomTag) => {
              const isSelected = selectedBottomTags.includes(bottomTag)
              return (
                <button
                  key={bottomTag}
                  onClick={() => handleBottomTagToggle(bottomTag)}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-colors cursor-pointer border ${
                    isSelected
                      ? ''
                      : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                  style={isSelected ? {
                    backgroundColor: '#E3E2FB',
                    borderColor: '#C7C6EC',
                    color: '#5E56F0'
                  } : {}}
                >
                  <span>{bottomTag}</span>
                  {isSelected && (
                    <svg 
                      className="w-4 h-4" 
                      fill="none" 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                      style={{ color: '#5E56F0' }}
                      onClick={(e) => {
                        e.stopPropagation()
                        handleBottomTagRemove(bottomTag)
                      }}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>
      )}

      {/* 차트 */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        {loading ? (
          <div className="text-center py-8">
            <p className="text-gray-500">차트 데이터를 불러오는 중...</p>
          </div>
        ) : chartData.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500">표시할 데이터가 없습니다.</p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-end mb-4">
              <div className="flex items-center gap-4">
                {chartSeries.map((series, index) => {
                  const colors = ['#6700DD', '#CB48AC', '#A4D3F5', '#10b981', '#f59e0b']
                  const color = colors[index % colors.length]
                  return (
                    <div key={series.tagId} className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }}></div>
                      <span className="text-sm text-gray-600">{series.tagName}</span>
                    </div>
                  )
                })}
              </div>
            </div>
            <ResponsiveContainer width="100%" height={350}>
              <LineChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis 
                  dataKey="date" 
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
                {chartSeries.map((series, index) => {
                  const colors = ['#6700DD', '#CB48AC', '#A4D3F5', '#10b981', '#f59e0b']
                  const color = colors[index % colors.length]
                  return (
                    <Line 
                      key={series.tagId}
                      type="monotone" 
                      dataKey={series.tagName} 
                      stroke={color} 
                      strokeWidth={2.5}
                      dot={{ fill: color, r: 3 }}
                      activeDot={{ r: 5 }}
                      name={series.tagName}
                    />
                  )
                })}
              </LineChart>
            </ResponsiveContainer>
          </>
        )}
      </div>
    </div>
  )
}

export default FilterDetailChart

