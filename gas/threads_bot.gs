// ==========================================
// [설정] API 키 
// ==========================================
const GEMINI_API_KEY = "YOUR_GEMINI_API_KEY_HERE";

// ==========================================
// 💡 [필수 1회 실행] 토큰을 금고에 영구 저장하는 함수
// ==========================================
function saveInitialToken() {
  const newToken = "REDACTED_THREADS_TOKEN";
  PropertiesService.getScriptProperties().setProperty('THREADS_ACCESS_TOKEN', newToken);
  Logger.log("✅ 새 스레드 토큰이 비밀 금고에 안전하게 저장되었습니다!");
}

// 금고에서 토큰을 꺼내오는 내부 함수
function getThreadsToken() {
  return PropertiesService.getScriptProperties().getProperty('THREADS_ACCESS_TOKEN');
}

// ==========================================
// 🔄 [자동 연장 봇] 60일 수명 무한 갱신 (매월 1일 가동)
// ==========================================
function refreshThreadsToken() {
  const currentToken = getThreadsToken();
  if (!currentToken) {
    Logger.log("❌ 금고에 저장된 토큰이 없습니다.");
    return;
  }

  const url = `https://graph.threads.net/v1.0/refresh_access_token?grant_type=th_refresh_token&access_token=${currentToken}`;
  try {
    const response = UrlFetchApp.fetch(url, { "method": "get", "muteHttpExceptions": true });
    const json = JSON.parse(response.getContentText());
    
    if (json.access_token) {
      // 갱신된 새 토큰을 다시 금고에 덮어씁니다.
      PropertiesService.getScriptProperties().setProperty('THREADS_ACCESS_TOKEN', json.access_token);
      Logger.log(`🎉 스레드 토큰 자동 갱신 완료! (새로운 60일 수명이 부여되었습니다.)`);
    } else {
      Logger.log("❌ 토큰 연장 실패: " + response.getContentText());
    }
  } catch (e) {
    Logger.log("❌ 통신 에러: " + e);
  }
}

// ==========================================
// 1. [자동화 세팅] (트리거 초기화 및 재등록)
// ==========================================
function setupAutoTriggers() {
  const triggers = ScriptApp.getProjectTriggers();
  for (let i = 0; i < triggers.length; i++) {
    ScriptApp.deleteTrigger(triggers[i]);
  }
  
  // 15분마다 생성 봇 가동
  ScriptApp.newTrigger('generateAndSchedulePost')
           .timeBased()
           .everyMinutes(15)
           .create();
           
  // 10분마다 발행 봇 가동
  ScriptApp.newTrigger('checkAndPostThreads')
           .timeBased()
           .everyMinutes(10)
           .create();
           
  // 매월 1일 새벽 2시에 토큰 수명 무한 연장 봇 가동
  ScriptApp.newTrigger('refreshThreadsToken')
           .timeBased()
           .onMonthDay(1)
           .atHour(2)
           .create();
           
  Logger.log("🎉 무인 자동화 세팅 완료! (15분 생성 / 10분 발행 / 매월 1일 토큰 무한 자동 갱신)");
}

// ==========================================
// 💡 [긴급/즉시 실행] 로또 추천 번호 즉시 생성 및 발행
// ==========================================
function publishLottoImmediately() {
  const promptLotto = `
  [작성 규칙]
  1. 컨셉: 사주/타로 마스터의 금요일 로또 당첨 긍정 확언글.
  2. 필수 포함 내용: 1부터 45 사이의 겹치지 않는 무작위 숫자 6개를 생성하여 보여줄 것.
  3. 금지 사항: 구슬 이모지 금지, 문장 끝에 '1/2', '1/3' 같은 순서 표시 숫자 절대 사용 금지.
  4. 형태: 아래 예시 포맷을 반드시 따를 것.
  "이 글을 본 순간, 21억 당첨의 기운이 당신의 사주 명반 속으로 빨려 들어옵니다.

  이번 주, 당신의 타고난 재물운이 폭발하는 행운의 로또 번호는?
  👇
  [ 무작위 번호 6개 삽입 (예: 7, 12, 24, 31, 38, 44) ]

  "이 번호가 내 것이 된다"라고 댓글에 적고 기운을 받아가세요. 
  어차피 될 사람은 이 글을 읽는 순간부터 기운이 바뀝니다. ✨"
  5. 마지막 문장: "내 사주에 낀 악운을 털어내고 싶다면? 프로필 링크에서 바로 확인해"
  `;

  Logger.log("1. 제미나이 로또 글 생성 시작...");
  const content = callGemini(GEMINI_API_KEY, promptLotto);
  
  if (!content) return;

  Logger.log("2. 스레드 즉시 발행 시도...");
  const isSuccess = postToThreads(content);

  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const dataA = sheet.getRange("A:A").getValues();
  let targetRow = 1;
  for (let i = 0; i < dataA.length; i++) {
    if (dataA[i][0] === "") {
      targetRow = i + 1;
      break;
    }
  }

  const now = new Date();
  sheet.getRange(targetRow, 1).setValue(isSuccess ? '완료' : '에러');
  sheet.getRange(targetRow, 2).setValue(now);
  sheet.getRange(targetRow, 3).setValue(content);
}

