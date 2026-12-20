# DFK 공개 홈페이지 배포 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** 브라우저 주석 세 건과 컬러 로고, 30초 랜딩 영상, 사진 개선을 반영하여 운영 배포한다.

**Architecture:** Nuxt 공개 UI와 정적 자산만 변경한다. 실제 상품 데이터와 인증, 발송 API를 보존한다.

**Tech Stack:** Vue, Nuxt, ffmpeg, Vitest, Vercel

**Spec:** 브라우저 주석 1~3 및 회사 소개·상세 사진, 헤더, 영상, 운영 반영 요청.

## Global Constraints
기존 로컬 수정과 운영 데이터 보존. 관련 메뉴 현황 문서 갱신. 실사와 예시 구분.

## Review Focus
- 어두운 헤더에서 원색 로고 식별
- 작은 화면에서 견적 필드와 수량 접근
- 동작 줄이기 및 스크롤 영상 유지
- 상품 사진과 모델 대응, 실제 촬영 정보 보호
- 배포 경로와 공개 자산 캐시 일치

### 1. 공개 화면
- [x] src/components/home/HeroSection.vue의 watch와 reel 제거, layout/TheNavigation.vue 컬러 로고, quote/CustomProductForm.vue의 선택 사양 상시 노출 및 문서 갱신. PC·모바일 확인.
### 2. 영상
- [x] output/light-film-20261220 및 public/videos의 light-space PC·모바일 파일을 30초로 편집. ffprobe 길이, 첫 장면과 루프 검수.
### 3. 사진
- [x] 회사 소개 및 제품 상세 Vue와 정적 이미지 갱신. 원본 대조, 사양 일치와 로딩 검수, 메뉴 문서 반영.
### 4. 배포
- [x] npm 테스트·린트·타입·빌드, 통합 브라우저 검증, 변경 경로 검토.
- [x] 운영 배포 후 dfkorealed.com의 로고, 영상, 사진, 견적 폼 및 기존 기능 확인.

검증 기록 — 테스트 전용 API 주소로 Vitest 744개 통과. 운영 주소로 Nuxt 빌드, SEO·중계 경로·번들 확인. 카탈로그 17개 제품의 실물 사진 20장, 회사 소개 2장 및 컬러 로고의 정적 파일을 원본과 대조했다.

운영 확인 — 2026-12-20 16시 41분 KST에 Vercel이 커밋 `5a8e2de` 배포를 완료했다. https://dfkorealed.com 에서 PC·모바일 30초 영상 재생과 12초 스크롤 소스, 직접 견적 선택 사양 4개, 몰드바 사진 확대를 확인했다. 제품 17개에 연결된 실물 사진 20장, 회사 소개 자산 2장, 로고와 첫 화면 영상 2개의 파일 해시가 배포 원본과 일치했다. 주요 메뉴 및 사이트맵 응답은 HTTP 200이었다. 실제 견적, 사업자 인증, 메일 발송은 실행하지 않았다.
