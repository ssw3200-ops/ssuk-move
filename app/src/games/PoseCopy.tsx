/* 4) 동물·행동 포즈 따라 하기 — 동작 카드대로 해당 구역에서 충분히 움직이면 성공! */
import { useEffect, useRef, useState } from 'react'
import { engine, Rect, useForce, useGameFrame } from '../core/motion'
import { sound } from '../core/sound'
import { pick, shuffle } from '../core/content'
import type { GameProps } from '../core/settings'
import { Burst, GameFrame, ResultPanel, timeLimitFor } from '../components/ui'

type Zone = 'top' | 'head' | 'bottom' | 'center' | 'full' | 'sides'
// 화면 전체 기준 비율 [x0, y0, x1, y1]
const ZONES: Record<Zone, [number, number, number, number][]> = {
  top: [[0.15, 0.04, 0.85, 0.36]],
  head: [[0.33, 0.04, 0.67, 0.32]],
  bottom: [[0.15, 0.62, 0.85, 0.97]],
  center: [[0.28, 0.32, 0.72, 0.66]],
  full: [[0.08, 0.04, 0.92, 0.96]],
  sides: [[0.03, 0.22, 0.3, 0.62], [0.7, 0.22, 0.97, 0.62]],
}
const CARDS: { t: string; e: string; z: Zone; say: string }[] = [
  { t: '만세!', e: '🙌', z: 'top', say: '만세! 두 팔을 위로 번쩍!' },
  { t: '한 발 들기!', e: '🦩', z: 'bottom', say: '홍학처럼 한 발 들기!' },
  { t: '토끼 귀!', e: '🐰', z: 'head', say: '머리 위에 토끼 귀를 쫑긋쫑긋!' },
  { t: '박수 짝짝!', e: '👏', z: 'center', say: '박수 짝짝짝!' },
  { t: '개구리 점프!', e: '🐸', z: 'full', say: '개구리처럼 폴짝폴짝!' },
  { t: '비행기 날개!', e: '✈️', z: 'sides', say: '두 팔을 옆으로 쭉 펴고 비행기!' },
  { t: '반짝반짝 손!', e: '✨', z: 'top', say: '머리 위에서 반짝반짝!' },
  { t: '펭귄 걸음!', e: '🐧', z: 'bottom', say: '펭귄처럼 뒤뚱뒤뚱 걸어요!' },
  { t: '문어 흔들흔들!', e: '🐙', z: 'full', say: '문어처럼 온몸을 흔들흔들!' },
  { t: '기린처럼 쭉!', e: '🦒', z: 'top', say: '기린처럼 손을 위로 쭉!' },
  { t: '곰돌이 배 두드리기!', e: '🐻', z: 'center', say: '곰돌이처럼 배를 통통!' },
]
const PRAISE = ['최고야!', '멋져요!', '우와, 대단해!', '잘했어요!', '완벽해!']

export default function PoseCopy({ settings, onHome, onRetry }: GameProps) {
  const d = settings.difficulty
  const count = d === 'easy' ? 6 : 8
  const need = d === 'easy' ? 0.75 : d === 'normal' ? 1 : 1.35 // 모아야 하는 움직임 양
  const stageRef = useRef<HTMLDivElement>(null)
  const force = useForce()
  const s = useRef({ deck: shuffle(CARDS).slice(0, count), i: -1, p: 0, t: 0, stars: 0, phase: 'go' as 'go' | 'ok' | 'skip' | 'done', wait: 0, praise: '', time: timeLimitFor(settings.timer, 100), burst: 0 }).current
  const [, setDone] = useState(false)

  const next = () => {
    s.i++
    if (s.i >= s.deck.length) { s.phase = 'done'; setDone(true); return }
    s.p = 0
    s.t = 0
    s.phase = 'go'
    sound.say(s.deck[s.i].say)
  }
  useEffect(next, [])

  useGameFrame((dt) => {
    if (s.phase === 'done') return
    if (s.time != null) {
      s.time -= dt
      if (s.time <= 0) { s.phase = 'done'; setDone(true); return }
    }
    if (s.phase === 'go') {
      s.t += dt
      const c = s.deck[s.i]
      const W = innerWidth, H = innerHeight
      const acts = ZONES[c.z].map(([x0, y0, x1, y1]) => engine.activity({ left: x0 * W, top: y0 * H, width: (x1 - x0) * W, height: (y1 - y0) * H } as Rect))
      const act = c.z === 'sides' ? Math.min(...acts) * 0.6 + (acts[0] + acts[1]) * 0.2 : acts[0]
      if (s.t > 0.8) s.p += Math.max(0, act - engine.onLevel * 0.6) * 3 * dt
      if (s.p >= need) {
        s.stars++
        s.praise = pick(PRAISE)
        s.phase = 'ok'
        s.wait = 1.8
        s.burst++
        sound.fanfare()
        sound.say(s.praise)
      } else if (s.t > 9) {
        s.phase = 'skip'
        s.wait = 1.4
        s.praise = '괜찮아요, 다음 동작!'
        sound.hint()
      }
    } else {
      s.wait -= dt
      if (s.wait <= 0) next()
    }
    force()
  })

  const c = s.deck[Math.max(0, s.i)]
  const ring = Math.min(1, s.p / need)
  return (
    <>
      {s.phase === 'go' && ZONES[c.z].map(([x0, y0, x1, y1], k) => (
        <div key={k} className="zone" style={{ left: x0 * 100 + 'vw', top: y0 * 100 + 'dvh', width: (x1 - x0) * 100 + 'vw', height: (y1 - y0) * 100 + 'dvh' }} />
      ))}
      <GameFrame title="포즈 따라 하기" emoji="🙆" stars={s.stars} goal={count} time={s.time} stageRef={stageRef}
        prompt={<><span className="pe">{c.e}</span><span className="pt">{c.say}</span></>}>
        <div className={`posecard ${s.phase}`} onPointerDown={() => { if (s.phase === 'go') s.p = need }}>
          <svg className="pring" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="46" className="bg" />
            <circle cx="50" cy="50" r="46" className="fg" style={{ strokeDashoffset: 289 * (1 - ring) }} />
          </svg>
          <div className="pc-e">{c.e}</div>
          <div className="pc-t">{c.t}</div>
        </div>
        {s.phase !== 'go' && <div className={`praise ${s.phase}`}>{s.praise}</div>}
        <div className="pose-n">{Math.min(s.i + 1, count)} / {count}</div>
        <Burst x="50%" y="45%" k={s.burst} />
      </GameFrame>
      {s.phase === 'done' && <ResultPanel title="포즈 따라 하기" stars={s.stars} goal={count} onRetry={onRetry} onHome={onHome} />}
    </>
  )
}