// ==========================================
// 2. [발행 봇] 시트 확인 후 스레드 업로드
// ==========================================
function checkAndPostThreads() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return; 
  
  const dataRange = sheet.getRange(2, 1, lastRow - 1, 3); 
  const data = dataRange.getValues();
  const now = new Date(); 
  
  for (let i = 0; i < data.length; i++) {
    const status = data[i][0];
    const scheduledTime = new Date(data[i][1]);
    const contentThreads = data[i][2]; 
    
    if (status === '대기' && scheduledTime <= now) {
      try {
        let isSuccess = false;
        if (contentThreads) {
          isSuccess = postToThreads(contentThreads);
        }
        
        if (isSuccess) {
          sheet.getRange(i + 2, 1).setValue('완료');
        } else {
          sheet.getRange(i + 2, 1).setValue('에러');
        }
      } catch (error) {
        sheet.getRange(i + 2, 1).setValue('에러');
      }
    }
  }
}

// ==========================================
// 3. [Threads API] 순수 텍스트 다중 타래 자동 발행
// ==========================================
function postToThreads(text) {
  try {
    const accessToken = getThreadsToken();
    if (!accessToken) return false;

    const meUrl = `https://graph.threads.net/v1.0/me?access_token=${accessToken}`;
    const meRes = UrlFetchApp.fetch(meUrl, { "method": "get", "muteHttpExceptions": true });
    const meJson = JSON.parse(meRes.getContentText());
    if (!meJson.id) return false;
    
    const threadsUserId = meJson.id;
    const createUrl = `https://graph.threads.net/v1.0/${threadsUserId}/threads`;
    const publishUrl = `https://graph.threads.net/v1.0/${threadsUserId}/threads_publish`;
    
    const parts = text.split("|||");
    let currentLastPublishedId = null;

    for (let j = 0; j < parts.length; j++) {
      let partText = parts[j].trim();
      if (!partText) continue;

      partText = partText.replace(/[\s👇✨🔮]*\d+\/\d+[\s👇✨🔮]*$/g, '').trim();

      const payload = {
        "media_type": "TEXT",
        "text": partText,
        "access_token": accessToken
      };

      if (currentLastPublishedId) {
        payload["reply_to_id"] = currentLastPublishedId;
      }

      const createRes = UrlFetchApp.fetch(createUrl, {
        "method": "post",
        "payload": payload,
        "muteHttpExceptions": true
      });
      const createJson = JSON.parse(createRes.getContentText());
      if (!createJson.id) return false;
      
      Utilities.sleep(2000); 
      
      const publishRes = UrlFetchApp.fetch(publishUrl, {
        "method": "post",
        "payload": { "creation_id": createJson.id, "access_token": accessToken },
        "muteHttpExceptions": true
      });
      const publishJson = JSON.parse(publishRes.getContentText());
      if (!publishJson.id) return false;
      
      currentLastPublishedId = publishJson.id; 
      Utilities.sleep(2500); 
    }

    return true;
  } catch (e) {
    return false;
  }
}

