# 온라인 견적 기능 현황

## 구현 완료

- 2026-12-20 승인안 적용. 화면 확인용 샘플을 제외하고 실제 제품, 익명 작성 세션, 사업자 검증, 사진 업로드, 접수 및 사내 메일 발송 경로를 사용한다. 서버 계약과 데이터베이스는 그대로 유지한다.

- 2026-10-19 상세 주석 반영(로컬 구현, 미배포): h1 상단 모델·제품명 행과 히어로 사진 확대 버튼을 제거해도 기존 히어로 하단 제품명·모델명 및 히어로·하단 상담의 두 견적 버튼은 유지합니다. 실제 Product·원 SKU·MouseEvent 전달과 관리자 미리보기의 견적 비활성화를 집중 회귀 테스트로 확인합니다.

- 2026-10-19 상세 구성 통일(로컬 구현, 미배포): 전체 25개 원 제품의 공통 히어로/상담 버튼은 기존 원 Product와 MouseEvent를 전달하며 유형별 설치 연출로 견적 사양을 만들거나 원 SKU를 합치지 않습니다. 관리자 미리보기는 이동·사진 확대·견적 담기를 비활성화합니다.

- 2026-10-19 확정 제품군(로컬 구현, 미배포): 공개 상세에서 일반형/센서형·상시형/디밍형을 선택하면 해당 원 SKU로 이동하며 `useQuoteDraft.addProduct`에는 제품군 표시명으로 덮어쓰지 않은 원 제품 ID·제품명·등록 사양을 전달합니다. 일반 원형에 센서형 비상 옵션을, 주차장 디밍형에 상시형 50W·친환경 표기를 합치지 않습니다. 견적 제품 선택기의 API 호출은 기존 원 SKU 목록 조회를 유지하고, 기존 제출 스냅샷과 열린 초안의 원 ID도 유지합니다.

- 2026-10-19 제품 상세 공통 템플릿의 히어로와 하단 상담 버튼은 실제 `useQuoteDraft.addProduct(product, MouseEvent)`에 연결합니다. 기존 상담 후 결정 사양·수량 1·동일 사양 합산·전역 견적 열기 동작은 유지합니다. 관리자 상세 미리보기의 두 버튼은 비활성화하며 견적 초안이나 접수를 만들지 않습니다.

- 2026-10-05 글꼴 통일: 공식 Pretendard v1.3.9 가변 WOFF2를 사이트에서 직접 제공하고 공통 글꼴 토큰을 적용했습니다. 메뉴·제목·본문·버튼·입력·숫자는 Pretendard를 사용하며 기존 글씨 크기·굵기·페이지 구조와 동작은 유지합니다. 아이콘 전용 글꼴과 Markdown 소스의 고정폭 글꼴은 용도에 맞게 유지합니다.
- 견적 위젯은 body로 Teleport되므로 전역 글꼴 토큰을 루트에 명시해 공개 페이지와 동일한 Pretendard를 적용합니다.

- 2026-10-05 가독성 조정: body로 이동되는 온라인 견적 위젯에도 공통 본문 16–17px, 보조 정보 13–14px, 주요 제어 15–16px·600 굵기를 적용했습니다. 제품 선택·선택 사양·수량·입력 안내·요약 글씨를 보강하며 기존 필드·임시 저장·포커스·검증·제출 동작은 유지했습니다.

- 2026-10-05 추가 주석 반영: Hero 제품 보기·회사 소개 버튼과 홈 상담 문의하기 버튼만 텍스트를 중앙 정렬했다. 상담 문의하기의 화살표를 제거했으며 버튼 크기·클릭 이벤트·상담 선택창·Hero 효과는 유지한다.

- 2026-10-05 홈 상담 영역: 사용자 주석에 따라 상담 옆 보조 문구를 제거했다. 상담 문의하기 버튼·연락 방식 선택창과 온라인 견적 진입은 유지하며 접수 동작과 서버 계약을 변경하지 않았다.

