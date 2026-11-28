# 문턱

스테이지마다 규칙이 하나씩 비틀리는 2D 픽셀 점프맵 게임입니다. 끝에는 항상 문이 하나 있고, 거기까지 가는 방법이 매번 다릅니다.

**플레이:** https://lhc6835-hue.github.io/door/

## 조작

| | 키보드 | 모바일 |
|---|---|---|
| 이동 | ← → / A D | 왼쪽 아래 이동 패드 |
| 점프 | Space / Z / ↑ (누르는 길이로 높이 조절) | 오른쪽 아래 점프 버튼 |
| 마지막 등불에서 다시 | R | 오른쪽 위 ↻ |
| 일시정지 | Esc / P | 오른쪽 위 ❚❚ |
| 소리 켜기/끄기 | M | 일시정지 메뉴 |

## 스테이지

**1장 정원**

| # | 이름 | 규칙 |
|---|---|---|
| 1 | 셋 | 점프 3번 제한. 깃털을 먹으면 +1 |
| 2 | 한 번 더 | 더블 점프 |
| 3 | 무궁화 | 허수아비가 돌아볼 때 움직이면 실패 |
| 4 | 조심 | 밟으면 무너지는 발판 |
| 5 | 반대 | 좌우 조작 반전 |
| 6 | 바람 | 맞바람. 벽 뒤에서 피함 |
| 7 | 위 | 패드를 밟으면 중력이 뒤집힘 |
| 8 | 거기 | 보이지 않는 발판 |
| 9 | 등 | 제트팩 |
| 10 | 윙윙 | 벌떼 추격 |

**2장 사무실**

| # | 이름 | 규칙 |
|---|---|---|
| 11 | 출근길 | 무빙워크 |
| 12 | 복사 | 점프할 때마다 남는 복사본을 밟고 올라감 |
| 13 | 엘리베이터 | 움직이는 발판 |
| 14 | 정전 | 주기적으로 불이 꺼짐 |
| 15 | 지각 | 멈출 수 없음 |
| 16 | 결재 | 점프할 때마다 파란/빨간 블록이 바뀜 |
| 17 | 환기구 | 벽 점프 |
| 18 | 에어컨 | 송풍구 바람을 타고 떠오름 |
| 19 | 야근 | 내가 움직일 때만 시간이 흐름 |
| 20 | 퇴근 | 등불마다 제한 시간 |

## 구조

```
index.html        빌드된 게임 (파일 하나, 폰트와 사운드 포함)
src/              게임 코드. 파일 이름 순서대로 이어 붙여 빌드
  00_core.js        공통 도구
  01_input.js       키보드, 게임패드, 마우스
  01b_touch.js      모바일 터치 조작
  02_audio.js       효과음, 배경음악
  03_man.js         주인공 스프라이트와 애니메이션
  04_garden.js      1장 아트 (타일, 배경, 소품)
  04b_office.js     2장 아트
  05_fx.js          파티클
  06_world.js       맵, 충돌, 플레이어 물리
  07_rules.js       스테이지 규칙
  08_levels.js      스테이지 맵
  09_game.js        게임 진행, 화면 그리기
  10_ui.js          HUD, 메뉴
  11_main.js        시작과 메인 루프
vendor/           폰트(Galmuri), 사운드(mp3)
tools/            빌드와 테스트 도구
```

그래픽은 이미지 파일 없이 전부 코드로 그립니다.

## 빌드

Node 18 이상이 필요합니다.

```bash
node tools/build.mjs
```

`index.html`과 `dist/index.html`이 만들어집니다.

## 테스트 도구

Playwright(Chromium)를 씁니다. 모두 `dist/index.html`을 대상으로 돌아갑니다.

- `tools/solver.js 11,12,13`: 실제 게임 물리로 입력 조합을 탐색해서 문까지 가는 길을 찾습니다. 스테이지를 깰 수 있는지 확인하는 용도입니다.
- `tools/bot.js`, `tools/bot2.js`: 단순 자동 플레이 봇입니다.
- `tools/trace.js <stage> "<입력 함수>"`: 정해진 입력으로 움직여 보고 위치를 기록합니다.
- `tools/mobile.js <폴더>`: 휴대폰 화면 크기로 터치 조작을 확인합니다.

## 사용한 에셋

- 폰트: [Galmuri](https://github.com/quiple/galmuri), SIL Open Font License 1.1 (`vendor/GALMURI-OFL.md`)
- 사운드: 전부 OpenGameArt의 CC0 에셋입니다 (`vendor/audio/CREDITS.txt`)
  - Flowerbed Fields [Loop], Zane Little Music
  - Happy Adventure (Loop), TinyWorlds
  - Elevator Music, Pro Sensory
  - 512 Sound Effects (8-bit style), Juhani Junkala
