# 파트너 로고

홈의 `src/components/home/ClientsSection.vue`에서 사용하는 정적 에셋이다.
기존 경찰청·농협·서울시설관리공단·셀트리온·인천공항·인하대·한솥·CGV 로고를 유지하고,
2026-10-05 사용자 요청에 따라 삼성바이오로직스·앰코코리아·LH를 추가했다.

## 신규 에셋 출처

공식 사이트가 직접 사용하는 SVG/PNG를 2026-10-05에 확보했다. 상표의 권리는 각 회사에 있다.
원본 색상을 유지한다. 한글 파일명 7개는 기존 링크를 위해 남기고 새 화면에는 영문 파일명을 사용해 서버와 운영체제 간 유니코드 정규화 차이를 피한다.

| 파일 | 원본 출처 | 표시 처리 |
| --- | --- | --- |
| `samsung-biologics.svg` | [삼성바이오로직스 공식 로고](https://samsungbiologics.com/resources/front/en/images/logo.svg) | 공식 SVG는 흰색/컬러 버전이 세로로 붙은 스프라이트다. 경로와 색상을 유지하고 viewBox를 `0 44 122 44`로 한정해 아래 컬러 로고만 표시한다. |
| `amkor-korea.svg` | [앰코 공식 한국 사이트의 로고](https://amkormarcomexternal.blob.core.windows.net/amkordotcom/theme-assets/Amkor-blue.svg) | 공식 컬러 SVG 그대로. 업체 이름/대체 텍스트는 앰코코리아. |
| `lh.png` | [LH 공식 CI 심벌](https://www.lh.or.kr/main/img/sub/box_icon_logo.png) · [CI 소개](https://www.lh.or.kr/menu.es?mid=a10702040100) | 공식 CI 소개의 투명 배경 심벌 원본 그대로. 헤더의 회사명 워드마크와 구별한다. |

## 2027-01-02 추가 원본

| 파일 | 출처 | 처리 |
| --- | --- | --- |
| `lotte-enc.svg` | [롯데건설 지속가능경영보고서 국문 표지](https://www.lotte.co.kr/upload/report/enc/lottecon_SR_kor_2023.pdf) | 표지 왼쪽 위의 국문 로고 벡터 경로만 추출 |
| `kcc-enc.png` | [KCC건설 국문 워드마크](https://www.kccworld.net/promote/cibi.do) | KCCENC 국문 PNG를 사용하고 내부 흰색 글자가 구별되도록 화면에서 명도 반전 |
| `hoban-enc.svg` | [호반건설 국문 CI](https://ihoban.co.kr/res/download/hoban_CI_kor_new.pdf) | 가로형 로고 벡터 경로만 추출 |
| `seoul-education.png` | [서울특별시교육청 누리집](https://www.sen.go.kr/sen/intro.do) | [헤더 원본 PNG](https://www.sen.go.kr/resources/Template/1/images/logo.png) |

## 목록 갱신

1. 투명 SVG/PNG를 이 폴더에 추가한다. 파일명은 영문 소문자와 하이픈을 사용한다.
2. `ClientsSection.vue`의 기본 `clients` 목록을 갱신한다.
3. 이 출처 기록과 `docs/menus/home.md`를 함께 갱신한다.
4. 데스크톱과 모바일에서 로고 로딩과 가로 넘침을 확인한다.

15개 로고를 고정 그리드에 한 번씩 표시하고 로딩에 실패하면 회사명을 표시한다.