- 2026-10-04 통합: 별도 `codex/liquid-light-site` 브랜치의 `e106a16`을 로컬 `main`에 병합했고 병합 후 소스 491개를 재검증했다. 기존 미커밋 시안 기록은 보존하며 원격 push·운영 배포는 하지 않았다.

- 2026-10-04 최종 통합 검수: 소스 Vitest 64개 파일/491개, Nuxt 타입 검사, 운영 API를 지정한 빌드와 SEO/상세 앵커 검증을 통과했다. 실제 Chrome에서 기존 네 메뉴와 상세 경로·320px 가로 넘침·Hero/원본 자료를 확인했다. 로컬 검수 증거는 `output/site-redesign-20261004/README.md`를 따른다. 운영 배포와 실제 견적 접수는 수행하지 않았다.

- 공개 사이트 리디자인 브라우저 검수에서 견적 외형 CSS 적용을 확인했다. 공개 페이지 전용 body 최소 너비 보완으로 320px 페이지 가로 넘침을 제거했으며 견적 컨트롤러와 관리자 전역 CSS는 보존했다. 새 견적 제출·메일 발송은 수행하지 않았다.

- 2026-10-04 실제 Nuxt 공개 사이트 Liquid Light 적용: 공개 페이지의 견적 런처·패널·단계/선택 강조 색을 ink/champagne/paper 디자인으로 맞췄다. body로 이동한 기존 `#quote-widget`에만 외형 CSS를 적용하고 공개 사이트의 공통 버튼·제목과 시각적 관계를 맞췄다. 기존 `ClientOnly` 진입·관리자 미표시·우하단 및 페이지 위로 버튼과의 간격·크기/입력 상태·기업 검증·선택/접수/통신 컨트롤러를 변경하지 않았다. 운영 배포 완료를 뜻하지 않는다.

- 2026-09-07 관리자 보안 보완: 관리자 견적 목록·상세·첨부 다운로드·재시도는 쿠키 기반 관리자 중계와 백엔드 JWT 검증을 거친다. 공개 견적 고객용 인증은 기존 별도 경계를 유지한다. 세션·제한사항은 [관리자 문서](admin.md)를 따른다.

- 2026-09-06 견적 위젯 후속 개선을 `7a7d7d3`으로 운영 반영했다. Railway SUCCESS·Vercel READY 및 실제 홈페이지의 PC 기본 확대/축소, 모바일 아이콘 전용 런처와 페이지 위로 버튼에 따른 위치를 확인했다.

- 2026-09-06 온라인 견적 최초 버전을 운영 홈페이지와 Railway에 배포했다. 견적 테이블 8개와 마이그레이션 2개 적용, 기존 제품 25개·관리자 1개·NAVER WORKS OAuth 연결 보존을 확인했다. 운영 국세청 API에서 가상 사업자 정보 불일치 거절, 작성 세션·허용 Origin·관리자 접근 제어, PC 440px 팝업·390px 모바일 화면·제품 검색 및 40W 필터를 확인했다.

- 견적 메일을 접수 정보·기업/회신 정보·품목별 사양/수량/첨부 사진·추가 요청/납기 표로 구성한다. 모든 입력을 이스케이프하고 긴 값과 개행을 표시하며 텍스트 대체 본문에도 동일한 업무 정보를 포함한다. 발송·첨부 처리 계약은 유지한다.
- 견적 전용 환경변수 없이 기존 JWT 키·CORS/사이트 주소를 재사용한다. 견적정보 기본 보유기간은 365일이며 운영 환경에서 메일·정리 작업자가 자동 실행된다. 기본값 변경용 `QUOTE_*` 변수만 선택적으로 유지한다.

