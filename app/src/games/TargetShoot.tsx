/* 3) 색깔·도형 과녁 맞추기 — 말한 색깔/도형의 과녁 앞에서 손을 흔들어 맞혀요 */
import { useEffect, useRef, useState } from 'react'
import { Charger, engine, stageRect, useForce, useGameFrame } from '../core/motion'
import { sound } from '../core/sound'
import { Item, makeTargetRound, TargetRound } from '../core/content'
import type { GameProps } from '../core/settings'
import { Burst, GameFrame, ResultPanel, Shape, timeLimitFor } from '../components/ui'

type T = { item: Item; ch: Charger; x: number; y: number; wig: number; hit: number }

export default function TargetShoot({ settings, onHome, onRetry }: GameProps) {
  const d = settings.difficulty
  const goal = 10
  const stageRef = useRef<HTMLDivElement>(null)
  const force = useForce()
  const s = useRef({ round: null as TargetRound | null, ts: [] as T[], stars: 0, phase: 'play' as 'play' | 'between' | 'done', wait: 0, hint: 0, t: 0, time: timeLimitFor(settings.timer, 90), burst: 0, bx: '50%', by: '50%', srH: 400, srW: 800 }).current
  const [, setDone] = useState(false)

  const layout = (n: number): [number, number][] => {
    if (n <= 4) return Array.from({ length: n }, (_, i) => [(i + 0.5) / n, 0.55] as [number, number])
    return [[0.2, 0.3], [0.5, 0.3], [0.8, 0.3], [0.2, 0.76], [0.5, 0.76], [0.8, 0.76]]
  }
  const newRound = () => {
    const r = makeTargetRound(d)
    s.round = r
    const pos = layout(r.targets.length)
    s.ts = r.targets.map((item, i) => ({ item, ch: new Charger(1.0), x: pos[i][0], y: pos[i][1], wig: 0, hit: 0 }))
    s.phase = 'play'
    sound.say(r.speak)
  }
  useEffect(newRound, [])

  // 과녁 지름(무대 높이 비율) — 가로 폭이 좁으면(16:10 태블릿 등) 칸 너비에 맞춰 줄임
  const size = () => {
    const n = s.ts.length, cols = n > 4 ? 3 : Math.max(1, n)
    const byH = n > 4 ? 0.4 : 0.6
    const byW = ((s.srW / cols) * 0.82) / s.srH
    return Math.min(byH, byW)
  }

  const shoot = (t: T) => {
    if (s.phase !== 'play') return
    if (t.item.id === s.round!.answer.id) {
      t.hit = 1
      s.stars++
      sound.pop()
      sound.correct()
      s.burst++
      s.bx = t.x * 100 + '%'
      s.by = t.y * 100 + '%'
      s.phase = 'between'
      s.wait = 1.1
    } else {
      t.wig = 0.7
      t.ch.cool = 1.1
      sound.hint()
      s.hint = 1.8
    }
  }

  useGameFrame((dt) => {
    if (s.phase === 'done' || !stageRef.current) return
    const sr = stageRef.current.getBoundingClientRect()
    s.srH = sr.height
    s.srW = sr.width
    s.t += dt
    if (s.time != null) {
      s.time -= dt
      if (s.time <= 0) { s.phase = 'done'; setDone(true); return }
    }
    s.hint = Math.max(0, s.hint - dt)
    const D = size()
    s.ts.forEach((t, i) => {
      t.wig = Math.max(0, t.wig - dt)
      const dx = d === 'hard' ? Math.sin(s.t * 0.7 + i * 1.7) * 0.035 : 0
      const cx = t.x + dx
      ;(t as any).cx = cx
      if (s.phase === 'play' && t.ch.step(engine.activity(stageRect(sr, cx, t.y, (D * sr.height) / sr.width, D)), dt, 0.5)) shoot(t)
    })
    if (s.phase === 'between') {
      s.wait -= dt
      if (s.wait <= 0) {
        if (s.stars >= goal) { s.phase = 'done'; setDone(true); return }
        newRound()
      }
    }
    force()
  })

  const r = s.round
  const D = size() * s.srH
  return (
    <>
      <GameFrame title="과녁 맞추기" emoji="🎯" stars={s.stars} goal={goal} time={s.time} stageRef={stageRef}
        prompt={r && (<>
          <span className="pi">{r.by === 'color' ? <div className="swatch" style={{ width: innerHeight * 0.075, height: innerHeight * 0.075, background: r.answer.color }} /> : <Shape k={r.answer.shape!} color={r.by === 'both' ? r.answer.color! : '#94A3B8'} size={innerHeight * 0.08 + 'px'} />}</span>
          <span className="pt">{r.speak}</span>
        </>)}>
        {s.ts.map((t, i) => {
          const isAns = r && t.item.id === r.answer.id
          return (
            <div key={i} className={`target ${t.wig > 0 ? 'wig' : ''} ${t.hit ? 'hit' : ''} ${s.hint > 0 && isAns ? 'hintglow' : ''} ${t.ch.hot ? 'hot' : ''}`}
              style={{ left: ((t as any).cx ?? t.x) * 100 + '%', top: t.y * 100 + '%', width: D, height: D, ['--g' as any]: t.ch.v }}
              onPointerDown={() => shoot(t)}>
              <div className="ring r1" /><div className="ring r2" /><div className="ring r3" />
              <div className="tshape"><Shape k={t.item.shape!} color={t.item.color!} size={D * 0.5 + 'px'} /></div>
              <div className="tgauge" />
              {t.hit ? <div className="arrow">🎯</div> : null}
            </div>
          )
        })}
        <Burst x={s.bx} y={s.by} k={s.burst} />
      </GameFrame>
      {s.phase === 'done' && <ResultPanel title="과녁 맞추기" stars={s.stars} goal={goal} onRetry={onRetry} onHome={onHome} />}
    </>
  )
}
