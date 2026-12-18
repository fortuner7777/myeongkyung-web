# 명경(明鏡) 프로젝트 현황 및 UI/UX 개선 로드맵

> 마지막 업데이트: 2026-12-18  
> 최신 작업: 수익화/CRO 고도화 및 신규 명리학 칼럼 5편 추가 (총 20편 체제)

---

## 1. 완료된 작업 (반영 및 배포 완료)

### ① 버그·보안·문구 수정
- `index.html`:
  - `resetSajuTable()`에서 `currentTextForAI` 초기화 누락 및 `sendChatMessage()` 사주 캐시 불일치 버그 수정
  - 상단 `<nav>`의 `#sajuFormSection` 앵커 대상 ID 연결
  - 실제 결제 기능과 불일치하던 4,900원 유료 후기 및 `"유료 결제 VIP"` 프롬프트 문구 정리
  - `shareKakao` 인라인 `onclick`을 이벤트 리스너로 교체(XSS/따옴표 깨짐 방어) 및 `safeUrl()` 추가
  - 개운템 오행 Fallback 시 카드 제목·설명과 추천 상품 오행 일치화
  - `og:image`/`twitter:image`를 배포 도메인(`/999999.JPG`)으로 통일
- `link.html`:
  - TSV 동적 렌더링 `escapeHtml`/`safeUrl` 적용, 외부 링크 `target="_blank" rel="noopener noreferrer"` 추가
  - `<meta name="robots" content="noindex, follow" />` 및 `canonical` 추가, 칼럼 링크를 `/column/`으로 통일
- `api/stream.js`:
  - `Origin`/`Referer` 도메인 검증(403), 요청 본문 유효성 검사(400), 입력 길이 상한(413) 추가
- `privacy.html`, `terms.html`: 최종 수정일(`2026년 12월 17일`) 및 `/column/` 링크 통일

### ② 애드센스 승인 보완 (SEO·아카이브·칼럼 보강)
- `/column/index.html` 아카이브 페이지 신규 생성 (`/column/` 404 해소, 주제별 필터 + `CollectionPage`/`ItemList` JSON-LD)
- 칼럼 15편 전체에 `canonical`, Open Graph/Twitter 메타, `Article` + `BreadcrumbList` JSON-LD, 업데이트 일자, 공통 헤더/푸터, 관련 칼럼 내부링크(`.related-box`) 일괄 적용
- 주요 칼럼 7편(`yongsin`, `wonjin`, `heaven-earth`, `wealth-luck`, `yin-yang`, `dohwa-hongyeom`, `daeun-change`)에 실전 사주 명식·오행 조합 사례(`.case-box`) 보강 (전 칼럼 2,000~2,700자 수준)
- `sipsin-guide.html` 용어 오류(`군겁쟁재`/`재다신약`) 수정, `2026-fortune.html` 2026 연말·2027 정미년 전환기 관점으로 갱신
- `sitemap.xml` 19개 URL 등록 및 `<lastmod>` `2026-12-17` 최신화

---

## 2. UI/UX 디자인 개선 완료 내역 (P0 ~ P2 코드 반영 완료)

### 🔴 P0 — 최우선 수정 (완료)
1. **메인 `양력/음력` 셀렉트 박스 글자 겹침 수정 (`index.html`)** — 완료
   - `select#calendarType`을 `양력 / 음력` 세그먼트 토글 버튼으로 교체(hidden input 연동), `성별` 셀렉트 중복 화살표(`appearance: none`) 제거
2. **신녀 프로필 & `link.html` 대표 이미지 교체 (`index.html`, `link.html`, `assets/myeongkyung-emblem.svg`)** — 완료
   - 외부 Flaticon 아이콘(`3050519.png`)을 명경 전용 브랜드 심볼 SVG(`/assets/myeongkyung-emblem.svg`)로 전량 교체, 카카오 공유 썸네일은 `/999999.JPG`로 통일
3. **신녀 해답소 채팅창 400px 빈 공백 해소 (`index.html`)** — 완료
   - `#chatHistory` 높이를 `height: auto; min-height: 150px; max-height: 420px;`로 개선
   - 입력창 위에 **빠른 추천 질문 칩 4개** 추가 (클릭 시 질문 자동 입력·전송)
4. **`link.html` 상품 버튼명 및 배지 정리 (운영 과제 — 구글 시트 `멀티링크` 탭)**
   - 코드 측 브랜드 심볼·디자인 토큰·모노라인 아이콘·배지 정돈 완료
   - *남은 작업:* 구글 시트 `멀티링크` 탭 B열의 `"개운템 1~8"` 문구를 오행·용도별 구체적 카피로 직접 수정