- 공개 페이지의 우하단 `견적 요청`, 홈 상담 문의 선택, 제품 상세 `견적에 담기`에서 같은 견적 창을 연다. 관리자 화면에서는 표시하지 않는다.
- 제품 선택 → 정보 입력 → 요청 확인 순서다. 제품을 먼저 1개 이상 담는다. 담당자·사업자 정보를 입력하고 동의한 뒤 다음 버튼으로 등록정보를 확인한다. 필드 오류는 해당 입력 아래에 표시하고 첫 오류로 이동한다. 30분 경과 시 제품은 유지하고 재확인을 안내한다.
- 공개 페이지 우하단에 모바일에서도 글자가 있는 버튼을 표시한다. PC와 모바일 모두 전체 화면을 사용한다. 900px 이하에서는 하단 품목 수와 총수량을 눌러 목록을 연다. 685px 이하에서는 제품 카드를 두 열로 표시한다.
- PC에서는 목록과 다음 동작을 오른쪽에, 모바일에서는 주요 동작을 하단에 둔다. 배경 스크롤·포커스를 제한하고 닫으면 원래 진입점으로 돌아간다. 등록한 품목, 정보, 현재 단계는 닫아도 유지한다.
- 회사명, 사업자등록번호, 대표자명, 개업일자, 담당자명, 이메일을 필수로 받고 전화번호는 선택 입력한다. 사업자 정보 변경·동의 철회 시 확인 상태를 해제하고, 늦게 도착한 이전 확인 결과를 폐기한다.
- 동의 전에 수집 목적, 필수·선택 항목, 거부 시 제한을 안내하고 요청 확인에서도 전문을 열어볼 수 있다. 견적 정보·첨부 기록의 보유기간은 서버 설정을 따르고 사진 파일은 별도로 접수 전 최대 24시간, 접수 후 `min(견적 정보 보유기간, 7일)`만 임시 보관한다고 안내한다. 메일 서비스 발송 수락 후 서버 사진을 삭제해도 수신 메일 첨부 사본과 백업 삭제 시점은 별도 정책을 따른다는 점을 명시한다.
- 별도의 익명 작성 세션으로 기업 등록정보 확인을 요청한다. 입력 형식 통과를 진위확인 성공으로 표시하지 않으며 불일치, 미등록, 휴폐업, 외부 확인 장애, 만료를 안내한다.
- 제품명·모델명 검색과 실제 카탈로그 기반 카테고리·소비전력·인증·색온도·옵션 필터를 제공한다. 300ms 지연 검색, 이전 응답 폐기, 조건 칩, 40W 단위 검색, 초기화, 더 보기, 로딩·실패·결과 없음을 구분한다.
- 제품 카드를 누르면 사양과 수량을 편집하는 창을 연다. 사진·설명으로 직접 요청할 수도 있다. 기존 품목을 수정하거나 10초 이내에 삭제를 취소할 수 있다. 편집을 취소하면 기존 사진과 사양을 유지한다.
- 더 보기 중에는 기존 목록을 유지하고 이전 검색 조건의 늦은 응답은 폐기한다.
- 희망 소비전력·색온도·옵션을 선택하거나 상담 후 결정으로 담는다. 필요한 인증은 제품의 등록 인증과 구분한다. 같은 제품·선택 사양은 수량을 합산하고 다른 사양은 별도 품목으로 유지한다.
- 자사 제품과 직접 입력 제품을 함께 담을 수 있다. 직접 입력은 제품명·수량·요구 사양 설명이 필수이고 나머지 세부 사양은 선택이다. 20품목, 정수 수량 1~999,999개 제한과 수량 수정·삭제를 제공한다.
- 요청 전체 최대 3장, 장당 5MB의 JPEG·PNG·WebP 사진을 직접 입력 품목에 연결한다. 미리보기, 개별 삭제·교체를 제공하고 한도를 넘으면 기존 사진을 보존한다. 원격 삭제·교체 중에는 단계 이동과 제출을 잠그고 서버 삭제 성공 전까지 원본과 미리보기를 유지한다.
- 제출 시 사진을 비공개 PostgreSQL 임시 영역에 업로드한 후 접수를 요청한다. R2 버킷이나 로컬 파일 저장 설정은 필요하지 않다. 사진 선택마다 고유 식별자를 유지해 업로드 응답이 유실되어도 같은 파일을 중복 저장하지 않으며, 교체 사진에는 새 식별자를 사용한다. 성공한 업로드는 재사용하고 실패한 사진부터 재시도한다. 작성 중이지만 목록에 담지 않은 품목의 사진은 제출하지 않는다.
- 결과가 불명확한 통신 실패는 원래 요청과 중복 방지 키를 보관해 같은 요청으로 결과를 다시 확인한다. 명확한 입력 거절은 수정할 수 있도록 잠금만 해제한다. 만료된 익명 세션에서 불명확한 접수를 새로운 요청으로 자동 재발송하지 않는다.
- 저장된 접수번호를 성공 기준으로 표시하며 접수번호 복사와 회신 주소·품목 확인, 새 견적 작성을 지원한다. 메일 서비스가 발송을 수락하면 수락 상태와 서버 사진 파일 삭제를 한 트랜잭션으로 반영한다. 메일 최종 배달을 고객 접수 성공과 동일시하지 않는다.
- 브라우저의 작성 중 상태(개인정보, 원본 사진, 작성 세션 토큰)는 클라이언트 메모리에만 유지하며 브라우저 영구 저장소 및 SSR 응답 데이터에 넣지 않는다. 관리자 인증 토큰·401 로그인 이동 처리는 견적 통신에 사용하지 않는다.

