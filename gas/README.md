# 명경(明鏡) Google Apps Script 백업

> 백업 일시: 2026-12-18  
> 보안 주의: GitHub 공개 저장소 보호를 위해 모든 API 키·액세스 토큰은 플레이스홀더(`YOUR_GEMINI_API_KEY_HERE`, `REDACTED_THREADS_TOKEN`)로 마스킹되어 있습니다.

## 파일 목록
- `saju_api.gs`: 사주 원국/대운 만세력 산출(`getSajuData`) 및 네이버 브랜드커넥트 개운템 조회(`getAffiliateProduct`) 웹앱 백엔드 (`life me` 프로젝트)
- `threads_bot.gs`: 스레드 24시간 무인 자동화 생성·발행·토큰 자동 갱신 봇 (`스레드자동등록` 프로젝트)

## 복원 시 주의사항
- API 키 및 Threads 토큰은 코드에 직접 하드코딩하지 말고 GAS `PropertiesService.getScriptProperties()`에 등록해 사용하세요.
