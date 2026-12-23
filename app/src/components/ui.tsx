import { ReactNode, useEffect, useRef, useState } from 'react'
import { Charger, engine, useFrame } from '../core/motion'
import { sound } from '../core/sound'
import type { Item, ShapeKey } from '../core/content'

/* ---------- 도형 SVG ---------- */
const STAR = Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 19 : 44
  return `${50 + Math.cos(a) * r},${52 + Math.sin(a) * r}`
}).join(' ')
export function Shape({ k, color, size = '100%' }: { k: ShapeKey; color: string; size?: string }) {
  const p = { fill: color, stroke: 'rgba(0,0,0,.12)', strokeWidth: 3 }
  return (
    <svg viewBox="0 0 100 100" style={{ width: size, height: size, display: 'block', filter: 'drop-shadow(0 4px 6px rgba(0,0,0,.18))' }}>
      {k === 'circle' && <circle cx="50" cy="50" r="40" {...p} />}
      {k === 'tri' && <polygon points="50,9 93,86 7,86" {...p} strokeLinejoin="round" />}
      {k === 'square' && <rect x="13" y="13" width="74" height="74" rx="9" {...p} />}
      {k === 'star' && <polygon points={STAR} {...p} strokeLinejoin="round" />}
      {k === 'heart' && <path d="M50 88 C10 62 4 38 18 24 C30 12 46 18 50 32 C54 18 70 12 82 24 C96 38 90 62 50 88Z" {...p} />}
      {k === 'diamond' && <polygon points="50,6 90,50 50,94 10,50" {...p} strokeLinejoin="round" />}
    </svg>
  )
}

/** 문제 아이템(숫자·글자·낱말·그림·색·도형) 보여 주기 */
export function ItemView({ item, size }: { item: Item; size: number }) {
  if (item.kind === 'color') return <div className="swatch" style={{ width: size, height: size, background: item.color }} />
  if (item.kind === 'shape' || item.kind === 'combo') return <Shape k={item.shape!} color={item.color!} size={size + 'px'} />
  if (item.kind === 'pic') return <span style={{ fontSize: size * 0.9, lineHeight: 1 }}>{item.emoji}</span>
  const t = item.text || item.name
  const fs = t.length >= 3 ? size * 0.42 : t.length === 2 ? size * 0.58 : size * 0.8
  return <span className="itxt" style={{ fontSize: fs }}>{t}</span>
}

/* ---------- 손 움직임/포인터로 누르는 버튼 (게이지 충전) ---------- */
export function MotionButton(props: { onActivate: () => void; fill?: number; className?: string; children: ReactNode; disabled?: boolean; cameraTarget?: string; pressed?: boolean; style?: any }) {
  const { onActivate, fill = 1.6, className = '', children, disabled, cameraTarget, pressed, style } = props
  const ref = useRef<HTMLDivElement>(null)
  const ch = useRef(new Charger(1.2))
  const [g, setG] = useState(0)
  const [hot, setHot] = useState(false)
  useFrame((dt) => {
    if (!ref.current) return
    if (disabled) {
      ch.current.v = 0
      ch.current.hot = false
      setG(0)
      setHot(false)
      return
    }
    const target = cameraTarget ? ref.current.querySelector(cameraTarget) : ref.current
    if (!target) return
    const rect = target.getBoundingClientRect()
    const activity = cameraTarget ? engine.camActivity(rect) : engine.activity(rect)
    const fire = ch.current.step(activity, dt, fill)
    const nv = Math.round(ch.current.v * 40) / 40
    if (nv !== g) setG(nv)
    if (ch.current.hot !== hot) {
      if (ch.current.hot) sound.hover()
      setHot(ch.current.hot)
    }
    if (fire) {
      sound.select()
      onActivate()
    }
  })
  return (
    <div ref={ref} role="button" tabIndex={disabled ? -1 : 0} aria-disabled={disabled || undefined} aria-pressed={pressed}
      onKeyDown={(event) => {
        if (!disabled && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault()
          if (!event.repeat) { sound.select(); onActivate() }
        }
      }}
      className={`mb ${className} ${hot || g > 0.05 ? 'hot' : ''}`} style={{ ...style, ['--g' as any]: g }}
      onClick={() => { if (disabled) return; sound.select(); onActivate() }}>
      {children}
      <div className="gauge"><i /></div>
    </div>
  )
}

