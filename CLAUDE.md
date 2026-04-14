# 채용공고 트래커

## 프로젝트 개요
원티드 API에서 전략/기획/핀테크 직무 공고를 자동 수집해 보여주는 웹앱.

## 기술 스택
- React (Vite) — 프론트엔드
- Vercel 서버리스 함수 (`/api/jobs.js`) — 원티드 API 프록시
- localStorage — 찜하기 저장
- 배포: Vercel (`git push`로 자동 배포)

## 구조
```
/api/jobs.js     ← Vercel 서버리스 함수 (원티드 API 호출)
/src/App.jsx     ← React 프론트엔드
```

## 핵심 로직 (api/jobs.js)
- 키워드 8개로 원티드 검색 → 직무명 필터링 → 상세 조회 → 스코어링
- 스코어: 👶 육아친화 +3점, 🏢 안정성 +2점, 🏠 유연근무 +1점
- 서울 지역만 수집 (성남 선택적 포함)
- 응답 캐시 없음 (매 요청마다 새로 호출)

## 필터 항목
찜한 공고 / 핀테크만 / 판교 포함 / 육아친화 / 안정적 / 유연근무 / 외국어 제외 / 최대경력 / 최소점수

## 수정 시 주의사항
- KEYWORDS, INCLUDE_TITLE, EXCLUDE_TITLE 수정 시 api/jobs.js 에서 변경
- 필터 추가 시 App.jsx의 FILTERS_INIT과 filtered useMemo 두 곳 수정
- 스타일은 인라인 스타일 사용 (CSS 파일 최소화)
- 배포: `git add . && git commit -m "..." && git push`
