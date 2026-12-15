import { useEffect, useState } from 'react'
import { sound } from '../core/sound'

const DAYS = '일월화수목금토'
function Clock() {
  const [d, setD] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => setD(new Date()), 10_000)
    return () => clearInterval(t)
  }, [])
  const h = d.getHours(), m = d.getMinutes()
  return (
    <div className="clock">
      <div className="time">{h >= 12 ? '오후' : '오전'} {((h + 11) % 12) + 1}:{String(m).padStart(2, '0')}</div>
      <div className="date">{d.getMonth() + 1}월 {d.getDate()}일 ({DAYS[d.getDay()]})</div>
    </div>
  )
}

type P = { onHome: () => void; muted: boolean; onMute: () => void; mirror: boolean; onMirror: () => void; onParent: () => void; cam: 'on' | 'off' | 'denied' | 'loading' }
/** 하단 독 — 어른이 쓰는 버튼이라 터치/클릭으로만 동작 (아이 다리 움직임에 눌리지 않게) */
export function Dock(p: P) {
  const btn = (e: string, label: string, on: () => void, active = false) => (
    <button className={`dbtn ${active ? 'act' : ''}`} onClick={() => { sound.select(); on() }}>
      <span className="de">{e}</span>
      <span className="dl">{label}</span>
    </button>
  )
  const camTxt = p.cam === 'on' ? '📷 동작 인식 중' : p.cam === 'loading' ? '📷 카메라 켜는 중…' : '👆 터치 모드'
  return (
    <div className="dock">
      <div className="dleft">
        {btn('🏠', '홈으로', p.onHome)}
        {btn(p.muted ? '🔇' : '🔊', p.muted ? '소리 켜기' : '음소거', p.onMute, p.muted)}
        {btn('↔️', p.mirror ? '거울 모드' : '반전 끔', p.onMirror, !p.mirror)}
        {btn('⚙️', '부모 설정', p.onParent)}
      </div>
      <Clock />
      <div className="dright"><span className={`camchip ${p.cam}`}>{camTxt}</span></div>
    </div>
  )
}
