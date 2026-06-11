# 연구과제 통합관리시스템 (R&D Lifecycle Management)

연구과제의 **공모 → 선정 → 관리 → 마무리** 전 과정을 하나의 프로세스로 관리하는
웹 애플리케이션입니다. **연구자(사용자) 모드**와 **관리자 모드**로 나뉩니다.

## 핵심 기능

### 🔬 연구자(사용자) 모드
- **공모 조회**: 현재 모집 중인 연구과제 공모 열람
- **과제 신청**: 공모에 연구계획서·신청예산 제출 → *선정 단계 진입*
- **신청 현황**: 심사 진행/선정 결과 및 심사 의견 확인
- **수행과제 관리**: 진행률·예산집행 확인, **진도/최종 보고서 제출**

### 🛡️ 관리자 모드
- **공모 관리**: 공모 등록 → 공개(접수 시작) → 마감
- **신청 심사**: 점수·의견 입력 후 **선정/미선정** 결정 (선정 시 과제 자동 개설)
- **과제 관리**: 진행률·상태(수행중/완료/중단) 갱신
- **보고서 검토**: 진도보고 승인 시 진행률 반영, **최종보고 승인 시 과제 완료 처리**
- **대시보드**: 생애주기 단계별 통계 · 최근 활동 로그

## 생애주기 흐름

```
[공모]  관리자 공모 등록·공개
   │
[선정]  연구자 신청 → 관리자 심사 → 선정 시 과제(Project) 자동 생성
   │
[관리]  연구자 진도보고 제출 → 관리자 검토/승인 → 진행률 반영
   │
[마무리] 연구자 최종보고 제출 → 관리자 승인 → 과제 완료
```

## 기술 스택
- **Next.js 15** (App Router) · **React 19** · Server Actions
- **SQLite** — Node.js 내장 `node:sqlite` 모듈 (네이티브 의존성 없음)
- 인증: HMAC 서명 쿠키 세션 · `node:crypto` scrypt 비밀번호 해싱
- 외부 npm 네이티브 빌드 의존성 없음

## 실행 방법

> **요구사항: Node.js 22.5+ (내장 `node:sqlite` 사용)**

```bash
npm install
npm run dev       # 개발 서버 → http://localhost:3000
```

프로덕션:
```bash
npm run build
npm start
```

최초 실행 시 `data/research.db`가 생성되고 데모 데이터가 시드됩니다.

## 데모 계정
| 구분 | 이메일 | 비밀번호 |
|------|--------|----------|
| 관리자 | `admin@lab.kr` | `admin1234` |
| 연구자 | `hong@univ.kr` | `user1234` |
| 연구자 | `kim@univ.kr` | `user1234` |

## 디렉터리 구조
```
app/
  login, register/          # 인증 페이지
  (app)/                    # 로그인 필요 영역 (사이드바 셸)
    dashboard/              # 역할별 대시보드
    calls, applications, projects/   # 연구자 화면
    admin/                  # 관리자 화면 (calls, applications, projects, reports)
  actions/                  # Server Actions (auth, calls, applications, projects, reports)
lib/
  db.js                     # 스키마 + 시드 (node:sqlite)
  data.js                   # 조회 헬퍼 · 활동 로그
  session.js, password.js   # 인증/세션
  labels.js                 # 상태 라벨 · 포맷 헬퍼
```

## 보안 참고
운영 배포 시 `SESSION_SECRET` 환경변수를 반드시 설정하세요.
```bash
SESSION_SECRET="충분히-긴-랜덤-문자열" npm start
```
