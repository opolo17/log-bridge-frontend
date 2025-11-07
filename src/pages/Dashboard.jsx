import { useState, useEffect, useRef, useMemo } from 'react'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import KPICard from '../components/KPICard'
import FilterDetailChart from '../components/FilterDetailChart'
import { tagsApi, formatDateToISO, formatEndDateToISO } from '../utils/api'

function Dashboard() {
  const [activeFilter, setActiveFilter] = useState('교환')
  const [selectedFilters, setSelectedFilters] = useState(['교환', '배송', '매장문의']) // 모든 국가 선택 시 중복 선택을 위한 상태
  const [startDate, setStartDate] = useState(new Date(2025, 10, 1)) // 2025.11.01
  const [endDate, setEndDate] = useState(new Date(2025, 10, 7)) // 2025.11.07
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false)
  const datePickerRef = useRef(null)
  const [selectedCountry, setSelectedCountry] = useState('한국')
  const [isCountryPickerOpen, setIsCountryPickerOpen] = useState(false)
  const countryPickerRef = useRef(null)
  const [selectedLanguage, setSelectedLanguage] = useState('한국어')
  const [isLanguagePickerOpen, setIsLanguagePickerOpen] = useState(false)
  const languagePickerRef = useRef(null)
  const [tags, setTags] = useState([])
  const [loading, setLoading] = useState(true)
  
  const countries = ['모든 국가', '한국', '미국', '일본']
  const languages = ['한국어', '영어', '일본어']
  
  // 태그 목록 조회
  useEffect(() => {
    const fetchTags = async () => {
      try {
        setLoading(true)
        const tagsData = await tagsApi.getAll()
        if (Array.isArray(tagsData)) {
          setTags(tagsData)
        } else {
          console.error('태그 데이터 형식 오류:', tagsData)
          setTags([])
        }
      } catch (error) {
        console.error('태그 목록 조회 실패:', error)
        // 에러 메시지에 상세 정보 포함
        const errorMessage = error.message || '태그 목록을 불러오는데 실패했습니다.'
        console.error('에러 상세:', errorMessage)
        setTags([]) // 빈 배열로 설정하여 앱이 계속 작동하도록
        // 에러 상세 정보를 콘솔에 출력
        console.error('태그 목록 조회 실패 상세:', {
          error: error,
          message: errorMessage,
          url: 'https://a301ce025d78.ngrok-free.app/api/tags'
        })
        
        // 개발 환경이거나 에러가 발생한 경우에만 alert 표시
        // 프로덕션에서는 조용히 실패하고 빈 배열 사용
        if (import.meta.env.DEV) {
          alert(`태그 목록을 불러오는데 실패했습니다.\n\n${errorMessage}\n\n브라우저 콘솔을 확인하세요.`)
        }
      } finally {
        setLoading(false)
      }
    }
    
    fetchTags()
  }, [])
  
  const getCountryFlag = (country) => {
    switch(country) {
      case '한국': return '🇰🇷'
      case '미국': return '🇺🇸'
      case '일본': return '🇯🇵'
      default: return null
    }
  }
  
  const getCountryDisplay = (country) => {
    if (country === '모든 국가') {
      return 'all'
    }
    return getCountryFlag(country)
  }
  
  // 외부 클릭 시 날짜 선택기 닫기
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (datePickerRef.current && !datePickerRef.current.contains(event.target)) {
        setIsDatePickerOpen(false)
      }
      if (countryPickerRef.current && !countryPickerRef.current.contains(event.target)) {
        setIsCountryPickerOpen(false)
      }
      if (languagePickerRef.current && !languagePickerRef.current.contains(event.target)) {
        setIsLanguagePickerOpen(false)
      }
    }

    if (isDatePickerOpen || isCountryPickerOpen || isLanguagePickerOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isDatePickerOpen, isCountryPickerOpen, isLanguagePickerOpen])
  
  // 태그 이름을 파싱하여 계층 구조 추출
  const parseTagHierarchy = (tagName) => {
    const parts = tagName.split('/')
    if (parts.length === 1) {
      // '/' 없는 태그: 최상위 태그
      return { top: parts[0], middle: null, bottom: null }
    } else if (parts.length === 2) {
      // '/' 한 개: 상위/중위
      return { top: parts[0], middle: parts[1], bottom: null }
    } else if (parts.length === 3) {
      // '/' 두 개: 상위/중위/하위
      return { top: parts[0], middle: parts[1], bottom: parts[2] }
    }
    return null
  }

  // 태그 데이터를 기반으로 필터 맵 생성
  const buildSubFiltersMap = () => {
    const map = {}
    
    // 태그를 계층 구조로 그룹화
    const tagHierarchy = {}
    
    tags.forEach(tag => {
      const hierarchy = parseTagHierarchy(tag.name)
      if (!hierarchy) return
      
      const { top, middle, bottom } = hierarchy
      
      if (!tagHierarchy[top]) {
        tagHierarchy[top] = {
          middleTags: new Set(),
          bottomTags: {} // { middleTag: Set<bottomTag> }
        }
      }
      
      if (middle) {
        tagHierarchy[top].middleTags.add(middle)
        
        if (bottom) {
          if (!tagHierarchy[top].bottomTags[middle]) {
            tagHierarchy[top].bottomTags[middle] = new Set()
          }
          tagHierarchy[top].bottomTags[middle].add(bottom)
        }
      }
    })
    
    // 각 최상위 태그별로 중위/하위 태그 구조 생성
    Object.keys(tagHierarchy).forEach(topTag => {
      const hierarchy = tagHierarchy[topTag]
      const middleTags = Array.from(hierarchy.middleTags)
      const bottomTagsMap = hierarchy.bottomTags
      
      // 중위 태그가 있으면 중위 태그 목록, 없으면 빈 배열
      map[topTag] = {
        middleTags: middleTags.length > 0 ? middleTags : [],
        bottomTagsMap: bottomTagsMap
      }
    })
    
    return map
  }
  
  const subFiltersMap = useMemo(() => buildSubFiltersMap(), [tags])
  
  // 태그 이름으로 필터 버튼 목록 생성 (최상위 태그만)
  const getFilterButtons = () => {
    // 태그 이름에서 '/' 없는 태그들만 최상위 태그로 사용
    const topLevelTags = tags
      .map(tag => {
        const hierarchy = parseTagHierarchy(tag.name)
        return hierarchy ? hierarchy.top : null
      })
      .filter((top, index, self) => top && self.indexOf(top) === index) // 중복 제거
    
    if (selectedCountry === '모든 국가') {
      // 모든 국가 선택 시: 교환, 배송, 매장문의만 표시 (존재하는 경우)
      return topLevelTags.filter(name => ['교환', '배송', '매장문의'].includes(name))
    }
    return topLevelTags
  }
  
  const filterButtons = getFilterButtons()

  // Mock KPI 데이터
  const kpiData = [
    {
      title: '교환',
      value: '1,454',
      change: '+11.01%',
      changeType: 'up',
      icon: 'all',
    },
    {
      title: '결제/환불',
      value: '892',
      change: '-5.23%',
      changeType: 'down',
      icon: '🇯🇵',
    },
    {
      title: '결제/환불',
      value: '2,341',
      change: '+18.45%',
      changeType: 'up',
      icon: '🇺🇸',
    },
    {
      title: '배송',
      value: '3,128',
      change: '+7.89%',
      changeType: 'up',
      icon: '🇰🇷',
    },
  ]

  // 국가 변경 시 선택된 필터 초기화
  useEffect(() => {
    if (tags.length > 0) {
      const topLevelTags = tags
        .map(tag => {
          const hierarchy = parseTagHierarchy(tag.name)
          return hierarchy ? hierarchy.top : null
        })
        .filter((top, index, self) => top && self.indexOf(top) === index) // 중복 제거
      
      if (selectedCountry === '모든 국가') {
        const defaultFilters = topLevelTags.filter(name => ['교환', '배송', '매장문의'].includes(name))
        if (defaultFilters.length > 0) {
          setSelectedFilters(defaultFilters)
        }
      } else {
        if (topLevelTags.length > 0) {
          setActiveFilter(topLevelTags[0])
        }
      }
    }
  }, [selectedCountry, tags])

  // 모든 국가 선택 시 필터 토글 핸들러
  const handleFilterToggle = (filter) => {
    if (selectedCountry === '모든 국가') {
      setSelectedFilters(prev => {
        if (prev.includes(filter)) {
          // 최소 하나는 선택되어야 함
          if (prev.length === 1) return prev
          return prev.filter(f => f !== filter)
        } else {
          return [...prev, filter]
        }
      })
    } else {
      setActiveFilter(filter)
    }
  }

  return (
    <div className="max-w-7xl mx-auto">
      {/* 페이지 제목 */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">대시보드</h1>
      </div>

      {/* KPI 카드 그리드 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {kpiData.map((kpi, index) => (
          <KPICard
            key={index}
            title={kpi.title}
            value={kpi.value}
            change={kpi.change}
            changeType={kpi.changeType}
            icon={kpi.icon}
          />
        ))}
      </div>

      {/* 전체 문의 섹션 */}
      <div className="mb-4">
        <h2 className="text-lg font-semibold mb-3" style={{ color: '#656565' }}>전체 문의</h2>
        
        <div className="flex items-center gap-3 flex-wrap">
          {/* 날짜 선택기 */}
          <div className="relative" ref={datePickerRef}>
            <button 
              onClick={() => setIsDatePickerOpen(!isDatePickerOpen)}
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg transition-colors" 
              style={{ backgroundColor: '#EFEFEF' }}
            >
              <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span className="text-sm font-semibold" style={{ color: '#242424' }}>
                {startDate.getFullYear()}.{String(startDate.getMonth() + 1).padStart(2, '0')}.{String(startDate.getDate()).padStart(2, '0')} - {endDate.getFullYear()}.{String(endDate.getMonth() + 1).padStart(2, '0')}.{String(endDate.getDate()).padStart(2, '0')}
              </span>
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            
            {isDatePickerOpen && (
              <div className="absolute top-full left-0 mt-2 z-50 bg-white border border-gray-300 rounded-lg shadow-lg p-4">
                <div className="flex flex-col gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">시작 날짜</label>
                    <DatePicker
                      selected={startDate}
                      onChange={(date) => {
                        setStartDate(date)
                        if (date > endDate) {
                          setEndDate(date)
                        }
                      }}
                      selectsStart
                      startDate={startDate}
                      endDate={endDate}
                      dateFormat="yyyy.MM.dd"
                      className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">종료 날짜</label>
                    <DatePicker
                      selected={endDate}
                      onChange={(date) => {
                        setEndDate(date)
                        if (date < startDate) {
                          setStartDate(date)
                        }
                      }}
                      selectsEnd
                      startDate={startDate}
                      endDate={endDate}
                      minDate={startDate}
                      dateFormat="yyyy.MM.dd"
                      className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                    />
                  </div>
                  <button
                    onClick={() => setIsDatePickerOpen(false)}
                    className="px-4 py-2 text-white rounded-lg text-sm font-semibold transition-colors"
                    style={{ backgroundColor: '#5E56F0' }}
                    onMouseEnter={(e) => e.target.style.backgroundColor = '#4E46E5'}
                    onMouseLeave={(e) => e.target.style.backgroundColor = '#5E56F0'}
                  >
                    확인
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 지역 선택기 */}
          <div className="relative" ref={countryPickerRef}>
            <button 
              onClick={() => setIsCountryPickerOpen(!isCountryPickerOpen)}
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg transition-colors" 
              style={{ backgroundColor: '#EFEFEF' }}
            >
              <div className="w-4 h-4 rounded-full overflow-hidden flex items-center justify-center bg-gray-200" style={{ fontSize: '8px', lineHeight: '1', fontWeight: 'bold', color: '#242424' }}>
                {getCountryDisplay(selectedCountry) || 'all'}
              </div>
              <span className="text-sm font-semibold" style={{ color: '#242424' }}>{selectedCountry}</span>
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            
            {isCountryPickerOpen && (
              <div className="absolute top-full left-0 mt-2 z-50 bg-white border border-gray-300 rounded-lg shadow-lg min-w-[150px]">
                {countries.map((country) => (
                  <button
                    key={country}
                    onClick={() => {
                      setSelectedCountry(country)
                      setIsCountryPickerOpen(false)
                    }}
                    className={`w-full px-4 py-2 text-left text-sm font-semibold hover:bg-gray-50 transition-colors flex items-center gap-2 ${
                      selectedCountry === country ? 'bg-gray-50' : ''
                    }`}
                    style={{ color: '#242424' }}
                  >
                    <div className={`w-4 h-4 rounded-full overflow-hidden flex items-center justify-center ${country === '모든 국가' ? 'bg-gray-200' : ''}`} style={{ fontSize: country === '모든 국가' ? '8px' : '12px', lineHeight: '1', fontWeight: country === '모든 국가' ? 'bold' : 'normal', color: country === '모든 국가' ? '#242424' : 'inherit' }}>
                      {getCountryDisplay(country) || 'all'}
                    </div>
                    <span>{country}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 언어 선택기 및 다운로드 */}
          <div className="flex items-center gap-2 ml-auto">
            <div className="relative" ref={languagePickerRef}>
              <button 
                onClick={(e) => {
                  e.stopPropagation()
                  setIsLanguagePickerOpen(!isLanguagePickerOpen)
                }}
                className="flex items-center gap-1 text-sm text-gray-700 hover:text-gray-900"
              >
                <span>{selectedLanguage}</span>
                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              
              {isLanguagePickerOpen && (
                <div className="absolute top-full right-0 mt-2 z-50 bg-white border border-gray-300 rounded-lg shadow-lg min-w-[120px]">
                  {languages.map((language) => (
                    <button
                      key={language}
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedLanguage(language)
                        setIsLanguagePickerOpen(false)
                      }}
                      className={`w-full px-4 py-2 text-left text-sm font-semibold hover:bg-gray-50 transition-colors ${
                        selectedLanguage === language ? 'bg-gray-50' : ''
                      }`}
                      style={{ color: '#242424' }}
                    >
                      {language}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 다운로드 버튼 */}
            <button 
              onClick={() => {
                alert('다운로드가 완료되었습니다.')
              }}
              className="p-2 text-gray-600 hover:text-gray-900 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* 필터 버튼 */}
      {!loading && filterButtons.length > 0 && (
      <div className="flex items-center gap-2 flex-wrap mb-6">
        {filterButtons.map((filter) => {
          const isActive = selectedCountry === '모든 국가' 
            ? selectedFilters.includes(filter)
            : activeFilter === filter
          return (
            <button
              key={filter}
              onClick={() => handleFilterToggle(filter)}
              className="px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
              style={{
                color: isActive ? '#424242' : '#ACACAE',
                border: isActive ? '2px solid #C8C7FE' : '1px solid #EDEDED',
                backgroundColor: isActive ? 'transparent' : 'transparent'
              }}
            >
              {filter}
            </button>
          )
        })}
      </div>
      )}

      {/* AI 인사이트 박스 (모든 국가 선택 시) */}
      {selectedCountry === '모든 국가' && (
        <div className="mb-6 rounded-lg" style={{ backgroundColor: '#ECF2F9', padding: '20px 32px' }}>
          <div className="flex gap-6 items-center">
            <div className="flex-shrink-0">
              <div className="text-base font-semibold" style={{ color: '#649AE4' }}>
                AI 인사이트
              </div>
            </div>
            <div className="flex-1 text-base leading-relaxed" style={{ color: '#649AE4' }}>
              별 하나에 추억과 별 하나에 사랑과 별 하나에 쓸쓸함과 별 하나에 동경과 별 하나에 시와 별 하나에
              <br />
              어머니, 어머니, 어머님, 나는 별 하나에 아름다운 말 한 마디씩 불러 봅니다.
            </div>
          </div>
        </div>
      )}

      {/* 필터 상세 섹션 */}
      {loading ? (
        <div className="text-center py-8">
          <p className="text-gray-500">데이터를 불러오는 중...</p>
        </div>
      ) : (
        <>
          {selectedCountry === '모든 국가' ? (
            // 모든 국가 선택 시: 선택된 필터들의 그래프만 표시 (버튼 없음)
            <>
              {selectedFilters.map((filter) => (
                subFiltersMap[filter] && (
                  <FilterDetailChart 
                    key={filter}
                    filterName={filter}
                    tagHierarchy={subFiltersMap[filter]}
                    hideButtons={true}
                    selectedCountry={selectedCountry}
                    startDate={startDate}
                    endDate={endDate}
                    tags={tags}
                  />
                )
              ))}
            </>
          ) : (
            // 다른 국가 선택 시: 선택된 필터의 그래프만 표시
            subFiltersMap[activeFilter] && (
              <FilterDetailChart 
                filterName={activeFilter}
                tagHierarchy={subFiltersMap[activeFilter]}
                selectedCountry={selectedCountry}
                startDate={startDate}
                endDate={endDate}
                tags={tags}
              />
            )
          )}
        </>
      )}
    </div>
  )
}

export default Dashboard
