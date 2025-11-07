// 개발 환경에서는 프록시를 통해 API 호출, 프로덕션에서는 직접 호출
const API_BASE_URL = import.meta.env.DEV 
  ? '' // 개발 환경: Vite 프록시 사용
  : 'https://a301ce025d78.ngrok-free.app' // 프로덕션: 직접 호출

// API 호출 헬퍼 함수
async function apiCall(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`
  const config = {
    ...options,
    mode: 'cors',
    credentials: 'omit',
    headers: {
      'Content-Type': 'application/json',
      'ngrok-skip-browser-warning': 'true', // ngrok 브라우저 경고 스킵
      ...options.headers,
    },
  }

  try {
    const response = await fetch(url, config)
    
    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`
      try {
        const errorData = await response.json()
        errorMessage = errorData.error || errorMessage
      } catch (e) {
        // JSON 파싱 실패 시 텍스트로 시도
        try {
          const text = await response.text()
          errorMessage = text || errorMessage
        } catch (e2) {
          // 텍스트도 실패하면 기본 메시지 사용
        }
      }
      console.error('API 호출 실패:', {
        url,
        status: response.status,
        statusText: response.statusText,
        error: errorMessage
      })
      throw new Error(errorMessage)
    }
    
    return await response.json()
  } catch (error) {
    console.error('API 호출 실패:', {
      url,
      error: error.message,
      stack: error.stack
    })
    // 네트워크 오류인 경우 더 자세한 메시지
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error(`네트워크 오류: API 서버에 연결할 수 없습니다. (${url})`)
    }
    throw error
  }
}

// Teams API
export const teamsApi = {
  // 모든 팀 조회
  getAll: () => apiCall('/api/teams'),
  
  // 팀 동기화
  sync: () => apiCall('/api/teams/sync', { method: 'POST' }),
}

// Tags API
export const tagsApi = {
  // 모든 태그 조회
  getAll: () => apiCall('/api/tags'),
  
  // 특정 태그의 하위 태그 조회
  getChildren: (tagId) => apiCall(`/api/tags/${tagId}/children`),
  
  // 태그 동기화
  sync: () => apiCall('/api/tags/sync', { method: 'POST' }),
}

// Chats API
export const chatsApi = {
  // 채팅 통계 조회 (차트용)
  getStatistics: (startDate, endDate, tagIds) => {
    const params = new URLSearchParams({
      startDate: startDate,
      endDate: endDate,
      tagIds: tagIds.join(','),
    })
    return apiCall(`/api/chats/statistics?${params.toString()}`)
  },
  
  // 채팅 개수 조회
  getCount: (startDate, endDate, tagIds = null) => {
    const params = new URLSearchParams({
      startDate: startDate,
      endDate: endDate,
    })
    if (tagIds && tagIds.length > 0) {
      params.append('tagIds', tagIds.join(','))
    }
    return apiCall(`/api/chats/count?${params.toString()}`)
  },
  
  // 채팅 동기화
  sync: (startDate = null, endDate = null) => {
    const params = new URLSearchParams()
    if (startDate) params.append('startDate', startDate)
    if (endDate) params.append('endDate', endDate)
    const queryString = params.toString() ? `?${params.toString()}` : ''
    return apiCall(`/api/chats/sync${queryString}`, { method: 'POST' })
  },
  
  // 가짜 데이터 로드
  loadMockData: () => apiCall('/api/chats/load-mock-data', { method: 'POST' }),
}

// 날짜를 ISO 8601 형식으로 변환
export function formatDateToISO(date) {
  if (!date) return null
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}T00:00:00`
}

// 종료 날짜를 ISO 8601 형식으로 변환 (23:59:59)
export function formatEndDateToISO(date) {
  if (!date) return null
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}T23:59:59`
}

// Document Schedules API
export const documentSchedulesApi = {
  // 스케줄 생성
  create: (data) => {
    return apiCall('/api/document-schedules', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },
  
  // 모든 스케줄 조회
  getAll: () => apiCall('/api/document-schedules'),
  
  // 특정 스케줄 조회
  getById: (scheduleId) => apiCall(`/api/document-schedules/${scheduleId}`),
  
  // 특정 팀의 스케줄 조회
  getByTeam: (teamId) => apiCall(`/api/document-schedules/team/${teamId}`),
  
  // 스케줄 삭제
  delete: (scheduleId) => apiCall(`/api/document-schedules/${scheduleId}`, { method: 'DELETE' }),
  
  // 스케줄 실행 (테스트용)
  execute: (scheduleId) => apiCall(`/api/document-schedules/${scheduleId}/execute`, { method: 'POST' }),
}

