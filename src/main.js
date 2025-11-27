import './style.css'

// 대화 히스토리 관리
let chatHistory = [
  {
    role: 'system',
    content: '당신은 친절한 저녁 메뉴 추천 챗봇입니다. 사용자의 요청에 따라 맛있고 건강한 저녁 메뉴를 추천해주세요. 친근하고 따뜻한 톤으로 대화하세요.'
  }
];

// API Key 상태 확인 및 표시
async function checkAPIKeyStatus() {
  const apiKey = import.meta.env.VITE_OPENAI_API_KEY;
  const statusDiv = document.getElementById('api-status');
  
  if (!apiKey) {
    statusDiv.innerHTML = `
      <div class="api-status-error">
        ⚠️ API Key가 설정되지 않았습니다. .env 파일에 VITE_OPENAI_API_KEY를 설정해주세요.
      </div>
    `;
    return false;
  }
  
  // API Key 유효성 간단 테스트 (실제 API 호출 없이 형식만 체크)
  try {
    // 실제 API 호출로 테스트
    const testResponse = await fetch('https://api.openai.com/v1/models', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
    });
    
    if (testResponse.ok) {
      statusDiv.innerHTML = `
        <div class="api-status-success">
          ✅ API Key가 정상적으로 작동합니다!
        </div>
      `;
      return true;
    } else {
      statusDiv.innerHTML = `
        <div class="api-status-error">
          ❌ API Key 인증에 실패했습니다. API Key를 확인해주세요.
        </div>
      `;
      return false;
    }
  } catch (error) {
    statusDiv.innerHTML = `
      <div class="api-status-error">
        ⚠️ API 연결 오류가 발생했습니다: ${error.message}
      </div>
    `;
    return false;
  }
}

// ChatGPT API 호출 함수
async function callChatGPT(userMessage) {
  const apiKey = import.meta.env.VITE_OPENAI_API_KEY;
  
  if (!apiKey) {
    throw new Error('API Key가 설정되지 않았습니다.');
  }
  
  // 사용자 메시지를 히스토리에 추가
  chatHistory.push({
    role: 'user',
    content: userMessage
  });
  
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-3.5-turbo',
      messages: chatHistory, // 전체 대화 히스토리 전송
      temperature: 0.7,
      max_tokens: 500
    }),
  });
  
  if (!response.ok) {
    // API 호출 실패 시 사용자 메시지도 히스토리에서 제거
    chatHistory.pop();
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `API 오류: ${response.status}`);
  }
  
  const data = await response.json();
  const botResponse = data.choices[0].message.content;
  
  // 봇 응답을 히스토리에 추가
  chatHistory.push({
    role: 'assistant',
    content: botResponse
  });
  
  return botResponse;
}

// 메시지 추가 함수
function addMessage(content, isUser) {
  const messagesContainer = document.getElementById('messages');
  const messageDiv = document.createElement('div');
  messageDiv.className = `message ${isUser ? 'user-message' : 'bot-message'}`;
  messageDiv.textContent = content;
  messagesContainer.appendChild(messageDiv);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// 전송 버튼 클릭 이벤트
async function handleSend() {
  const input = document.getElementById('user-input');
  const message = input.value.trim();
  
  if (!message) return;
  
  // 사용자 메시지 표시
  addMessage(message, true);
  input.value = '';
  
  // 입력 비활성화
  input.disabled = true;
  document.getElementById('send-btn').disabled = true;
  
  // 로딩 메시지 표시
  const loadingDiv = document.createElement('div');
  loadingDiv.className = 'message bot-message loading';
  loadingDiv.textContent = '메뉴를 추천하고 있어요... 🍽️';
  document.getElementById('messages').appendChild(loadingDiv);
  document.getElementById('messages').scrollTop = document.getElementById('messages').scrollHeight;
  
  try {
    // ChatGPT API 호출
    const response = await callChatGPT(message);
    
    // 로딩 메시지 제거
    loadingDiv.remove();
    
    // 봇 응답 표시
    addMessage(response, false);
  } catch (error) {
    // 로딩 메시지 제거
    loadingDiv.remove();
    
    // 에러 메시지 표시
    addMessage(`죄송합니다. 오류가 발생했습니다: ${error.message}`, false);
  } finally {
    // 입력 다시 활성화
    input.disabled = false;
    document.getElementById('send-btn').disabled = false;
    input.focus();
  }
}

// 초기화
async function init() {
  // API Key 상태 확인
  await checkAPIKeyStatus();
  
  // 초기 환영 메시지
  const welcomeMessage = '안녕하세요! 오늘 저녁 메뉴를 추천해드릴게요. 무엇을 드시고 싶으신가요?';
  addMessage(welcomeMessage, false);
  
  // 초기 환영 메시지를 히스토리에 추가 (선택사항 - 일반적으로는 봇의 첫 메시지는 히스토리에 포함하지 않음)
  // chatHistory.push({
  //   role: 'assistant',
  //   content: welcomeMessage
  // });
  
  // 이벤트 리스너 설정
  document.getElementById('send-btn').addEventListener('click', handleSend);
  document.getElementById('user-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      handleSend();
    }
  });
  
  // 입력 필드 포커스
  document.getElementById('user-input').focus();
}

// DOM이 로드되면 초기화
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