### 🟠 P1 — 가독성 · 모바일 UX · 일관성 (완료)
5. **메인 첫 화면(Hero) 중복 타이틀·긴 서론 압축 (`index.html`)** — 완료
   - 중복 헤딩과 4줄 서론을 단일 Hero와 1줄 핵심 카피로 압축해 폼·6대 메뉴 첫 화면 노출 강화
6. **메인 페이지 세로 길이 축소 (`index.html`)** — 완료
   - 대표 추천 칼럼 6선 카드형 그리드 + `"명리학 칼럼 15편 전체 보기"` CTA 버튼 강조, FAQ는 `<details>` 아코디언으로 정리(SEO 텍스트 100% 보존)
7. **모바일 터치 타겟 확대 (`index.html`, `column/*.html`, `assets/common.css`)** — 완료
   - 폼 입력칸·버튼 `44px+`, 상단 `<nav>`·체크박스·필터·관련 칼럼 링크 터치 영역 확대
8. **전 페이지 공통 sticky 헤더 및 CSS 변수 디자인 토큰 통일 (`assets/common.css`)** — 완료
   - 메인·칼럼 아카이브·칼럼 15편·개인정보처리방침·이용약관 전 페이지의 헤더·폭(`640px`)·컬러 토큰 통일

### 🟡 P2 — 브랜드 완성도 · 수익화(CRO)
9. **6대 풀이 버튼 시각 위계 강화 (`index.html`)** — 완료
   - 대표 메뉴(`올해운세`, `재물운`) 강조 카드 + `인기` 배지 + 전 메뉴 1줄 부제 추가
10. **기본 이모지 → 모노라인 SVG 아이콘 교체 & 기초 칼럼 SVG 도표 추가** — 완료
    - 메인·링크 페이지 주요 UI 이모지를 모노라인 SVG 아이콘으로 교체
    - `column/saju-basics.html`에 **사주 4기둥 × 8글자 구조도 SVG**, `column/five-elements.html`에 **오행 상생·상극 순환도 SVG** 추가
11. **수익화/CRO 고도화 & 신규 칼럼 5편 추가 (2026-12-18 완료):**
    - `index.html`: 사주 풀이 본문 중간 네이티브 개운템 추천 배너 삽입, 결과 하단 다음 행동(Next-Best-Action) 전환 퍼널(이어보기 2개 + 맞춤 칼럼 + 신녀 1:1 질문 + VIP 오픈채팅방), 신녀 무료 소진 영역에 VIP 오픈채팅방 카드 및 향후 소액 결제 링크(`PAID_PASS_URL`) 확장 훅 추가, `localStorage` 경량 CRO 클릭 로거(`mk_cro_metrics_v1`) 구현
    - 신규 심층 칼럼 5편 추가 (총 15편 → **20편**, `sitemap.xml` **24개 URL**):
      - `column/2027-fortune.html` (2027년 정미년 띠별 운세와 대비 전략 + 세운 전환 SVG 도표)
      - `column/cheoneul-gwiin.html` (천을귀인 일간별 조견표·궁성별 작용 가이드)
      - `column/hap-chung.html` (사주 합·충 완벽 해설 + 육충 6쌍 SVG 도표)
      - `column/gongmang-guide.html` (공망 60갑자 조견표·길공망 활용 가이드)
      - `column/gonghap-guide.html` (겉궁합보다 중요한 속궁합 4가지 기준)
12. **만세력 정밀 보정 & GAS 코드 백업 (2026-12-18 완료):**
    - `index.html`: 역대 대한민국 서머타임(1948~1960, 1987~1988) 출생 시 **-1시간 자동 보정** 및 안내 문구 표시, 음력 선택 시 **윤달 체크박스** 표시 및 `Intl` 중국/한국 음력 달력 기반 윤달→양력 정밀 변환 적용
    - `/gas/` 백업 폴더 구축 완료: `gas/saju_api.gs`(사주·만세력·개운템 GAS), `gas/threads_bot.gs`(스레드 24시간 자동화 GAS), `gas/README.md` (모든 API 키·토큰 마스킹 완료)
13. **남은 운영 과제:**
    - 애드센스 승인 통과 후: `growinfra.co.kr` (그로우인프라 알림톡 전환 지원) 맞춤 제휴 배너 제작 및 `사업·직업운` 결과 하단·관련 칼럼 배치 (`rel="sponsored noopener noreferrer"`)
    - 구글 시트 `멀티링크` 탭 B열 `"개운템 1~8"` 문구·배지 정리
    - 소액 결제 도입 시 `index.html` 상단 `PAID_PASS_URL`에 결제 링크 연결
    - 보안 권장: GAS `스레드자동등록` 원본 에디터 4행의 하드코딩된 `GEMINI_API_KEY` 및 `saveInitialToken()` 내 토큰을 `PropertiesService`로 이전 후 삭제