## 미구현

- 자동 단가 산정, 확정 견적서 자동 발급, 실시간 상담원 채팅, 고객 접수 확인 메일, 새로고침 후 직접 입력과 연락처·사진 복원은 제공하지 않는다.
- 실제 사업자 정보로 진위확인 성공 → 사진 첨부 견적 접수 → NAVER WORKS 실제 수신·사진 열기·발송 수락 후 서버 사진 삭제의 운영 종단 검증은 아직 수행하지 않았다. 이번 배포에서는 실제 견적 메일을 보내지 않았다.
- 공개 화면에 접수번호로 개인정보를 조회하는 기능은 제공하지 않는다.

## 부족하거나 개선이 필요한 기능

- 같은 탭에서 새로고침한 경우에만 카탈로그 품목과 수량·선택 사양을 재확인 후 복원한다. 접수 결과가 불명확하거나 완료된 요청은 복원하지 않는다. 제출 전 등록한 직접 요청과 사진은 새로고침 시 사라진다. 사내 발송 수락과 실제 수신함 도착은 별도로 판단한다.

- 이번 상세 UI 수정은 견적 사양·제품 ID·접수 계약을 변경하지 않습니다. 제어 개념도의 1000ms 지연은 제품의 전환 시간 보장이 아니며 실제 견적 제출·메일 발송·운영 저장·배포·하드웨어 연동은 이번 검증에 포함하지 않습니다.

- 이번 공통 콘텐츠·설치 이미지 변경은 로컬 테스트 범위입니다. 실제 견적 접수·사업자 확인·메일 발송·운영 데이터 저장·배포는 수행하지 않았습니다. 설치 연출은 실제 시공·성능 결과가 아니며 제품 선정과 옵션 조합은 등록 사양 및 상담을 기준으로 확인합니다.

- 제품군별 네 기존 상세 주소의 원 Product 전달 및 구성 이동 후 견적 ID를 자동 검증했습니다. 실제 견적 접수·메일 발송이나 운영 저장·배포를 실행한 결과는 아닙니다. 제품군 관리 화면·새 그룹 자동 생성은 이번 범위 밖입니다.

- 2026-10-19 상세 디자인 변경은 렌더러/실제 페이지 이벤트 연결 회귀 테스트로 확인했습니다. 실제 견적 제출·사업자 검증·메일 발송은 실행하지 않았으며 운영 배포도 하지 않았습니다. 전체 검수 증거는 `output/product-detail-template-20261019/`를 따릅니다.

- 이번 공개 사이트 리디자인의 견적 범위는 외형 CSS와 기존 진입 보존이다. 새 접수·사업자 확인·메일 발송을 실행하거나 외부 업무 흐름의 완료를 주장하지 않는다. footer 회사 이메일과 기존 견적 오류 문의 이메일의 차이는 원래 컨트롤러 범위로 남아 있다.

