# Lighting refresh Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal** — 조명과 공용 공간을 중심으로 회사 소개 영상을 제공하고 공개 메뉴와 견적 경험을 통일한다.

**Architecture** — Nuxt 공개 화면과 견적 위젯을 독립적으로 검토한다. 기존 API와 관리자 화면에는 영향을 주지 않는다.

**Tech Stack** — Vue, Nuxt, TypeScript, CSS, HTML video, Vitest.

**Spec** — [설계 기준](../specs/2026-12-20-lighting-refresh.md)

## Global Constraints
공개 화면만 변경하고 기존 사용자 문서 변경분은 보존한다. 견적 및 메일 시험은 외부 발송 없이 한다.

- [x] quote · QuotePanel, QuoteLauncher, quote.css와 관련 테스트에서 PC 배지 확장·최소화·복원 및 모바일 동작을 검증한다.
- [x] home · HeroSection, HomeView, home 섹션과 관련 테스트에서 영상, 재생 제어, 주요 메뉴와 제품 이동을 검증한다.
- [x] shell · TheNavigation, TheFooter, 공개 메뉴 스타일에서 데스크톱과 모바일 링크, 검색 및 목록을 검증한다.
- [x] 통합 · 공개 화면 스크린샷과 동작을 검토하고 메뉴 문서와 테스트 결과를 정리한다.
- [x] 빌드 · 전체 테스트, 타입, SEO 검사 후 확인 가능한 결과를 제공한다.

## 검증 기록

- 공개 UI와 견적 패널 작업을 취합했다. 기존 영상 대신 자체 3D 렌더와 새 음악, 자막을 사용했다. 회사 소개 영상은 1920×1080, 30fps, 21초이며 전체 디코딩을 확인했다.
- 81개 테스트 파일에서 721개 통과. 변경 소스 ESLint, 타입 검사, 운영용 빌드, 검색 메타데이터와 운영 API 주소 검사 통과.
- Chrome 1440×900 및 390×844에서 홈 배경과 소개 영상 재생, 제품 사양 기본값, 견적 최소화·복원, 파트너 11개 로고, 회사소개·제품·인증·소식·벽부등 상세 화면을 확인했다. PC에서는 견적 패널 확대와 장면 이동도 확인했다.
- 로컬 미리보기에서 공개 데이터를 조회하고 견적 작성 세션만 모의 처리했다. 실제 사업자 확인·접수·메일 발송은 수행하지 않았다.