// ==========================================
// 4. [생성 봇 & Gemini] 스케줄 감지 맞춤형 프롬프트 (피크타임 최적화 반영)
// ==========================================
function generateAndSchedulePost() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const dataA = sheet.getRange("A:A").getValues();
  let targetRow = 1;
  for (let i = 0; i < dataA.length; i++) {
    if (dataA[i][0] === "") {
      targetRow = i + 1;
      break;
    }
  }
  
  let nextScheduledTime = new Date(); 
  if (targetRow > 2) {
    const lastTimeValue = sheet.getRange(targetRow - 1, 2).getValue(); 
    if (lastTimeValue instanceof Date) {
      const bufferHours = (lastTimeValue.getTime() - new Date().getTime()) / (1000 * 60 * 60);
      if (bufferHours >= 12) {
        return; // 버퍼 12시간 꽉 찼으면 더 생성 안 함
      }

      nextScheduledTime = new Date(lastTimeValue.getTime());
      nextScheduledTime.setMinutes(0, 0, 0);
      nextScheduledTime.setHours(nextScheduledTime.getHours() + 1);
    }
  } else {
    nextScheduledTime.setMinutes(0, 0, 0);
    nextScheduledTime.setHours(nextScheduledTime.getHours() + 1);
  }

  // 다음 포스팅 예정 시간의 '시간'과 '요일'을 KST 기준으로 구함
  const kstHour = parseInt(Utilities.formatDate(nextScheduledTime, "Asia/Seoul", "H"), 10);
  const kstDayStr = Utilities.formatDate(nextScheduledTime, "Asia/Seoul", "EEE"); 
  
  // 🔥 피크타임 조건 설정
  const isMorningPeak = (kstHour >= 6 && kstHour <= 8); // 아침 6~8시 (띠별 운세)
  const isEveningPeak = (kstHour >= 18 && kstHour <= 20); // 저녁 6~8시 (팩폭)
  const isFriday9AM = (kstDayStr === "Fri" && kstHour === 9); // 금요일 9시 (로또)
  
  let promptThreads = "";

  if (isFriday9AM) {
    promptThreads = `
    [작성 규칙]
    1. 컨셉: 사주/타로 마스터의 금요일 로또 당첨 긍정 확언글.
    2. 필수 포함 내용: 1부터 45 사이의 겹치지 않는 무작위 숫자 6개를 생성하여 보여줄 것.
    3. 금지 사항: 구슬 이모지 금지, 문장 끝에 '1/2', '1/3' 같은 순서 표시 숫자 절대 사용 금지.
    4. 형태: 아래 예시 포맷을 반드시 따를 것.
    "이 글을 본 순간, 21억 당첨의 기운이 당신의 사주 명반 속으로 빨려 들어옵니다.

    이번 주, 당신의 타고난 재물운이 폭발하는 행운의 로또 번호는?
    👇
    [ 무작위 번호 6개 삽입 (예: 7, 12, 24, 31, 38, 44) ]

    "이 번호가 내 것이 된다"라고 댓글에 적고 기운을 받아가세요. 
    어차피 될 사람은 이 글을 읽는 순간부터 기운이 바뀝니다. ✨"
    5. 마지막 문장: "내 사주에 낀 악운을 털어내고 싶다면? 프로필 링크에서 바로 확인해"
    `;
  } else if (isMorningPeak) {
    promptThreads = `
    [작성 규칙]
    1. 컨셉: 사주/타로 마스터가 전해주는 기분 좋은 '오늘의 띠별 운세'. 각 띠별로 한 줄 요약.
    2. 필수 구조: 본문용(쥐~뱀띠)과 타래용(말~돼지띠)을 반드시 "|||" 기호로 구분. 
    3. 금지 사항: 구슬 이모지 금지, 문장 끝에 '1/2', '2/2' 같은 순서 표시 숫자 절대 사용 금지.
    4. 형태: 아래 템플릿을 정확히 따를 것.
    
    오늘의 띠별 운세 (1부)
    
    🐭 쥐띠: [오늘의 운세 1문장]
    ... (소~뱀띠)
    
    말띠 ~ 돼지띠 운세와 오늘의 행운템은 아래 타래(댓글)에서 바로 확인하세요! 👇
    |||
    오늘의 띠별 운세 (2부)
    
    🐴 말띠: [오늘의 운세 1문장]
    ... (양~돼지띠)
    
    내 띠의 행운을 잡고 싶다면 댓글로 '대박기원'이라고 남기고 기운 받아가! ✨
    `;
  } else {
    // 저녁 피크타임(18~20시)이면 무조건 타겟팅 팩폭(100%), 그 외 시간이면 랜덤(50%)
    const isTargetedTheme = isEveningPeak ? true : Math.random() < 0.5;

    if (isTargetedTheme) {
      const targetGroups = [
        "72, 84, 96년생 쥐띠", "73, 85, 97년생 소띠", "74, 86, 98년생 호랑이띠",
        "75, 87, 99년생 토끼띠", "76, 88, 00년생 용띠", "65, 77, 89년생 뱀띠",
        "66, 78, 90년생 말띠", "67, 79, 91년생 양띠", "68, 80, 92년생 원숭이띠",
        "69, 81, 93년생 닭띠", "70, 82, 94년생 개띠", "71, 83, 95년생 돼지띠"
      ];
      const targetKeyword = targetGroups[Math.floor(Math.random() * targetGroups.length)];

      promptThreads = `
      [작성 규칙]
      1. 컨셉: 특정 나이/띠를 콕 집어 속마음을 알아주는 '공감'과 정곡을 찌르는 '팩폭' 사주 마스터.
      2. 타겟: 이번 글의 타겟은 무조건 "${targetKeyword}" 입니다.
      3. 구조: 반드시 3개의 파트로 나누고, 각 파트 사이에 "|||" 기호를 2번 사용하여 텍스트를 3등분 할 것.
      4. 금지 사항: 구슬 이모지 금지, 문장 끝에 '1/3', '2/3' 등 숫자 금지. 진부한 클리셰 금지.
      5. 파트별 상세 가이드:
         - [파트1]: "${targetKeyword}, 오늘(날짜 생략)은 ~해라."로 시작. 억눌린 감정이나 특징 묘사.
         - [파트2]: 기질적 이유 설명. 구체적이고 강력한 행동 촉구.
         - [파트3]: 매운맛 조언. 마지막 줄에는 "내 사주에 낀 액운 털고 꽉 막힌 돈줄 뚫고 싶다면? 프로필 링크에서 팩폭 더 맞아봐"로 끝맺음.
      `;
    } else {
      const generalThemes = [
        "오행(목화토금수) 결핍 또는 과다로 인해 겪게 되는 현실적인 치명적 단점과 해결책",
        "절대 동업하거나 연애하면 안 되는 극악의 상극 띠 조합 또는 영혼의 단짝 띠 특징",
        "인생의 바닥을 치고 곧 대운(大運)이 들어오기 직전에 나타나는 3가지 주변 징조",
        "사주에 숨겨진 도화살/홍염살 특징과 이성을 무의식적으로 끌어당기는 매력 어필 실전 비법",
        "밑빠진 독처럼 새는 돈을 막고, 당장 재물운(재물고)을 끌어올리는 지갑 색상 등 실전 풍수/행동 비법"
      ];
      const randomGeneralTheme = generalThemes[Math.floor(Math.random() * generalThemes.length)];

      promptThreads = `
      [작성 규칙]
      1. 컨셉: 대중의 호기심을 극도로 자극하고 구체적인 해결책을 주는 사주/타로 마스터.
      2. 타겟: 특정 연령이나 띠를 부르지 않고 누구나 공감할 수 있는 2030 대중 전체.
      3. 이번 글의 핵심 주제: "${randomGeneralTheme}" (이 주제에 완벽히 집중할 것)
      4. 구조: 반드시 3개의 파트로 나누고, 각 파트 사이에 "|||" 기호를 2번 사용하여 텍스트를 3등분 할 것.
      5. 금지 사항: 구슬 이모지 금지, 문장 끝에 '1/3', '2/3' 등 숫자 절대 금지. 뻔한 위로 금지.
      6. 파트별 가이드:
         - [파트1]: 멈칫하게 만드는 훅(Hook)으로 시작. 주제와 관련된 충격적인 팩트나 사람들이 몰랐던 사주의 비밀을 폭로할 것.
         - [파트2]: 명리학/사주적 관점에서 이유를 설명하고, 당장 실생활에 적용할 수 있는 구체적인 '행동 비법/솔루션'을 줄 것.
         - [파트3]: 저장(북마크)을 유도하는 강렬한 결론. 마지막 줄에는 반드시 "내 사주에 낀 액운 털고 꽉 막힌 돈줄 뚫고 싶다면? 프로필 링크에서 팩폭 더 맞아봐"로 끝맺음.
      `;
    }
  }

  const threadsContent = callGemini(GEMINI_API_KEY, promptThreads);
  
  if (threadsContent) {
    sheet.getRange(targetRow, 1).setValue('대기');
    sheet.getRange(targetRow, 2).setValue(nextScheduledTime);
    sheet.getRange(targetRow, 3).setValue(threadsContent); 
  }
}

function callGemini(apiKey, prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;
  const fullPrompt = "당신은 SNS에서 활동하는 팩트폭행 사주/타로 마스터입니다.\n\n" + prompt;
  const payload = {
    "contents": [{ "parts": [{ "text": fullPrompt }] }],
    "generationConfig": { "temperature": 0.95 }
  };
  const options = {
    "method": "post",
    "headers": { "Content-Type": "application/json" },
    "payload": JSON.stringify(payload),
    "muteHttpExceptions": true
  };
  try {
    const response = UrlFetchApp.fetch(url, options);
    const json = JSON.parse(response.getContentText());
    if (json.candidates && json.candidates.length > 0) {
      return json.candidates[0].content.parts[0].text.trim();
    }
    return null;
  } catch (e) {
    return null;
  }
}