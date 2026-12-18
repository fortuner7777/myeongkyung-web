const SHEET_URL = 'https://docs.google.com/spreadsheets/d/19mMewcxMiSRO0vJFSWGqP18h7hHIVIJQcrdFGzIWXAE/edit?gid=0#gid=0';
const PRODUCT_SHEET_ID = '1FgCk9EHAUaBkwfLeQch07VpqexXJh_A6kcfUmUkHAHo';

function doGet() {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('명경 (明鏡) - 내 운명을 비추는 거울')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    let result = "";
    if (data.action === "getSajuData") {
      const sajuData = getSajuFromJS(dateCleaner(data.date), data.time, data.calendar === 'lunar', data.unknownTime, data.gender);
      result = { html: sajuData.htmlForUser, textForAI: sajuData.textForAI };
    } else if (data.action === "getAffiliateProduct") {
      result = getAffiliateProduct(data.elementKey);
    } else if (data.action === "verifyCodeFromSheet") {
      result = verifyCodeFromSheet(data.code);
    }
    return ContentService.createTextOutput(JSON.stringify({ status: "success", result: result })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ status: "error", message: err.toString() })).setMimeType(ContentService.MimeType.JSON);
  }
}

function getSajuFromJS(dateStr, timeStr, isLunar, isUnknownTime, gender) {
  try {
    const y = parseInt(String(dateStr).substring(0, 4), 10); const m = parseInt(String(dateStr).substring(4, 6), 10); const d = parseInt(String(dateStr).substring(6, 8), 10);
    const libCode = UrlFetchApp.fetch("https://cdn.jsdelivr.net/npm/lunar-javascript/lunar.min.js").getContentText();
    var exports = {}; var module = { exports: exports }; eval(libCode);
    const Lunar = module.exports.Lunar; const Solar = module.exports.Solar;
    let hour = 0; let minute = 0;
    if (timeStr && !isUnknownTime) { const parts = String(timeStr).split(':'); hour = parseInt(parts[0], 10); minute = parseInt(parts[1], 10); }
    let solarObj;
    if (isLunar) {
      const tempLunar = Lunar.fromYmd(y, m, d); const tempSolar = tempLunar.getSolar();
      let tempDate = new Date(tempSolar.getYear(), tempSolar.getMonth() - 1, tempSolar.getDay(), hour, minute);
      if(!isUnknownTime) tempDate.setMinutes(tempDate.getMinutes() - 30);
      solarObj = Solar.fromYmdHms(tempDate.getFullYear(), tempDate.getMonth() + 1, tempDate.getDate(), tempDate.getHours(), tempDate.getMinutes(), 0);
    } else {
      let tempDate = new Date(y, m - 1, d, hour, minute);
      if(!isUnknownTime) tempDate.setMinutes(tempDate.getMinutes() - 30);
      solarObj = Solar.fromYmdHms(tempDate.getFullYear(), tempDate.getMonth() + 1, tempDate.getDate(), tempDate.getHours(), tempDate.getMinutes(), 0);
    }
    const bazi = solarObj.getLunar().getEightChar();
    const yHanja = bazi.getYear(); const mHanja = bazi.getMonth(); const dHanja = bazi.getDay(); let tHanja = bazi.getTime(); 
    const yStem = yHanja.charAt(0); const yBranch = yHanja.charAt(1); const mStem = mHanja.charAt(0); const mBranch = mHanja.charAt(1); const dStem = dHanja.charAt(0); const dBranch = dHanja.charAt(1); let tStem = tHanja.charAt(0); let tBranch = tHanja.charAt(1);

    const charData = {'甲':[0,1], '乙':[0,0], '丙':[1,1], '丁':[1,0], '戊':[2,1], '己':[2,0], '庚':[3,1], '辛':[3,0], '壬':[4,1], '癸':[4,0], '寅':[0,1], '卯':[0,0], '巳':[1,1], '午':[1,0], '辰':[2,1], '戌':[2,1], '丑':[2,0], '未':[2,0], '申':[3,1], '酉':[3,0], '亥':[4,1], '子':[4,0]};
    const tgNames = [['겁재', '비견'], ['상관', '식신'], ['정재', '편재'], ['정관', '편관'], ['정인', '편인']];
    function getTenGod(dm, target) { const d = charData[dm]; const t = charData[target]; if (!d || !t) return ''; const diff = (t[0] - d[0] + 5) % 5; const isSameYY = (d[1] === t[1]) ? 1 : 0; return tgNames[diff][isSameYY]; }
    
    const yun12Table = {
      '甲': {'亥':'장생', '子':'목욕', '丑':'관대', '寅':'건록', '卯':'제왕', '辰':'쇠', '巳':'병', '午':'사', '未':'묘', '申':'절', '酉':'태', '戌':'양'},
      '乙': {'午':'장생', '巳':'목욕', '辰':'관대', '卯':'건록', '寅':'제왕', '丑':'쇠', '子':'병', '亥':'사', '戌':'묘', '酉':'절', '申':'태', '未':'양'},
      '丙': {'寅':'장생', '卯':'목욕', '辰':'관대', '巳':'건록', '午':'제왕', '未':'쇠', '申':'병', '酉':'사', '戌':'묘', '亥':'절', '子':'태', '丑':'양'},
      '丁': {'酉':'장생', '申':'목욕', '未':'관대', '午':'건록', '巳':'제왕', '辰':'쇠', '卯':'병', '寅':'사', '丑':'묘', '子':'절', '亥':'태', '戌':'양'},
      '戊': {'寅':'장생', '卯':'목욕', '辰':'관대', '巳':'건록', '午':'제왕', '未':'쇠', '申':'병', '酉':'사', '戌':'묘', '亥':'절', '子':'태', '丑':'양'},
      '己': {'酉':'장생', '申':'목욕', '未':'관대', '午':'건록', '巳':'제왕', '辰':'쇠', '卯':'병', '寅':'사', '丑':'묘', '子':'절', '亥':'태', '戌':'양'},
      '庚': {'巳':'장생', '午':'목욕', '未':'관대', '申':'건록', '酉':'제왕', '戌':'쇠', '亥':'병', '子':'사', '丑':'묘', '寅':'절', '卯':'태', '辰':'양'},
      '辛': {'子':'장생', '亥':'목욕', '戌':'관대', '酉':'건록', '申':'제왕', '未':'쇠', '午':'병', '巳':'사', '辰':'묘', '卯':'절', '寅':'태', '丑':'양'},
      '壬': {'申':'장생', '酉':'목욕', '戌':'관대', '亥':'건록', '子':'제왕', '丑':'쇠', '寅':'병', '卯':'사', '辰':'묘', '巳':'절', '午':'태', '未':'양'},
      '癸': {'卯':'장생', '寅':'목욕', '丑':'관대', '子':'건록', '亥':'제왕', '戌':'쇠', '酉':'병', '申':'사', '未':'묘', '午':'절', '巳':'태', '辰':'양'}
    };
    function get12Yun(dm, branch) { return (yun12Table[dm] && yun12Table[dm][branch]) ? yun12Table[dm][branch] : '-'; }

    function getSinsal(dm, branch, yearBranch) {
      let list = []; const group = { '亥':'wood', '卯':'wood', '未':'wood', '寅':'fire', '午':'fire', '戌':'fire', '巳':'metal', '酉':'metal', '丑':'metal', '申':'water', '子':'water', '辰':'water' };
      const g = group[yearBranch]; let s12 = '';
      if (g === 'wood') s12 = {'亥':'지살', '子':'년살(도화)', '丑':'월살', '寅':'망신살', '卯':'장성살', '辰':'반안살', '巳':'역마살', '午':'육해살', '未':'화개살', '申':'겁살', '酉':'재살', '戌':'천살'}[branch];
      else if (g === 'fire') s12 = {'寅':'지살', '卯':'년살(도화)', '辰':'월살', '巳':'망신살', '午':'장성살', '未':'반안살', '申':'역마살', '酉':'육해살', '戌':'화개살', '亥':'겁살', '子':'재살', '丑':'천살'}[branch];
      else if (g === 'metal') s12 = {'巳':'지살', '午':'년살(도화)', '未':'월살', '申':'망신살', '酉':'장성살', '戌':'반안살', '亥':'역마살', '子':'육해살', '丑':'화개살', '寅':'겁살', '卯':'재살', '辰':'천살'}[branch];
      else if (g === 'water') s12 = {'申':'지살', '酉':'년살(도화)', '戌':'월살', '亥':'망신살', '子':'장성살', '丑':'반안살', '寅':'역마살', '卯':'육해살', '辰':'화개살', '巳':'겁살', '午':'재살', '未':'천살'}[branch];
      if (s12) list.push(s12);
      if (['甲','戊','庚'].includes(dm) && ['丑','未'].includes(branch)) list.push('천을귀인');
      if (['乙','己'].includes(dm) && ['子','申'].includes(branch)) list.push('천을귀인');
      if (['丙','丁'].includes(dm) && ['亥','酉'].includes(branch)) list.push('천을귀인');
      if (['辛'].includes(dm) && ['寅','午'].includes(branch)) list.push('천을귀인');
      if (['壬','癸'].includes(dm) && ['卯','巳'].includes(branch)) list.push('천을귀인');
      const pillar = dm + branch;
      if (['庚辰','庚戌','壬辰','壬戌','戊戌'].includes(pillar)) list.push('괴강');
      if (['甲辰','乙未','丙戌','丁丑','戊辰','壬戌','癸丑'].includes(pillar)) list.push('백호');
      return [...new Set(list)].length > 0 ? [...new Set(list)].join(', ') : '-';
    }

    const yStemTG = getTenGod(dStem, yStem); const yBranchTG = getTenGod(dStem, yBranch); const mStemTG = getTenGod(dStem, mStem); const mBranchTG = getTenGod(dStem, mBranch); const dStemTG = '아신'; const dBranchTG = getTenGod(dStem, dBranch); let tStemTG = getTenGod(dStem, tStem); let tBranchTG = getTenGod(dStem, tBranch);
    let yYun = get12Yun(dStem, yBranch); let mYun = get12Yun(dStem, mBranch); let dYun = get12Yun(dStem, dBranch); let tYun = get12Yun(dStem, tBranch);
    let ySin = getSinsal(dStem, yBranch, yBranch); let mSin = getSinsal(dStem, mBranch, yBranch); let dSin = getSinsal(dStem, dBranch, yBranch); let tSin = getSinsal(dStem, tBranch, yBranch);
    if (isUnknownTime) { tHanja = "모름"; tStem = "?"; tBranch = "?"; tStemTG = "모름"; tBranchTG = "모름"; tYun = "-"; tSin = "-"; }

    const map = {'甲':'갑','乙':'을','丙':'병','丁':'정','戊':'무','己':'기','庚':'경','辛':'신','壬':'임','癸':'계','子':'자','丑':'축','寅':'인','卯':'묘','辰':'진','巳':'사','오':'오','未':'미','申':'신','酉':'유','戌':'술','亥':'해','?':'?'};
    // 윗줄 map에서 오타 보정 ('오':'오' -> '午':'오')
    const mapCorrected = {'甲':'갑','乙':'을','丙':'병','丁':'정','戊':'무','己':'기','庚':'경','辛':'신','壬':'임','癸':'계','子':'자','丑':'축','寅':'인','卯':'묘','辰':'진','巳':'사','午':'오','未':'미','申':'신','酉':'유','戌':'술','亥':'해','?':'?'};
    const toHangul = (str) => mapCorrected[str] || str;
    let textForAI = `시주 ${isUnknownTime ? "모름" : tHanja} / 일주 ${dHanja} / 월주 ${mHanja} / 년주 ${yHanja}`;

    let daewunHtml = ""; let daewunTextForAI = "";
    try {
      const genderInt = gender === 'F' ? 0 : 1; const yun = bazi.getYun(genderInt); const daYuns = yun.getDaYun();
      let startY = yun.getStartYear(); let startM = yun.getStartMonth(); let dNum = startY + (startM >= 6 ? 1 : 0); if (dNum === 0) dNum = 1; 
      const currentAge = new Date().getFullYear() - y + 1; 
      
      daewunHtml = `<div style="margin-top: 20px; border-top: 1px solid #f0eee9; padding-top: 15px;"><div style="font-weight: bold; color: #555; font-size: 0.85rem; margin-bottom: 12px; text-align: center;">[대운 흐름] <span style="font-weight: normal; font-size: 0.75rem; color: #888;">(대운수: ${dNum})</span></div><div style="display: flex; gap: 6px; overflow-x: auto; padding-bottom: 10px; white-space: nowrap; direction: rtl;"><style>div::-webkit-scrollbar { display: none; }</style>`;
      daewunTextForAI = `\n\n[대운 정보]\n대운수: ${dNum}\n전체 대운 흐름: `;
      
      let currentDaewun = "";
      let tempDaewunItems = [];
      for (let i = 1; i <= 8; i++) {
        if (i >= daYuns.length) break;
        const dy = daYuns[i]; const gz = dy.getGanZhi(); const age = dNum + (i - 1) * 10; 
        let isCurrent = (currentAge >= age && currentAge < age + 10) || (i === 1 && currentAge < age);
        if (isCurrent) currentDaewun = `${age}세~ ${gz}`;
        daewunTextForAI += `${age}세 ${gz}, `;
        let highlightBg = isCurrent ? "background: #fdf5e6; border: 1px solid #d4c4b7;" : "background: #faf9f7; border: 1px solid #eaeaea;";
        let highlightTxt = isCurrent ? "color: #903c31; font-weight: 800;" : "color: #555;";
        tempDaewunItems.push(`<div style="flex: 0 0 55px; text-align: center; border-radius: 8px; padding: 8px 0; ${highlightBg}"><div style="font-size: 0.7rem; color: #888; margin-bottom: 3px;">${age}세</div><div style="font-family: 'Nanum Myeongjo', serif; font-size: 1.05rem; ${highlightTxt}">${gz}</div></div>`);
      }
      // 대운 흐름도 오른쪽에서 왼쪽 순서(나이가 적은 쪽에서 큰쪽 또는 순행 방향 정렬)
      daewunHtml += tempDaewunItems.join('') + `</div></div>`;
      daewunTextForAI += `\n현재 적용 중인 대운: [ ${currentDaewun} ]`; textForAI += daewunTextForAI; 
    } catch(err) { daewunHtml = ""; }

    function getElementStyle(char) {
      const elements = {'甲':'wood','乙':'wood','寅':'wood','卯':'wood','丙':'fire','丁':'fire','巳':'fire','午':'fire','戊':'earth','己':'earth','辰':'earth','戌':'earth','丑':'earth','未':'earth','庚':'metal','辛':'metal','申':'metal','酉':'metal','壬':'water','癸':'water','亥':'water','子':'water'};
      const type = elements[char] || 'unknown';
      switch(type) {
        case 'wood': return 'background-color: #388E3C; color: #ffffff;'; case 'fire': return 'background-color: #D32F2F; color: #ffffff;'; case 'earth': return 'background-color: #FBC02D; color: #212121;'; case 'metal': return 'background-color: #ffffff; color: #212121; border: 1px solid #bdbdbd;'; case 'water': return 'background-color: #212121; color: #ffffff;'; default: return 'background-color: #eeeeee; color: #aaaaaa;';
      }
    }
    function buildColumn(title, stem, branch, tgStem, tgBranch, yun, sinsal) {
      return `<div style="display: flex; flex-direction: column; align-items: center; gap: 3px; flex: 1;"><div style="font-size: 0.8rem; color: #444; font-weight: bold;">${title}</div><div style="font-size: 0.72rem; color: #777; height: 16px;">${tgStem}</div><div style="display: flex; flex-direction: column; align-items: center; justify-content: center; width: 50px; height: 50px; border-radius: 10px; font-weight: bold; ${getElementStyle(stem)}"><span style="font-size: 1.2rem; font-family: 'Nanum Myeongjo', serif;">${stem}</span><span style="font-size: 0.7rem; opacity: 0.85;">${toHangul(stem)}</span></div><div style="display: flex; flex-direction: column; align-items: center; justify-content: center; width: 50px; height: 50px; border-radius: 10px; font-weight: bold; ${getElementStyle(branch)} margin-top: 1px;"><span style="font-size: 1.2rem; font-family: 'Nanum Myeongjo', serif;">${branch}</span><span style="font-size: 0.7rem; opacity: 0.85;">${toHangul(branch)}</span></div><div style="font-size: 0.72rem; color: #777; margin-top: 2px;">${tgBranch}</div><div style="font-size: 0.72rem; color: #8d6e63; font-weight: 700; margin-top: 1px;">${yun}</div><div style="font-size: 0.68rem; color: #2e7d32; font-weight: 500; text-align:center; min-height: 28px; line-height: 1.2;">${sinsal}</div></div>`;
    }
    
    // 원국 배치를 오른쪽에서 왼쪽 순서로 변경: 시주 -> 일주 -> 월주 -> 년주 순으로 빌드
    const htmlForUser = `<div style="background: #ffffff; padding: 18px 8px 12px 8px; border-radius: 14px; border: 1px solid #eaeaea; box-shadow: 0 4px 15px rgba(0,0,0,0.02); margin-bottom: 20px;"><div style="font-weight: bold; color: #222; margin-bottom: 12px; text-align: center; font-family: 'Nanum Myeongjo', serif; font-size: 1.05rem;">[사주 원국]</div><div style="display: flex; justify-content: space-between;">${buildColumn('시주', tStem, tBranch, tStemTG, tBranchTG, tYun, tSin)}${buildColumn('일주', dStem, dBranch, dStemTG, dBranchTG, dYun, dSin)}${buildColumn('월주', mStem, mBranch, mStemTG, mBranchTG, mYun, mSin)}${buildColumn('년주', yStem, yBranch, yStemTG, yBranchTG, yYun, ySin)}</div>${daewunHtml}</div>`;
    return { textForAI: textForAI, htmlForUser: htmlForUser };
  } catch(e) { return { textForAI: "오류", htmlForUser: "<div style='color:red; text-align:center;'>원국 도출 오류</div>" }; }
}
function dateCleaner(d) { return String(d).replace(/[^0-9]/g, ''); }
function getAffiliateProduct(elementKey) {
  try {
    const ss = SpreadsheetApp.openById(PRODUCT_SHEET_ID);
    const sheet = ss.getSheets()[0]; const data = sheet.getDataRange().getValues();
    let matchedProducts = [];
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]).trim().toUpperCase() === elementKey.toUpperCase()) {
        matchedProducts.push({ element: data[i][0], productName: data[i][1], affiliateUrl: data[i][2], imageUrl: data[i][3], commissionRate: data[i][4] });
      }
    }
    if (matchedProducts.length > 0) return matchedProducts[Math.floor(Math.random() * matchedProducts.length)];
    return null;
  } catch(e) { return null; }
}
function verifyCodeFromSheet(inputCode) {
  try {
    const ss = SpreadsheetApp.openByUrl(SHEET_URL);
    const sheet = ss.getSheetByName("Subscriptions") || ss.getSheets()[0];
    const data = sheet.getDataRange().getValues();
    const today = new Date();
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]).trim() === String(inputCode).trim() && String(data[i][3]).trim() === 'ACTIVE' && new Date(data[i][2]) >= today) return true;
    }
    return false;
  } catch (e) { return false; }
}