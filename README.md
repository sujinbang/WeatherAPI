# 실시간 날씨 대시보드

[WeatherAPI](https://www.weatherapi.com/)를 연동한 실시간 날씨 대시보드입니다.
Node.js 프록시 서버가 API 키를 숨기고, 프론트엔드는 빌드 없이 순수 HTML/JS로 동작합니다.

![대시보드 스크린샷](docs/screenshot.png)

## 기능

- **다중 도시**: 도시를 검색(자동완성)해 추가/삭제, 목록은 브라우저(localStorage)에 저장
- **현재 날씨**: 기온, 체감온도, 습도, 바람, 기압, UV, 가시거리, 구름
- **대기질(AQI)**: US EPA 등급, PM2.5, PM10, O₃, NO₂, SO₂, CO
- **시간별 차트**: 향후 24시간 기온(선) + 강수확률(막대)
- **3일 예보**: 최저/최고 기온, 날씨, 강수확률
- **자동 갱신**: 1분 / 5분 / 15분 / 끔 선택, 수동 새로고침
- 다크 모드 자동 지원 (시스템 설정 따름)

## 요구 사항

- Node.js 18 이상 (내장 `fetch` 사용, 외부 의존성 없음)
- WeatherAPI API 키

## API 키 발급

1. https://www.weatherapi.com/ 에서 **Sign Up**으로 가입 (이메일 인증 필요)
2. 로그인 후 [Dashboard](https://www.weatherapi.com/my/)의 **API Key** 값을 복사
3. 무료 플랜으로 충분합니다. 3일 예보와 AQI도 포함됩니다. (호출 한도는 플랜별로 다르니 대시보드에서 확인)

## 실행

```bash
cp .env.example .env     # 그리고 .env 에 WEATHERAPI_KEY 입력
npm start
```

브라우저에서 http://localhost:3000 을 엽니다.

### 환경 변수

| 이름 | 설명 | 기본값 |
|------|------|--------|
| `WEATHERAPI_KEY` | WeatherAPI 키 (필수) | – |
| `PORT` | 서버 포트 | `3000` |

## 구조

```
.
├── server.js          # 프록시 서버 + 정적 파일 서빙
├── public/index.html  # 대시보드 (HTML + CSS + JS, SVG 차트)
├── .env.example       # 환경 변수 예시
└── package.json
```

### 서버 API

브라우저는 WeatherAPI를 직접 호출하지 않고 아래 엔드포인트만 호출합니다.

| 엔드포인트 | 설명 |
|-----------|------|
| `GET /api/weather?q=<도시>` | 현재 날씨 + 3일/시간별 예보 + AQI (WeatherAPI `forecast.json`) |
| `GET /api/search?q=<검색어>` | 도시 자동완성 (WeatherAPI `search.json`) |

- 동일한 요청은 서버에서 **60초 캐시**하여 호출 한도를 절약합니다. (실제 데이터는 약 15분 주기로 갱신)
- `q`에는 도시명, 좌표(`37.5,127.0`), `id:<location id>` 등 WeatherAPI가 지원하는 형식을 쓸 수 있습니다.

## 보안 참고

- API 키는 서버의 `.env`에만 두며 브라우저로 전달되지 않습니다.
- `.env`는 `.gitignore`에 포함되어 있습니다. 키가 노출되면 WeatherAPI 대시보드에서 재발급하세요.

## 커스터마이징

- 기본 도시: `public/index.html`의 `DEFAULT_CITIES`
- 캐시 시간: `server.js`의 `CACHE_MS`
- 예보 일수: `server.js`의 `days` (무료 플랜은 3일까지)
