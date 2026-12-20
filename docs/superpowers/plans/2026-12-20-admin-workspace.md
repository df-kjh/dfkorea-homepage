# 디에프코리아 관리자 UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 공개 사이트 관리자 로그인, 콘텐츠 목록과 편집, 입찰 업무의 탐색과 입력 흐름을 개선해 출시한다.

**Architecture:** 기존 Nuxt 라우트와 API를 유지한다. 관리자 전용 CSS와 공통 Vue 컴포넌트에 UI를 모은다.

**Tech Stack:** Vue, Nuxt, Lucide, Vitest, Vercel

**Spec:** 사용자 요청에 따른 관리자 전면 재설계. 빠른 이동과 검색, 일관된 작성·수정·저장, 모바일 지원.

## Global Constraints
기존 권한·세션·폼 데이터 계약·공개 사이트 보존. 실제 고객 데이터 쓰기 또는 메일 전송 없이 검증한다.

## Review Focus
- 비로그인 보호 페이지 리다이렉트
- 검색과 페이지 이동 중 오래된 응답
- 수정 및 새 항목의 저장 실패 복구
- 좁은 화면에서 고정 작업 버튼과 모달 접근
- 입찰 필터, 메일 상태와 수집 중 중복 실행 방지

### 관리자 진입과 콘텐츠
- [x] src/views/admin/AdminLogin.vue, AdminDashboard.vue, src/components/admin/{Product,Post,Certificate}Management.vue에 투명 로고와 메뉴, 검색, 목록·동작·오류 복구를 일관되게 적용한다. 탭별 이동과 기록 복원을 확인한다.
### 등록과 수정
- [x] src/views/admin/*FormView.vue, src/components/admin/product-detail과 공통 작성 레이아웃. 필드 연결, 저장, 미리보기와 뒤로 이동을 검사한다.
### 입찰
- [x] src/components/admin/TenderManagement.vue, tenders/의 달력, 필터, 상세와 설정 모달을 정리하고 입찰 테스트를 실행한다.
### 통합과 배포
- [x] 관리자 메뉴와 관련 문서 갱신. Vitest, ESLint, 타입, 운영 빌드, 격리된 브라우저에서 PC·모바일 검증.
- [ ] 검토 후 운영 배포, 로그인 화면과 보호 경로 및 공개 페이지 확인.
