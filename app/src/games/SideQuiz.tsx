/* 2) 좌우 몸 이동 퀴즈 — 정답 쪽으로 몸을 옮겨 움직이면 게이지가 차요 (양자택일 / OX) */
import { useEffect, useRef, useState } from 'react'
import { engine, stageRect, useForce, useGameFrame } from '../core/motion'
import { sound } from '../core/sound'
import { makeSideQ, SideChoice, SideQ } from '../core/content'
import type { GameProps } from '../core/settings'
import { Burst, GameFrame, ItemView, ResultPanel, timeLimitFor } from '../components/ui'

const TOTAL = 10
const FILL = 1.5 // 게이지 다 채우는 데 걸리는 시간(초)

function Choice({ c, size }: { c: SideChoice; size: number }) {
  if (c.kind === 'ox') return <span className={`ox ${c.o ? 'o' : 'x'}`} style={{ fontSize: size }}>{c.o ? 'O' : 'X'}</span>
  if (c.kind === 'count') return <span style={{ fontSize: size * 0.3 }}>{c.emoji.repeat(c.n)}</span>
  return <ItemView item={c.item} size={size} />
}

export default function SideQuiz({ settings, onHome, onRetry }: GameProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const force = useForce()
  const s = useRef({ q: null as SideQ | null, n: 0, stars: 0, gL: 0, gR: 0, hotL: false, hotR: false, phase: 'ask' as 'ask' | 'fb' | 'done', wait: 0, pick: '' as '' | 'L' | 'R', ignore: 0, time: timeLimitFor(settings.timer, 120), burst: 0, bx: '25%', srH: 400 }).current
  const [, setDone] = useState(false)

  const next = () => {
    if (s.n >= TOTAL) { s.phase = 'done'; setDone(true); return }
    s.n++
    s.q = makeSideQ(settings.topic, settings.difficulty)
    s.gL = s.gR = 0
    s.pick = ''
    s.phase = 'ask'
    s.ignore = 0.8
    sound.say(s.q.speak)
  }
  useEffect(next, [])

  const choose = (side: 'L' | 'R') => {
    if (s.phase !== 'ask') return
    s.pick = side
    s.phase = 'fb'
    s.wait = 1.9
    if (side === s.q!.correct) {
      s.stars++
      sound.correct()
      sound.say('정답!')
      s.burst++
      s.bx = side === 'L' ? '21%' : '79%'
    } else {
      sound.hint()
      sound.say('괜찮아요, 정답은 이쪽이에요')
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
    if (s.phase === 'ask') {
      s.ignore -= dt
      const aL = engine.activity(stageRect(sr, 0.21, 0.5, 0.38, 1))
      const aR = engine.activity(stageRect(sr, 0.79, 0.5, 0.38, 1))
      s.hotL = aL > engine.onLevel
      s.hotR = aR > engine.onLevel
      if (s.ignore <= 0) {
        s.gL = Math.max(0, Math.min(1, s.gL + (s.hotL ? dt / FILL : -dt / 1.2)))
        s.gR = Math.max(0, Math.min(1, s.gR + (s.hotR ? dt / FILL : -dt / 1.2)))
        if (s.gL >= 1 && s.gL >= s.gR) choose('L')
        else if (s.gR >= 1) choose('R')
      }
    } else if (s.phase === 'fb') {
      s.wait -= dt
      if (s.wait <= 0) next()
    }
    force()
  })

  const q = s.q
  const size = s.srH * 0.42
  const cls = (side: 'L' | 'R') => {
    if (s.phase !== 'fb') return (side === 'L' ? s.hotL : s.hotR) ? 'hot' : ''
    if (side === q!.correct) return s.pick === side ? 'right' : 'hintglow'
    return s.pick === side ? 'soft' : 'dim'
  }
  return (
    <>
      <GameFrame title="좌우 퀴즈" emoji="↔️" stars={s.stars} goal={TOTAL} time={s.time} stageRef={stageRef}
        prompt={q && (<>
          {q.promptItem && <span className="pi"><ItemView item={q.promptItem} size={innerHeight * 0.08} /></span>}
          {q.promptEmoji && <span className="pe">{q.promptEmoji}</span>}
          <span className="pt">{q.prompt}</span>
        </>)}>
        {q && (['L', 'R'] as const).map((side) => (
          <div key={side} className={`side ${side} ${cls(side)}`} onPointerDown={() => choose(side)}>
            <div className="side-in"><Choice c={side === 'L' ? q.left : q.right} size={size} /></div>
            <div className="sgauge"><i style={{ height: (side === 'L' ? s.gL : s.gR) * 100 + '%' }} /></div>
            {s.phase === 'fb' && side === q.correct && <div className="badge">{s.pick === side ? '정답! ⭐' : '정답은 여기 💡'}</div>}
          </div>
        ))}
        <div className="center-guide">
          <div className="cg-e">🧍</div>
          <div>정답 쪽으로<br />이동해서 움직여요!</div>
          <div className="cg-n">{s.n}/{TOTAL}</div>
        </div>
        <Burst x={s.bx} y="45%" k={s.burst} />
      </GameFrame>
      {s.phase === 'done' && <ResultPanel title="좌우 퀴즈" stars={s.stars} goal={TOTAL} onRetry={onRetry} onHome={onHome} />}
    </>
  )
}
