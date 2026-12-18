// ==========================================
// 명경(明鏡) 스레드(Threads) 무인 자동 발행 봇 (리팩토링 v2)
// - 외부 Gemini API 생성 트리거 비활성화 (API 비용 0원)
// - Antigravity(myeongkyung-growth)가 시트1에 적재한 대기열을 공식 Threads API로 24시간 정시 발행
// - 시트1 명시 참조 / 1행 헤더 보호 / 최근 100행 슬라이싱 최적화 적용
// ==========================================

const TARGET_SHEET_NAME = "시트1";
const SCAN_WINDOW_ROWS = 100;
const MAX_POSTS_PER_RUN = 2;

function getQueueSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(TARGET_SHEET_NAME);
  if (!sheet) throw new Error(`시트를 찾을 수 없습니다: ${TARGET_SHEET_NAME}`);
  return sheet;
}

// ==========================================
// 💡 [필수 1회 실행] 토큰을 금고(PropertiesService)에 영구 저장
// (최초 등록 후 코드 내 토큰 문자열은 반드시 삭제하세요)
// ==========================================
function saveInitialToken() {
  const newToken = "REDACTED_THREADS_TOKEN";
  if (!newToken || newToken === "REDACTED_THREADS_TOKEN") {
    Logger.log("⚠️ 실제 토큰을 입력한 뒤 1회 실행하고 바로 지워주세요.");
    return;
  }
  PropertiesService.getScriptProperties().setProperty("THREADS_ACCESS_TOKEN", newToken);
  Logger.log("✅ 스레드 토큰이 ScriptProperties에 안전하게 저장되었습니다.");
}

function getThreadsToken() {
  return PropertiesService.getScriptProperties().getProperty("THREADS_ACCESS_TOKEN");
}

// ==========================================
// 🔄 [자동 연장 봇] 60일 수명 무한 갱신 (매월 1일 새벽 2시)
// ==========================================
function refreshThreadsToken() {
  const currentToken = getThreadsToken();
  if (!currentToken) {
    Logger.log("❌ 금고에 저장된 토큰이 없습니다.");
    return;
  }

  const url = `https://graph.threads.net/v1.0/refresh_access_token?grant_type=th_refresh_token&access_token=${currentToken}`;
  try {
    const response = UrlFetchApp.fetch(url, { method: "get", muteHttpExceptions: true });
    const json = JSON.parse(response.getContentText());

    if (json.access_token) {
      PropertiesService.getScriptProperties().setProperty("THREADS_ACCESS_TOKEN", json.access_token);
      Logger.log("🎉 스레드 토큰 자동 갱신 완료! (60일 연장)");
    } else {
      Logger.log("❌ 토큰 연장 실패: " + response.getContentText());
    }
  } catch (e) {
    Logger.log("❌ 통신 에러: " + e);
  }
}

// ==========================================
// 1. [자동화 세팅] 트리거 초기화 및 재등록 (외부 Gemini 생성 봇 OFF)
// ==========================================
function setupAutoTriggers() {
  const triggers = ScriptApp.getProjectTriggers();
  for (let i = 0; i < triggers.length; i++) {
    ScriptApp.deleteTrigger(triggers[i]);
  }

  // 10분마다 공식 Threads API 발행 봇 가동
  ScriptApp.newTrigger("checkAndPostThreads")
    .timeBased()
    .everyMinutes(10)
    .create();

  // 매월 1일 새벽 2시 토큰 자동 갱신
  ScriptApp.newTrigger("refreshThreadsToken")
    .timeBased()
    .onMonthDay(1)
    .atHour(2)
    .create();

  Logger.log("🎉 자동화 세팅 완료! (10분 발행 / 매월 1일 토큰 자동 갱신 / 외부 Gemini 생성 봇 OFF)");
}

// ==========================================
// 날짜 파싱 헬퍼 (Date 객체 / ISO 문자열 / 한국어 날짜 문자열 모두 지원)
// ==========================================
function parseScheduledDate(val) {
  if (val instanceof Date && !isNaN(val.getTime())) return val;
  if (!val) return null;
  const str = String(val).trim();
  // ISO 또는 YYYY-MM-DD HH:mm:ss 형식
  const isoMatch = str.match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (isoMatch) {
    return new Date(
      parseInt(isoMatch[1], 10),
      parseInt(isoMatch[2], 10) - 1,
      parseInt(isoMatch[3], 10),
      parseInt(isoMatch[4], 10),
      parseInt(isoMatch[5], 10),
      parseInt(isoMatch[6] || "0", 10)
    );
  }
  const d = new Date(str);
  return isNaN(d.getTime()) ? null : d;
}

