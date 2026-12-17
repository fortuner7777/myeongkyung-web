# 명경(明鏡) 프로젝트 현황 및 UI/UX 개선 로드맵

> 마지막 업데이트: 2026-12-17  
> 기준 커밋: `aaf1816` (1·2단계 버그/보안 수정 및 애드센스 SEO·칼럼 보강 완료)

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

## 2. 다음 작업: ELDO 실브라우저 UI/UX 디자인 개선 체크리스트

### 🔴 P0 — 최우선 수정 (눈에 띄는 UI 깨짐 · 브랜드 신뢰도)
1. **메인 `양력/음력` 셀렉트 박스 글자 겹침 수정 (`index.html`)**
   - `select#calendarType`의 화살표가 `"양력"` 글자와 겹침 → `padding-right` 확보 또는 양력/음력 세그먼트 토글 버튼으로 교체
2. **신녀 프로필 & `link.html` 대표 이미지 교체 (`index.html`, `link.html`)**
   - 현재 외부 Flaticon 아이콘(`3050519.png`)이 '팀워크 손 아이콘'으로 노출됨 → 명경 전용 브랜드 심볼(SVG 또는 로컬 이미지)로 교체
3. **신녀 해답소 채팅창 400px 빈 공백 해소 (`index.html`)**
   - `#chatHistory` 고정 `height: 400px` → `height: auto; min-height: 160px; max-height: 420px;`
   - 입력창 위에 **빠른 추천 질문 칩 3~4개** 추가 (참여율·전환율 개선)
4. **`link.html` 상품 버튼명 및 배지 정리 (구글 시트 `멀티링크` 탭)**
   - `개운템 1~8` 중복 텍스트를 오행·용도별 구체적 카피로 변경, 배지는 핵심 1~2개에만 집중

### 🟠 P1 — 가독성 · 모바일 UX · 일관성
5. **메인 첫 화면(Hero) 중복 타이틀·긴 서론 압축 (`index.html`)**
   - 상단 중복 헤딩과 4줄 서론을 1~2줄 핵심 카피로 정리해 폼과 6대 메뉴 노출 강화
6. **메인 페이지 세로 길이 축소 (`index.html`)**
   - 메인에는 대표 추천 칼럼 5~6개만 카드형 노출 + 하단 `"명리학 칼럼 15편 전체 보기 ➔ (/column/)"` 버튼 강조
7. **모바일 터치 타겟 확대 (`index.html`, `column/*.html`)**
   - 폼 입력칸·버튼 높이 `31~32px` → `42~46px`, 상단 `<nav>`·체크박스 터치 영역 확보
8. **전 페이지 공통 sticky 헤더 및 CSS 변수 디자인 토큰 통일**
   - 메인(`500px`), 아카이브(`720px`), 칼럼 상세(`640px`)의 헤더·폭·컬러 시스템 통일

### 🟡 P2 — 브랜드 완성도 · 수익화(CRO)
9. **6대 풀이 버튼 시각 위계 강화** (대표 메뉴 강조 + 짧은 부제 추가)
10. **기본 이모지 → 모노라인 SVG 아이콘 교체 & 기초 칼럼 SVG 도표(사주 4기둥, 오행 상생상극) 추가**
11. **추가 운영 과제:** `/gas/` 백업 폴더에 사주·어필리에이트 GAS 및 스레드 자동화 GAS 코드 백업, 수익화(개운템 배너 노출 위치·소액 결제 확장) 검토
