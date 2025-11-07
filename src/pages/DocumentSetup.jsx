import { useState, useEffect, useRef } from 'react'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import { teamsApi, tagsApi, formatDateToISO, documentSchedulesApi } from '../utils/api'

function DocumentSetup() {
  const [formData, setFormData] = useState({
    targetTeams: [],
    tags: [],
    languages: [],
    startDate: '',
    cycleValue: '',
    cycleUnit: '일',
  })

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [startDate, setStartDate] = useState(null)
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false)
  const datePickerRef = useRef(null)
  const [teamOptions, setTeamOptions] = useState([]) // 팀 이름 배열 (표시용)
  const [tagOptions, setTagOptions] = useState([]) // 태그 이름 배열 (표시용)
  const [teamsData, setTeamsData] = useState([]) // 팀 전체 데이터 (ID 찾기용)
  const [tagsData, setTagsData] = useState([]) // 태그 전체 데이터 (ID 찾기용)
  const [loading, setLoading] = useState(true)
  
  const languageOptions = ['한국어', '영어', '일본어']
  const cycleUnitOptions = ['일', '주', '월']
  
  // 팀 및 태그 목록 조회
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const [teamsData, tagsData] = await Promise.all([
          teamsApi.getAll(),
          tagsApi.getAll()
        ])
        
        // 팀 데이터 저장 (전체 객체와 이름 배열)
        if (Array.isArray(teamsData)) {
          setTeamsData(teamsData)
          setTeamOptions(teamsData.map(team => team.name))
        } else {
          console.error('팀 데이터 형식 오류:', teamsData)
          setTeamsData([])
          setTeamOptions([])
        }
        
        // 태그 데이터 저장 (전체 객체와 이름 배열)
        if (Array.isArray(tagsData)) {
          const topLevelTags = tagsData.filter(tag => !tag.parentId)
          setTagsData(tagsData)
          setTagOptions(topLevelTags.map(tag => tag.name))
        } else {
          console.error('태그 데이터 형식 오류:', tagsData)
          setTagsData([])
          setTagOptions([])
        }
      } catch (error) {
        console.error('데이터 조회 실패:', error)
        const errorMessage = error.message || '데이터를 불러오는데 실패했습니다.'
        console.error('에러 상세:', errorMessage)
        setTeamOptions([])
        setTagOptions([])
        // 에러 상세 정보를 콘솔에 출력
        console.error('데이터 조회 실패 상세:', {
          error: error,
          message: errorMessage,
          teamsUrl: 'https://a301ce025d78.ngrok-free.app/api/teams',
          tagsUrl: 'https://a301ce025d78.ngrok-free.app/api/tags'
        })
        
        // 개발 환경이거나 에러가 발생한 경우에만 alert 표시
        if (import.meta.env.DEV) {
          alert(`데이터를 불러오는데 실패했습니다.\n\n${errorMessage}\n\n브라우저 콘솔을 확인하세요.`)
        }
      } finally {
        setLoading(false)
      }
    }
    
    fetchData()
  }, [])

  // 외부 클릭 시 날짜 선택기 닫기
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (datePickerRef.current && !datePickerRef.current.contains(event.target)) {
        setIsDatePickerOpen(false)
      }
    }

    if (isDatePickerOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isDatePickerOpen])

  const handleTeamToggle = (team) => {
    setFormData((prev) => {
      const currentArray = prev.targetTeams || []
      const isSelected = currentArray.includes(team)
      
      // 단일 선택: 이미 선택된 팀을 클릭하면 선택 해제, 다른 팀을 클릭하면 해당 팀만 선택
      return {
        ...prev,
        targetTeams: isSelected ? [] : [team],
      }
    })
  }

  const handleTagToggle = (tag) => {
    setFormData((prev) => {
      const currentArray = prev.tags || []
      const isSelected = currentArray.includes(tag)
      
      return {
        ...prev,
        tags: isSelected
          ? currentArray.filter((item) => item !== tag)
          : [...currentArray, tag],
      }
    })
  }

  const handleLanguageToggle = (language) => {
    setFormData((prev) => {
      const currentArray = prev.languages || []
      const isSelected = currentArray.includes(language)
      
      return {
        ...prev,
        languages: isSelected
          ? currentArray.filter((item) => item !== language)
          : [...currentArray, language],
      }
    })
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // 유효성 검사
    if (formData.targetTeams.length === 0) {
      alert('대상 팀을 선택해주세요')
      return
    }
    
    if (formData.tags.length === 0) {
      alert('최소 1개 이상의 상담 태그를 선택해주세요')
      return
    }
    
    if (!formData.startDate) {
      alert('시작일을 선택해주세요')
      return
    }
    
    if (!formData.cycleValue || Number(formData.cycleValue) <= 0) {
      alert('주기 값을 올바르게 입력해주세요')
      return
    }
    
    setIsSubmitting(true)

    try {
      // 팀 이름으로 ID 찾기
      const selectedTeamName = formData.targetTeams[0] // 단일 선택이므로 첫 번째만
      const selectedTeam = teamsData.find(team => team.name === selectedTeamName)
      if (!selectedTeam) {
        throw new Error('선택한 팀을 찾을 수 없습니다')
      }
      
      // 태그 이름으로 ID 찾기
      const selectedTagIds = formData.tags
        .map(tagName => {
          const tag = tagsData.find(t => t.name === tagName)
          return tag ? tag.id : null
        })
        .filter(id => id !== null)
      
      if (selectedTagIds.length === 0) {
        throw new Error('선택한 태그를 찾을 수 없습니다')
      }
      
      // 주기 단위를 일로 변환
      let periodDays = Number(formData.cycleValue)
      if (formData.cycleUnit === '주') {
        periodDays = Number(formData.cycleValue) * 7
      } else if (formData.cycleUnit === '월') {
        periodDays = Number(formData.cycleValue) * 30 // 대략 30일로 계산
      }
      
      // 시작일을 ISO 8601 형식으로 변환
      const startDateISO = formatDateToISO(startDate)
      if (!startDateISO) {
        throw new Error('시작일 형식이 올바르지 않습니다')
      }
      
      // API 요청 데이터 구성
      const payload = {
        teamId: selectedTeam.id,
        tagIds: selectedTagIds,
        startDate: startDateISO,
        periodDays: periodDays,
      }

      console.log('전송할 데이터:', payload)
      
      // API 호출
      const response = await documentSchedulesApi.create(payload)
      
      console.log('서버 응답:', response)
      
      // 성공 메시지 표시
      alert('도큐먼트 주기 생성 정보가 서버로 전송되었습니다')
      
      // 폼 초기화 (선택사항)
      // setFormData({
      //   targetTeams: [],
      //   tags: [],
      //   languages: [],
      //   startDate: '',
      //   cycleValue: '',
      //   cycleUnit: '일',
      // })
      // setStartDate(null)
    } catch (error) {
      console.error('에러 발생:', error)
      const errorMessage = error.message || '전송 중 오류가 발생했습니다'
      alert(`오류: ${errorMessage}`)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="max-w-7xl mx-auto">
      {/* 페이지 제목 */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">도큐먼트 설정</h1>
        <p className="text-sm text-gray-600 mt-1">도큐먼트 생성 조건을 입력하세요.</p>
      </div>

      {loading ? (
        <div className="bg-white rounded-lg border border-gray-200 p-6 text-center">
          <p className="text-gray-500">데이터를 불러오는 중...</p>
        </div>
      ) : (
      <form onSubmit={handleSubmit} className="bg-white rounded-lg border border-gray-200 p-6">
        {/* 대상 팀 */}
        <div className="mb-6 flex items-center">
          <div className="flex items-center gap-2" style={{ width: '200px', flexShrink: 0 }}>
            <label className="text-base font-bold text-gray-700 whitespace-nowrap">
              대상 팀
            </label>
            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div className="flex items-center" style={{ backgroundColor: '#EDEDED', borderRadius: '8px', overflow: 'hidden' }}>
            {teamOptions.length > 0 ? teamOptions.map((team, index) => {
              const isSelected = formData.targetTeams.includes(team)
              return (
                <button
                  key={team}
                  type="button"
                  onClick={() => handleTeamToggle(team)}
                  className="text-base font-bold transition-colors whitespace-nowrap flex items-center justify-center"
                  style={{
                    width: '210px',
                    height: '45px',
                    color: isSelected ? '#424242' : '#ACACAE',
                    backgroundColor: isSelected ? '#FFFFFF' : 'transparent',
                    border: '3px solid #EDEDED',
                    borderRadius: '8px',
                    borderRight: index < teamOptions.length - 1 ? '3px solid #EDEDED' : '3px solid #EDEDED'
                  }}
                >
                  {team}
                </button>
              )
            }) : (
              <div className="px-4 py-2 text-sm text-gray-500">팀 데이터가 없습니다.</div>
            )}
          </div>
        </div>

        {/* 상담 태그 */}
        <div className="mb-6 flex items-start">
          <div className="flex items-center gap-2" style={{ width: '200px', flexShrink: 0 }}>
            <label className="text-base font-bold text-gray-700 whitespace-nowrap">
              상담 태그
            </label>
            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div className="flex-1">
            {/* 선택된 태그 표시 */}
            {formData.tags.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap mb-3">
                {formData.tags.map((tag) => (
                  <div
                    key={tag}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-bold border"
                    style={{
                      backgroundColor: '#E3E2FB',
                      borderColor: '#C7C6EC',
                      color: '#5E56F0'
                    }}
                  >
                    <span>{tag}</span>
                    <button
                      type="button"
                      onClick={() => handleTagToggle(tag)}
                      className="flex items-center justify-center"
                      style={{ color: '#5E56F0' }}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
            {/* 추가 가능한 태그 버튼들 */}
            <div className="flex items-center gap-2 flex-wrap">
              {tagOptions.length > 0 ? tagOptions
                .filter(tag => !formData.tags.includes(tag))
                .map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleTagToggle(tag)}
                    className="flex items-center gap-1 px-4 py-2 rounded-full text-sm font-bold border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    <span>{tag}</span>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                  </button>
                )) : (
                  <div className="text-sm text-gray-500">태그 데이터가 없습니다.</div>
                )}
            </div>
          </div>
        </div>

        {/* 언어 선택 */}
        <div className="mb-6 flex items-center">
          <div className="flex items-center gap-2" style={{ width: '200px', flexShrink: 0 }}>
            <label className="text-base font-bold text-gray-700 whitespace-nowrap">
              언어
            </label>
            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div className="flex items-center" style={{ backgroundColor: '#EDEDED', borderRadius: '8px', overflow: 'hidden' }}>
            {languageOptions.map((language, index) => {
              const isSelected = formData.languages.includes(language)
              return (
                <button
                  key={language}
                  type="button"
                  onClick={() => handleLanguageToggle(language)}
                  className="text-base font-bold transition-colors whitespace-nowrap flex items-center justify-center"
                  style={{
                    width: '210px',
                    height: '45px',
                    color: isSelected ? '#424242' : '#ACACAE',
                    backgroundColor: isSelected ? '#FFFFFF' : 'transparent',
                    border: '3px solid #EDEDED',
                    borderRadius: '8px',
                    borderRight: index < languageOptions.length - 1 ? '3px solid #EDEDED' : '3px solid #EDEDED'
                  }}
                >
                  {language}
                </button>
              )
            })}
          </div>
        </div>

        {/* 시작일 */}
        <div className="mb-6 flex items-center">
          <div className="flex items-center gap-2" style={{ width: '200px', flexShrink: 0 }}>
            <label
              htmlFor="startDate"
              className="text-base font-bold text-gray-700 whitespace-nowrap"
            >
              시작일
            </label>
          </div>
          <div className="relative" ref={datePickerRef}>
            <button 
              onClick={() => setIsDatePickerOpen(!isDatePickerOpen)}
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg transition-colors" 
              style={{ backgroundColor: '#EFEFEF' }}
            >
              <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span className="text-sm font-semibold whitespace-nowrap" style={{ color: '#242424' }}>
                {startDate 
                  ? `${startDate.getFullYear()}.${String(startDate.getMonth() + 1).padStart(2, '0')}.${String(startDate.getDate()).padStart(2, '0')}`
                  : '연도 - 월 - 일'}
              </span>
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            
            {isDatePickerOpen && (
              <div className="absolute top-full left-0 mt-2 z-50 bg-white border border-gray-300 rounded-lg shadow-lg p-4">
                <div className="flex flex-col gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">시작일</label>
                    <DatePicker
                      selected={startDate}
                      onChange={(date) => {
                        setStartDate(date)
                        if (date) {
                          const year = date.getFullYear()
                          const month = String(date.getMonth() + 1).padStart(2, '0')
                          const day = String(date.getDate()).padStart(2, '0')
                          setFormData(prev => ({
                            ...prev,
                            startDate: `${year}-${month}-${day}`
                          }))
                        }
                        setIsDatePickerOpen(false)
                      }}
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
        </div>

        {/* 주기 */}
        <div className="mb-6 flex items-start">
          <div className="flex items-center gap-2" style={{ width: '200px', flexShrink: 0 }}>
            <label className="text-base font-bold text-gray-700 whitespace-nowrap">
              주기
            </label>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                id="cycleValue"
                name="cycleValue"
                value={formData.cycleValue}
                onChange={handleChange}
                min="1"
                required
                placeholder="예: 7"
                className="w-24 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
              />
              <select
                id="cycleUnit"
                name="cycleUnit"
                value={formData.cycleUnit}
                onChange={handleChange}
                required
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition bg-white"
              >
                {cycleUnitOptions.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </div>
            <p className="mt-1 text-sm" style={{ color: '#606060' }}>
              도큐먼트 생성 주기를 입력하세요. 예: 7일
            </p>
          </div>
        </div>

        {/* 저장하기 버튼 */}
        <div className="flex justify-end mt-6">
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-8 py-2 text-white font-semibold rounded-lg shadow-md hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition"
            style={{ backgroundColor: '#5E56F0', minWidth: '150px' }}
          >
            {isSubmitting ? '저장 중...' : '저장하기'}
          </button>
        </div>
      </form>
      )}
    </div>
  )
}

export default DocumentSetup