// ==========================================
// 2. [발행 봇] 시트1 최근 100행만 슬라이싱 스캔 후 스레드 업로드
// ==========================================
function checkAndPostThreads() {
  const sheet = getQueueSheet();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;

  const startRow = Math.max(2, lastRow - SCAN_WINDOW_ROWS + 1);
  const numRows = lastRow - startRow + 1;
  const data = sheet.getRange(startRow, 1, numRows, 3).getValues();
  const now = new Date();
  let publishedCount = 0;

  for (let i = 0; i < data.length; i++) {
    if (publishedCount >= MAX_POSTS_PER_RUN) break;

    const status = String(data[i][0] || "").trim();
    const scheduledTime = parseScheduledDate(data[i][1]);
    const contentThreads = String(data[i][2] || "").trim();

    if (status === "대기" && scheduledTime && scheduledTime <= now) {
      const rowNum = startRow + i;
      try {
        const isSuccess = contentThreads ? postToThreads(contentThreads) : false;
        sheet.getRange(rowNum, 1).setValue(isSuccess ? "완료" : "에러");
        if (isSuccess) publishedCount++;
      } catch (error) {
        Logger.log(`❌ ${rowNum}행 발행 에러: ${error}`);
        sheet.getRange(rowNum, 1).setValue("에러");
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
    if (!accessToken) {
      Logger.log("❌ THREADS_ACCESS_TOKEN이 없습니다.");
      return false;
    }

    const meUrl = `https://graph.threads.net/v1.0/me?access_token=${accessToken}`;
    const meRes = UrlFetchApp.fetch(meUrl, { method: "get", muteHttpExceptions: true });
    const meJson = JSON.parse(meRes.getContentText());
    if (!meJson.id) {
      Logger.log("❌ /me 조회 실패: " + meRes.getContentText());
      return false;
    }

    const threadsUserId = meJson.id;
    const createUrl = `https://graph.threads.net/v1.0/${threadsUserId}/threads`;
    const publishUrl = `https://graph.threads.net/v1.0/${threadsUserId}/threads_publish`;

    const parts = text.split("|||");
    let currentLastPublishedId = null;

    for (let j = 0; j < parts.length; j++) {
      let partText = parts[j].trim();
      if (!partText) continue;

      // 문장 끝 순서 숫자(1/3 등) 및 금지 구슬 이모지 제거
      partText = partText.replace(/[\s👇✨🔮]*\d+\/\d+[\s👇✨🔮]*$/g, "").replace(/🔮/g, "").trim();

      const payload = {
        media_type: "TEXT",
        text: partText,
        access_token: accessToken
      };
      if (currentLastPublishedId) {
        payload.reply_to_id = currentLastPublishedId;
      }

      const createRes = UrlFetchApp.fetch(createUrl, {
        method: "post",
        payload: payload,
        muteHttpExceptions: true
      });
      const createJson = JSON.parse(createRes.getContentText());
      if (!createJson.id) {
        Logger.log("❌ 컨테이너 생성 실패: " + createRes.getContentText());
        return false;
      }

      Utilities.sleep(2000);

      const publishRes = UrlFetchApp.fetch(publishUrl, {
        method: "post",
        payload: { creation_id: createJson.id, access_token: accessToken },
        muteHttpExceptions: true
      });
      const publishJson = JSON.parse(publishRes.getContentText());
      if (!publishJson.id) {
        Logger.log("❌ 게시 실패: " + publishRes.getContentText());
        return false;
      }

      currentLastPublishedId = publishJson.id;
      Utilities.sleep(2500);
    }

    return currentLastPublishedId !== null;
  } catch (e) {
    Logger.log("❌ postToThreads 예외: " + e);
    return false;
  }
}

// ==========================================
// 4. [수동 제어] 가장 앞선 대기 원고 1건 즉시 강제 발행 & 상태 확인
// ==========================================
function btn_forcePostNext() {
  const sheet = getQueueSheet();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;

  const startRow = Math.max(2, lastRow - SCAN_WINDOW_ROWS + 1);
  const numRows = lastRow - startRow + 1;
  const data = sheet.getRange(startRow, 1, numRows, 3).getValues();

  for (let i = 0; i < data.length; i++) {
    if (String(data[i][0] || "").trim() === "대기" && String(data[i][2] || "").trim()) {
      const rowNum = startRow + i;
      const isSuccess = postToThreads(String(data[i][2]).trim());
      sheet.getRange(rowNum, 1).setValue(isSuccess ? "완료" : "에러");
      Logger.log(isSuccess ? `✅ ${rowNum}행 즉시 발행 완료` : `❌ ${rowNum}행 발행 실패`);
      return;
    }
  }
  Logger.log("ℹ️ 대기 중인 원고가 없습니다.");
}

function getQueueStatus() {
  const sheet = getQueueSheet();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    Logger.log("대기열 비어 있음");
    return;
  }
  const startRow = Math.max(2, lastRow - SCAN_WINDOW_ROWS + 1);
  const data = sheet.getRange(startRow, 1, lastRow - startRow + 1, 2).getValues();
  let waiting = 0;
  let lastWaitTime = null;
  for (let i = 0; i < data.length; i++) {
    if (String(data[i][0] || "").trim() === "대기") {
      waiting++;
      lastWaitTime = data[i][1];
    }
  }
  Logger.log(`📊 현재 대기 원고: ${waiting}건 | 마지막 예약 시각: ${lastWaitTime}`);
}
