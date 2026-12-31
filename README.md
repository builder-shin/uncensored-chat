# Uncensored Chat

OpenUncensored API로 대화하는 개인용 안드로이드 앱. 설계는 [설계 문서](docs/design.md)에 있다.

| 명령 | 하는 일 |
|---|---|
| `pnpm install` | 의존성 설치 |
| `pnpm test`, `pnpm typecheck` | 테스트, 타입 검사 |
| `pnpm release` | 서명된 `dist/uncensored-chat-<버전>.apk` 빌드 |
| `pnpm release --test` | 가짜 서버에 붙는 `dist/uncensored-chat-TEST.apk` 빌드(에뮬레이터 전용, 실제 앱과 따로 설치됨) |
| `node scripts/fake-server.mjs` | 가짜 서버 실행. 키는 `ou-test` |

## 새 버전 내기

1. `package.json`의 `version`과 `app.config.ts`의 `versionCode`를 올린다.
2. `pnpm release`로 빌드해 기존 앱 위에 설치한다. 대화와 키는 그대로 남는다.

## 서명 키

`~/.android-keys/uncensored-chat/`에 있다. 저장소에는 넣지 않는다. 이 폴더를 잃으면 덮어 설치할 수 없어
앱을 지우고 다시 깔아야 하고, 대화 기록도 사라진다. 폴더 전체를 다른 곳에 백업해 둔다.
