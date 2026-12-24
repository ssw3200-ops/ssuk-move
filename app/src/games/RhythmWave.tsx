/* 6) 리듬 흔들기 놀이 — 비트에 맞춰 원이 링에 쏙 들어올 때 손을 흔들어 콤보! */
import { useEffect, useRef, useState } from 'react'
import { engine, stageRect, useForce, useFrame } from '../core/motion'
import { sound } from '../core/sound'
import type { GameProps } from '../core/settings'
import { GameFrame, ResultPanel } from '../components/ui'

type Zone = { x: number; y: number; c: string; e: string }
const ZONES: Zone[] = [
  { x: 0.2, y: 0.55, c: '#38BDF8', e: '✋' },
  { x: 0.8, y: 0.55, c: '#F472B6', e: '🤚' },
  { x: 0.5, y: 0.24, c: '#FACC15', e: '🙌' },
]
type Note = { t: number; z: number; done: '' | 'perfect' | 'good' | 'miss' }
const QUIET_TIME = 0.14
const BASS = [131, 131, 165, 147, 131, 131, 196, 175]

export default function RhythmWave({ settings, onHome, onRetry }: GameProps) {
  const d = settings.difficulty
  const bpm = d === 'easy' ? 84 : d === 'normal' ? 100 : 116
  const beat = 60 / bpm
  const every = d === 'easy' ? 2 : 1
  const NOTES = d === 'easy' ? 20 : 28
  const approach = d === 'easy' ? 1.6 : d === 'normal' ? 1.3 : 1.05
  const win = d === 'easy' ? 0.32 : d === 'normal' ? 0.24 : 0.18
  const zonesUsed = d === 'hard' ? 3 : 2
  const R = 0.2 // 링 반지름(무대 높이 비율)
  const stageRef = useRef<HTMLDivElement>(null)
  const force = useForce()
  const s = useRef({ start: 0, notes: [] as Note[], sched: 0, combo: 0, maxCombo: 0, hits: 0, perfect: 0, pops: [] as { id: number; z: number; txt: string; t: number }[], pid: 0, phase: 'play' as 'play' | 'done', now: 0, srH: 400, srW: 800 }).current
  const quiet = useRef(ZONES.map(() => 0)).current
  const [, setDone] = useState(false)

  useEffect(() => {
    sound.init()
    s.start = sound.now + 1.2
    s.notes = []
    for (let i = 0; i < NOTES; i++) {
      // 왼쪽·오른쪽 번갈아, 어려움은 가끔 위쪽도
      const z = zonesUsed === 3 && i % 4 === 3 ? 2 : i % 2
      s.notes.push({ t: s.start + (4 + i * every) * beat, z, done: '' })
    }
    s.sched = 0
    sound.say('하나, 둘, 셋, 넷! 원이 링에 들어올 때마다 한 번씩 흔들어요')
  }, [])

  const hit = (zone: number, now: number) => {
    if (s.phase !== 'play') return
    const note = s.notes.find((n) => !n.done && n.z === zone && Math.abs(n.t - now) <= win)
    if (!note) return
    const perfect = Math.abs(note.t - now) <= win * 0.5
    note.done = perfect ? 'perfect' : 'good'
    s.hits++
    if (perfect) s.perfect++
    s.combo++
    s.maxCombo = Math.max(s.maxCombo, s.combo)
    sound.star()
    s.pops.push({ id: ++s.pid, z: zone, txt: perfect ? '퍼펙트!' : '좋아요!', t: now })
  }

  const totalBeats = 4 + NOTES * every + 4
  const pausedAt = useRef<number | null>(null)
  useFrame((dt) => {
    if (s.phase === 'done' || !stageRef.current) return
    // 멈춘 시간만큼 박자를 뒤로 밀어 이어서 진행
    if (engine.paused) { pausedAt.current ??= sound.now; return }
    if (pausedAt.current != null) {
      const gap = sound.now - pausedAt.current
      pausedAt.current = null
      s.start += gap
      s.notes.forEach((n) => { n.t += gap })
      s.pops.forEach((p) => { p.t += gap })
    }
    const sr = stageRef.current.getBoundingClientRect()
    s.srH = sr.height
    s.srW = sr.width
    const now = sound.now
    s.now = now
    // 음악 예약 (조금 앞서서 스케줄)
    while (s.sched < totalBeats && s.start + s.sched * beat < now + 0.25) {
      const t = s.start + s.sched * beat
      const b = s.sched
      if (b < 4) sound.bell(t, b === 3 ? 1318 : 988) // 카운트 인
      else {
        if (b % 2 === 0) sound.kick(t)
        else sound.snare(t)
        sound.hat(t)
        sound.hat(t + beat / 2)
        sound.bass(t, BASS[b % BASS.length])
      }
      s.sched++
    }
    for (const n of s.notes) {
      if (!n.done && now > n.t + win) {
        n.done = 'miss'
        s.combo = 0
      }
    }
    for (let i = 0; i < zonesUsed; i++) {
      const z = ZONES[i]
      const rect = stageRect(sr, z.x, z.y, (R * 2 * sr.height) / sr.width, R * 2)
      const activity = engine.camActivity(rect)
      if (activity > engine.onLevel) {
        if (quiet[i] >= QUIET_TIME) hit(i, now)
        quiet[i] = 0
      } else if (activity < engine.onLevel * 0.65) {
        quiet[i] += dt
      } else if (quiet[i] < QUIET_TIME) {
        quiet[i] = 0
      }
    }
    s.pops = s.pops.filter((p) => now - p.t < 0.8)
    if (now > s.start + totalBeats * beat) { s.phase = 'done'; setDone(true) }
    force()
  })

  const now = s.now
  const ringPx = R * 2 * s.srH
  const count = Math.ceil((s.start + 4 * beat - now) / beat)
  return (
    <>
      <GameFrame title="리듬 흔들기" emoji="🥁" stars={s.hits} goal={NOTES} stageRef={stageRef}
        prompt={<><span className="pt">{count > 0 && count <= 4 ? `준비~ ${count}` : '원이 링에 들어올 때마다 한 번씩 흔들어요'}</span><span className={`combo ${s.combo >= 3 ? 'big' : ''}`}>{s.combo >= 2 ? `${s.combo} 콤보!` : ''}</span></>}>
        {ZONES.slice(0, zonesUsed).map((z, i) => (
          <div key={i} className="rring" onPointerDown={(e) => { if (e.button === 0) hit(i, sound.now) }} style={{ left: z.x * 100 + '%', top: z.y * 100 + '%', width: ringPx, height: ringPx, ['--c' as any]: z.c }}>
            <span>{z.e}</span>
          </div>
        ))}
        {s.notes.map((n, i) => {
          const dtn = n.t - now
          if (n.done === 'perfect' || n.done === 'good' || dtn > approach || dtn < -win * 1.5) return null
          const k = 1 + Math.max(0, dtn / approach) * 1.6
          const z = ZONES[n.z]
          return <div key={i} className={`note ${n.done}`} style={{ left: z.x * 100 + '%', top: z.y * 100 + '%', width: ringPx * k, height: ringPx * k, ['--c' as any]: z.c, opacity: Math.min(1, 1.3 - dtn / approach) }} />
        })}
        {s.pops.map((p) => (
          <div key={p.id} className="rpop" style={{ left: ZONES[p.z].x * 100 + '%', top: ZONES[p.z].y * 100 + '%' }}>{p.txt}</div>
        ))}
        <div className="beatbar"><i style={{ width: Math.max(0, Math.min(1, (now - s.start) / (totalBeats * beat))) * 100 + '%' }} /></div>
      </GameFrame>
      {s.phase === 'done' && <ResultPanel title="리듬 흔들기" stars={s.hits} goal={NOTES} extra={`최고 ${s.maxCombo} 콤보 · 퍼펙트 ${s.perfect}`} onRetry={onRetry} onHome={onHome} />}
    </>
  )
}
