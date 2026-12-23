/* 1) 숫자·한글 방울 팡팡 — 떠오르는 방울 중 정답 방울 앞에서 손을 흔들면 팡! */
import { useEffect, useRef, useState } from 'react'
import { Charger, engine, stageRect, useForce, useGameFrame } from '../core/motion'
import { sound } from '../core/sound'
import { Item, makeQuestion, Question, rnd, shuffle } from '../core/content'
import type { GameProps } from '../core/settings'
import { Burst, GameFrame, ItemView, ResultPanel, timeLimitFor } from '../components/ui'

type B = { id: number; item: Item; x: number; y: number; vy: number; ph: number; ch: Charger; st: 'live' | 'pop' | 'leave'; t: number; wig: number }
let uid = 0

export default function BubblePop({ settings, onHome, onRetry }: GameProps) {
  const d = settings.difficulty
  const N = d === 'easy' ? 4 : d === 'normal' ? 5 : 7
  const speed = d === 'easy' ? 0.05 : d === 'normal' ? 0.07 : 0.095
  const goal = d === 'easy' ? 8 : d === 'normal' ? 10 : 12
  const R = 0.13 // 방울 반지름(무대 높이 비율)
  const stageRef = useRef<HTMLDivElement>(null)
  const force = useForce()
  const s = useRef({ bubbles: [] as B[], q: null as Question | null, stars: 0, time: timeLimitFor(settings.timer, 90), phase: 'play' as 'play' | 'between' | 'done', wait: 0, hint: 0, burst: 0, bx: '50%', by: '50%', srH: 400 }).current
  const [, setDone] = useState(false)

  const wave = () => {
    const q = makeQuestion(settings.topic, d, N)
    s.q = q
    const cols = shuffle(Array.from({ length: N }, (_, i) => i))
    s.bubbles = q.choices.map((item, i) => ({ id: ++uid, item, x: (cols[i] + 0.5) / N + rnd(-0.02, 0.02), y: 0.95 + i * 0.09 + rnd(0, 0.08), vy: speed * rnd(0.85, 1.15), ph: rnd(0, 6), ch: new Charger(1.0), st: 'live', t: 0, wig: 0 }))
    s.phase = 'play'
    sound.say(q.speak)
  }
  useEffect(wave, [])

  const hit = (b: B) => {
    if (s.phase !== 'play' || b.st !== 'live') return
    if (b.item.id === s.q!.answer.id) {
      b.st = 'pop'
      b.t = 0
      s.stars++
      sound.pop()
      sound.correct()
      s.burst++
      s.bx = b.x * 100 + '%'
      s.by = b.y * 100 + '%'
      s.phase = 'between'
      s.wait = 1.1
      s.bubbles.forEach((o) => o !== b && (o.st = 'leave'))
    } else {
      b.wig = 0.7
      b.ch.cool = 1.1
      sound.hint()
      s.hint = 1.8 // 정답 방울을 살짝 반짝
    }
  }

  useGameFrame((dt) => {
    if (s.phase === 'done' || !stageRef.current) return
    const sr = stageRef.current.getBoundingClientRect()
    s.srH = sr.height
    if (s.time != null) {
      s.time -= dt
      if (s.time <= 0) { s.phase = 'done'; setDone(true); return }
    }
    s.hint = Math.max(0, s.hint - dt)
    for (const b of s.bubbles) {
      b.ph += dt
      b.wig = Math.max(0, b.wig - dt)
      if (b.st !== 'live') { b.t += dt; continue }
      b.y -= b.vy * dt
      if (b.y < -0.2) b.y = 1.2 // 위로 다 올라가면 아래에서 다시
      const rw = (R * 2 * sr.height) / sr.width
      const xx = b.x + Math.sin(b.ph * 1.3) * 0.01
      if (s.phase === 'play' && b.y < 0.92 && b.ch.step(engine.activity(stageRect(sr, xx, b.y, rw, R * 2)), dt, 0.45)) hit(b)
    }
    if (s.phase === 'between') {
      s.wait -= dt
      if (s.wait <= 0) {
        if (s.stars >= goal) { s.phase = 'done'; setDone(true); return }
        wave()
      }
    }
    force()
  })

  const dpx = R * 2 * s.srH
  const q = s.q
  return (
    <>
      <GameFrame title="방울 팡팡" emoji="🫧" stars={s.stars} goal={goal} time={s.time} stageRef={stageRef}
        prompt={q && (<>{q.promptItem && <span className="pi"><ItemView item={q.promptItem} size={innerHeight * 0.08} /></span>}<span className="pt">{q.promptItem?.kind === 'pic' ? '그림에 맞는 낱말을 팡!' : q.speak.replace('찾아요', '찾아 팡!')}</span></>)}>
        {s.bubbles.map((b) => {
          const isAns = q && b.item.id === q.answer.id
          return (
            <div key={b.id} className={`bubble ${b.st} ${b.wig > 0 ? 'wig' : ''} ${s.hint > 0 && isAns ? 'hintglow' : ''} ${b.ch.hot ? 'hot' : ''}`}
              style={{ left: (b.x + Math.sin(b.ph * 1.3) * 0.01) * 100 + '%', top: b.y * 100 + '%', width: dpx, height: dpx }}
              onPointerDown={() => hit(b)}>
              <div className="bfill" style={{ ['--g' as any]: b.ch.v }} />
              <ItemView item={b.item} size={dpx * 0.56} />
            </div>
          )
        })}
        <Burst x={s.bx} y={s.by} k={s.burst} />
      </GameFrame>
      {s.phase === 'done' && <ResultPanel title="방울 팡팡" stars={s.stars} goal={goal} onRetry={onRetry} onHome={onHome} />}
    </>
  )
}