- 확대·축소 및 입력 흐름은 1440×1000 PC와 390×844 모바일 브라우저에서 검증했다. 합성 제품 추가 로딩·오류·재시도 전후 스크롤 위치 일치를 확인했다. 메일 표는 PC·모바일 브라우저 미리보기 검증이며 실제 메일 클라이언트 수신 검증과 구분한다.
- 운영 코드·DB·국세청 연결·NAVER WORKS 인증 설정을 확인했지만 실제 메일 첨부 수신 검증은 남아 있다. 회사의 보유정책은 기본 365일과 일치하는지 운영자가 확인한다.
- Railway 프록시 hop 계약을 추정해 신뢰하지 않으므로 TRUST_PROXY_HOPS는 미설정으로 유지했다. 현재 req.ip 기준의 시간당 120회 견적 API 제한을 여러 방문자가 공유할 수 있으며, 방문자별 제한은 별도 검증이 필요하다.
- 표시된 전력·인증·옵션 조합의 실제 공급 가능 여부는 담당자의 검토가 필요하다. 담당자의 재직·대표권·이메일 소유권 인증은 이번 사업자 등록정보 확인에 포함되지 않는다.
- 브라우저에서는 형식·크기를 먼저 검사하고 서버에서 실제 디코딩, 픽셀 한도, 메타데이터 제거, 축소·압축 및 소유권을 검증한다. 모든 기기와 가상 키보드 조합의 실기기 검증은 추가할 수 있다.
- 결과 미확인 상태로 작성 세션이 만료된 경우 입력을 유지하고 기존 전화·이메일로 접수 여부를 문의하도록 안내한다. 세션 간 자동 접수 이관은 제공하지 않는다.
- 사진이 삭제되거나 임시 보관기간이 만료되면 사진 없이 메일을 보내거나 수동 재전송하지 않는다. 발송 수락 후 사진은 수신 메일의 첨부에서 확인해야 하며 서버 재다운로드는 제공하지 않는다. 이전 R2 저장 사진을 임시 DB 영역으로 자동 이관하지 않으므로 기존 미발송 자료가 있다면 전환 전에 별도로 처리해야 한다.
- 브라우저에 남아 있는 원본 사진과 개인정보는 새로고침하면 사라진다. 온라인 접수 불가 시 입력을 보관한 채 전화·이메일 문의와 재시도를 제공한다.

## 관련 파일

- `led-lighting-website/src/components/common/quote/{QuoteDialog,QuoteProductCard,QuoteQuantity,QuoteIcon}.vue`, `src/components/quote/`, `src/composables/{quote-draft,useQuoteDraft}.ts`, `src/api/quotes.ts` 및 관련 테스트.

- 상세 주석 후 견적 회귀: `led-lighting-website/src/components/products/detail/ProductDetailTemplate.spec.ts`, `led-lighting-website/src/pages/products/{product-detail,product-variants}.spec.ts`, `output/product-detail-feedback-20261019/ui-report.md`.

- 공통 상세 이벤트 회귀: `led-lighting-website/src/components/products/detail/ProductDetailTemplate.spec.ts`, `led-lighting-website/src/pages/products/{product-detail,product-variants}.spec.ts`.
- 이번 집중 검증 기록: `output/product-detail-consistency-20261019/content-report.md`.

- `led-lighting-website/src/components/products/detail/DetailVariants.vue`
- `led-lighting-website/src/pages/products/product-variants.spec.ts`
- `output/product-detail-template-20261019/groups-frontend-report.md`

- `led-lighting-website/src/components/products/detail/{ProductDetailTemplate,DetailHero}.vue`
- `led-lighting-website/src/pages/products/[id].vue`
- `led-lighting-website/src/pages/products/product-detail.spec.ts`
- `output/product-detail-template-20261019/public-report.md`

- 공통 글꼴: `led-lighting-website/src/assets/styles/fonts.css`, `src/assets/main.css`, `tailwind.config.js`, `nuxt.config.ts`, `public/fonts/pretendard-v1.3.9/` (원본 WOFF2·출처·SIL OFL 1.1).

