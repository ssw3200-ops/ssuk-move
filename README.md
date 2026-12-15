# 🌱 쑥쑥 무브 2.0 — Wii 스타일 동작 인식 교육 게임

갤럭시 탭 전면 카메라로 아이의 움직임(프레임 차분)을 인식하는 TV 미러링용 미니게임 모음.

- 주소: https://ssw3200-ops.github.io/ssuk-move/
- 예전 버전(게임 20종): https://ssw3200-ops.github.io/ssuk-move/classic/

## 미니게임 6종 (`app/src/games/`)
| 채널 | 파일 | 내용 |
|---|---|---|
| 🫧 방울 팡팡 | BubblePop.tsx | 숫자·한글·색·도형 방울 중 정답 방울 앞에서 손 흔들기 |
| ↔️ 좌우 퀴즈 | SideQuiz.tsx | 양자택일/OX, 정답 쪽으로 이동해 움직이면 게이지 충전 |
| 🎯 과녁 맞추기 | TargetShoot.tsx | 색깔·도형 과녁 맞히기 |
| 🙆 포즈 따라 하기 | PoseCopy.tsx | 동작 카드 + 구역별 움직임 감지 |
| 🧠 순서 기억하기 | SimonSays.tsx | 동물 패드 순서 기억 |
| 🥁 리듬 흔들기 | RhythmWave.tsx | 비트에 맞춰 링에서 손 흔들기, 콤보 |

새 게임 추가: `app/src/games/`에 컴포넌트(`GameProps`)를 만들고 `registry.ts`에 한 줄 추가.

## 구조
- `app/src/core/motion.ts` — 프레임 차분 엔진(임계값·조명 변화 무시·쿨다운), object-fit: cover + 거울 모드 좌표 변환
- `app/src/core/sound.ts` — Web Audio 효과음(오답은 부드러운 힌트음), 음성 안내
- `app/src/core/content.ts` — 주제(숫자/한글/색깔·도형/혼합) × 난이도별 문제 생성
- `app/src/components/` — 홈 채널 카드(MotionButton), 하단 독, 부모 설정, 결과 화면

## 빌드 & 배포
```bash
cd app
./deploy.sh        # npm install → vite build → 결과물을 저장소 루트로 복사
cd ..
git add -A && git commit -m "배포" && git push
```
GitHub Pages 설정: Settings → Pages → Branch `main` / `(root)`. `vite.config.ts`의 `base: './'`로 서브패스에서도 경로가 안 깨집니다.
