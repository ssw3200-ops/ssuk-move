/* 5) 순서 기억하기 — 동물 패드가 반짝인 순서대로 손을 흔들어 따라 해요 */
import { useEffect, useRef, useState } from 'react'
import { Charger, engine, stageRect, useForce, useGameFrame } from '../core/motion'
import { sound } from '../core/sound'
import type { GameProps } from '../core/settings'
import { Burst, GameFrame, ResultPanel, timeLimitFor } from '../components/ui'

const PADS = [
  { e: '🐶', c: '#EF4444', n: '강아지', x: 0.15, y: 0.26 },
  { e: '🐱', c: '#3B82F6', n: '고양이', x: 0.85, y: 0.26 },
  { e: '🐰', c: '#22C55E', n: '토끼', x: 0.15, y: 0.76 },
  { e: '🐻', c: '#F59E0B', n: '곰', x: 0.85, y: 0.76 },
]
const PW = 0.25, PH = 0.44 // 패드 크기(무대 비율) — 가운데는 아이 몸이 있는 자리라 비워 둠

export default function SimonSays({ settings, onHome, onRetry }: GameProps) {
  const d = settings.difficulty
  const startLen = d === 'easy' ? 2 : d === 'normal' ? 3 : 4
  const gap = d === 'easy' ? 0.95 : d === 'normal' ? 0.75 : 0.58
  const maxLen = 9
  const stageRef = useRef<HTMLDivElement>(null)
  const force = useForce()
  const s = useRef({ seq: [] as number[], len: startLen, phase: 'intro' as 'intro' | 'show' | 'input' | 'good' | 'oops' | 'done', t: 0, si: 0, i: 0, lit: -1, litT: 0, hint: -1, miss: 0, stars: 0, best: 0, ch: PADS.map(() => new Charger(0.9)), time: timeLimitFor(settings.timer, 150), burst: 0 }).current
  const [, setDone] = useState(false)

  const show = (fresh: boolean) => {
    if (fresh) s.seq = Array.from({ length: s.len }, () => Math.floor(Math.random() * 4))
    s.phase = 'show'
    s.t = 0
    s.si = 0
    s.hint = -1
  }
  useEffect(() => { sound.say('동물이 반짝이는 순서를 잘 봐요!') }, [])
  const flash = (i: number) => { s.lit = i; s.litT = 0.42; sound.pad(i) }
  const end = () => { s.phase = 'done'; setDone(true) }

  const press = (i: number) => {
    if (s.phase !== 'input') return
    flash(i)
    if (s.seq[s.i] === i) {
      s.i++
      if (s.i >= s.seq.length) {
        s.stars++
        s.best = s.len
        s.burst++
        sound.correct()
        sound.say('기억력 최고!')
        s.phase = 'good'
        s.t = 0
        s.len++
      }
    } else {
      s.miss++
      sound.hint()
      s.hint = s.seq[s.i] // 정답 패드를 살짝 강조
      s.phase = 'oops'
      s.t = 0
      sound.say(s.miss >= 3 ? '잘했어요!' : '괜찮아요, 한 번 더 보여줄게요')
    }
  }

  useGameFrame((dt) => {
    if (s.phase === 'done' || !stageRef.current) return
    const sr = stageRef.current.getBoundingClientRect()
    if (s.time != null) {
      s.time -= dt
      if (s.time <= 0) return end()
    }
    s.t += dt
    s.litT -= dt
    if (s.litT <= 0) s.lit = -1
    if (s.phase === 'intro' && s.t > 1.6) show(true)
    else if (s.phase === 'show') {
      if (s.si < s.seq.length && s.t >= 0.5 + s.si * gap) { flash(s.seq[s.si]); s.si++ }
      if (s.si >= s.seq.length && s.t >= 0.5 + s.seq.length * gap) {
        s.phase = 'input'
        s.i = 0
        s.ch.forEach((c) => { c.v = 0; c.cool = 0.4 })
      }
    } else if (s.phase === 'input') {
      PADS.forEach((p, i) => {
        if (s.ch[i].step(engine.activity(stageRect(sr, p.x, p.y, PW, PH)), dt, 0.45)) press(i)
      })
    } else if (s.phase === 'good' && s.t > 1.3) {
      if (s.len > maxLen) return end()
      show(true)
    } else if (s.phase === 'oops' && s.t > 1.6) {
      if (s.miss >= 3) return end()
      show(false)
    }
    force()
  })

  const label = s.phase === 'show' || s.phase === 'intro' ? '잘 봐요 👀' : s.phase === 'input' ? `따라 해요 ✋ ${s.i}/${s.seq.length}` : s.phase === 'good' ? '기억력 최고! 🌟' : '정답은 반짝이는 친구 💡'
  return (
    <>
      <GameFrame title="순서 기억하기" emoji="🧠" stars={s.stars} time={s.time} stageRef={stageRef}
        prompt={<><span className="pt">{label}</span><span className="dots">{s.seq.map((_, k) => <i key={k} className={s.phase === 'input' && k < s.i ? 'on' : ''} />)}</span></>}>
        {PADS.map((p, i) => (
          <div key={i} className={`pad ${s.lit === i ? 'lit' : ''} ${s.hint === i ? 'hintglow' : ''} ${s.phase === 'input' ? 'ready' : ''} ${s.ch[i].hot && s.phase === 'input' ? 'hot' : ''}`}
            style={{ left: p.x * 100 + '%', top: p.y * 100 + '%', width: PW * 100 + '%', height: PH * 100 + '%', ['--c' as any]: p.c, ['--g' as any]: s.ch[i].v }}
            onPointerDown={() => press(i)}>
            <span className="pad-e">{p.e}</span>
            <span className="pad-n">{p.n}</span>
            <div className="gauge"><i /></div>
          </div>
        ))}
        <div className="simon-mid">
          <div className="sm-big">{s.len}</div>
          <div>개 기억하기</div>
          <div className="sm-life">{'💙'.repeat(Math.max(0, 3 - s.miss))}{'🤍'.repeat(Math.min(3, s.miss))}</div>
        </div>
        <Burst x="50%" y="45%" k={s.burst} />
      </GameFrame>
      {s.phase === 'done' && <ResultPanel title="순서 기억하기" stars={s.stars} goal={Math.max(3, maxLen - startLen + 1 - 2)} extra={s.best ? `최고 ${s.best}개 기억` : ''} onRetry={onRetry} onHome={onHome} />}
    </>
  )
}