- 가독성 공통 기준: `led-lighting-website/src/assets/styles/public-site.css`, `src/components/quote/quote.css`, `src/components/common/quote/QuoteButton.vue`, `src/components/common/quote/QuoteField.vue`.

- `output/logo-comments-20261005/README.md`

- `led-lighting-website/src/app.vue`
- `led-lighting-website/src/assets/styles/public-site.css`
- `led-lighting-website/src/components/layout/{TheNavigation.vue,TheFooter.vue}`
- `docs/superpowers/specs/2026-10-04-liquid-light-site-redesign-design.md`
- `docs/superpowers/plans/2026-10-04-liquid-light-site-redesign.md`

- `dfkorea-backend/src/quotes/quote-configuration.ts`
- `dfkorea-backend/src/quotes/quote-configuration.spec.ts`
- `docs/quote-setup.md`

- `led-lighting-website/src/components/quote/`
- `led-lighting-website/src/components/common/quote/`
- `led-lighting-website/src/composables/useQuoteDraft.ts`
- `led-lighting-website/src/composables/useQuoteDraft.spec.ts`
- `led-lighting-website/src/composables/quote-draft.ts`
- `led-lighting-website/src/composables/quote-draft.spec.ts`
- `led-lighting-website/src/types/quote.ts`
- `led-lighting-website/src/api/quotes.ts`
- `led-lighting-website/src/api/public-client.ts`
- `led-lighting-website/src/api/public-products.spec.ts`
- `led-lighting-website/src/api/index.ts`
- `dfkorea-backend/src/quotes/`
- `database-schema.md`
- `docs/quote-setup.md`
- `docs/superpowers/specs/2026-09-06-quote-email-attachments-design.md`
- `docs/superpowers/specs/2026-09-06-online-quote-design.md`
- `docs/superpowers/plans/2026-09-06-online-quote.md`

## 갱신 규칙

- 상세 히어로의 제품 표기나 버튼을 정리하면 실제 Product·MouseEvent 전달, 원 SKU 유지 및 미리보기 차단을 확인합니다. 설명용 제어 시뮬레이션을 견적 제품 성능이나 사양으로 변환하지 않습니다.

- 제품군 선택·표시명 또는 조회 API가 바뀌면 견적에는 실제 선택 SKU의 ID/이름/사양이 남는지 확인하고 공개 그룹 목록과 견적 원 SKU 목록의 조회 범위를 함께 기록합니다.

- 상세 템플릿의 견적 진입을 바꾸면 실제 Product 전달·원래 MouseEvent·미리보기 비활성화와 기존 초안 동작을 함께 검증하고 제품 메뉴 문서도 갱신합니다.

- 공통 글꼴 변경 시 전역 토큰·Tailwind·견적 Teleport 루트와 공식 에셋/라이선스를 함께 관리하고 데스크톱·모바일의 실제 글꼴 로딩과 줄바꿈을 확인합니다.

- 위젯은 공개 레이아웃 밖으로 Teleport되므로 공통 글꼴 기준 변경 시 위젯 루트의 동일 토큰, 필터·제품 선택·입력·요약과 모바일 줄바꿈을 별도로 확인합니다.

- 공개 사이트 팔레트·런처/패널 외형·홈/제품 상세 견적 진입·페이지 위로 버튼과의 배치를 변경하면 공개 전용 선택자 범위와 상태/통신 보존 및 실제 화면 검수 범위를 함께 기록한다.

- 진입점·기업 정보·검증·동의·사양 검색·담은 품목·사진·접수·메일 처리 방식이 바뀌면 이 문서를 같은 작업에서 갱신한다.
- 홈 또는 제품 페이지 진입점·검색 조건이 바뀌면 해당 메뉴 문서도 함께 갱신한다.
- 국세청 상호 비교, 실제 메일 첨부 수신, 사진 임시 보관·발송 수락 후 삭제, 운영 보유기간은 검증 증거가 있을 때만 외부 연동 완료로 표시한다.
- DB 구조가 바뀌면 실제 마이그레이션과 `database-schema.md`를 함께 갱신한다.