/* ---------- 축하 파티클 ---------- */
export function Burst({ x, y, k }: { x: string; y: string; k: number }) {
  if (!k) return null
  const parts = ['⭐', '✨', '🌟', '💙', '⭐', '✨', '🎉', '⭐']
  return (
    <div className="burst" key={k} style={{ left: x, top: y }}>
      {parts.map((p, i) => <span key={i} style={{ ['--a' as any]: `${i * 45}deg` }}>{p}</span>)}
    </div>
  )
}

/* ---------- 게임 화면 틀: 위쪽 바(제목·문제·별·시간) + 무대 ---------- */
export function GameFrame(p: { title: string; emoji: string; prompt: ReactNode; stars: number; goal?: number; time?: number | null; children: ReactNode; stageRef: any; flash?: string }) {
  return (
    <div className="game">
      <div className="topbar">
        <div className="chip"><span className="chip-e">{p.emoji}</span>{p.title}</div>
        <div className={`prompt ${p.flash || ''}`}>{p.prompt}</div>
        <div className="score">
          <div className="stars">⭐ {p.stars}{p.goal ? <small>/{p.goal}</small> : null}</div>
          {p.time != null && <div className={`timer ${p.time < 10 ? 'low' : ''}`}>⏱ {Math.max(0, Math.ceil(p.time))}</div>}
        </div>
      </div>
      <div className="stage" ref={p.stageRef}>{p.children}</div>
    </div>
  )
}

/* ---------- 결과 ---------- */
export function ResultPanel({ title, stars, goal, extra, onRetry, onHome }: { title: string; stars: number; goal: number; extra?: string; onRetry: () => void; onHome: () => void }) {
  // 온라인 랭킹에 등록된 게임이면 점수 전송
  useEffect(() => {
    const rank = (window as any).KidsRank
    const g = rank?.games.find((x: any) => x.id.startsWith('move-') && x.title === title)
    if (g) rank.send(g.id, stars)
  }, [])
  const ratio = goal ? stars / goal : 1
  const big = ratio >= 0.8 ? 3 : ratio >= 0.45 ? 2 : 1
  const msg = big === 3 ? '최고예요! 🎉' : big === 2 ? '참 잘했어요! 😊' : '멋지게 해냈어요! 💪'
  useEffect(() => { sound.fanfare(); sound.say(msg.replace(/[^가-힣 !]/g, '')) }, [])
  const [ready, setReady] = useState(false)
  useEffect(() => { const t = setTimeout(() => setReady(true), 1200); return () => clearTimeout(t) }, [])
  return (
    <div className="result-wrap">
      <div className="result">
        <div className="r-title">{title}</div>
        <div className="r-stars">{[0, 1, 2].map((i) => <span key={i} className={i < big ? 'on' : ''} style={{ animationDelay: i * 0.25 + 's' }}>★</span>)}</div>
        <div className="r-msg">{msg}</div>
        <div className="r-score">⭐ {stars}개 모았어요{extra ? ` · ${extra}` : ''}</div>
        <div className="r-btns">
          <MotionButton className="rbtn" onActivate={onRetry} disabled={!ready}><span className="rb-e">🔁</span>다시 하기</MotionButton>
          <MotionButton className="rbtn" onActivate={onHome} disabled={!ready}><span className="rb-e">🏠</span>홈으로</MotionButton>
        </div>
        <div className="r-hint">버튼 앞에서 손을 흔들거나 눌러요</div>
      </div>
    </div>
  )
}

/** 게임 공통: 제한 시간 */
export function timeLimitFor(timer: boolean, sec: number) {
  return timer ? sec : null
}
