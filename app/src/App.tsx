import { useEffect, useRef, useState } from 'react'
import { engine } from './core/motion'
import { sound } from './core/sound'
import { loadSettings, saveSettings, Settings, LABELS } from './core/settings'
import { GAMES } from './games/registry'
import { Dock } from './components/Dock'
import { ParentModal } from './components/ParentModal'
import { MotionButton } from './components/ui'

type Screen = { name: 'start' } | { name: 'home' } | { name: 'game'; id: string; run: number }

function goFullscreen() {
  try {
    const d: any = document.documentElement
    if (!document.fullscreenElement) (d.requestFullscreen?.({ navigationUI: 'hide' }) ?? d.webkitRequestFullscreen?.())?.catch?.(() => {})
    ;(screen.orientation as any)?.lock?.('landscape')?.catch?.(() => {})
  } catch (e) {}
}

export default function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'start' })
  const [settings, setSettings] = useState<Settings>(loadSettings)
  const [cam, setCam] = useState<'off' | 'loading' | 'on' | 'denied'>('off')
  const [modal, setModal] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // 설정을 엔진·사운드에 반영
  useEffect(() => {
    engine.setSens(settings.sensitivity)
    engine.mirror = settings.mirror
    sound.setVolume(settings.volume)
    sound.setMuted(settings.muted)
    saveSettings(settings)
  }, [settings])
  const set = (p: Partial<Settings>) => setSettings((s) => ({ ...s, ...p }))

  const startCam = async () => {
    setCam('loading')
    try {
      await engine.start(videoRef.current!, canvasRef.current!)
      setCam('on')
    } catch (e) {
      setCam('denied')
    }
  }

  // 시작하기: 전체화면 + 사운드 + 전면 카메라를 한 번에
  const start = () => {
    goFullscreen()
    sound.init()
    sound.select()
    startCam()
    setScreen({ name: 'home' })
    setTimeout(() => sound.say('쑥쑥 무브에 온 걸 환영해요! 하고 싶은 게임 앞에서 손을 흔들어요'), 400)
  }

  // 포인터(마우스·터치)도 '손'처럼 쓰기
  const onPtr = (e: React.PointerEvent, kind: 'move' | 'down' | 'up' | 'leave') => {
    const p = engine.pointer
    p.x = e.clientX
    p.y = e.clientY
    p.type = e.pointerType
    if (kind === 'down') p.down = true
    if (kind === 'up') p.down = false
    p.inside = kind !== 'leave' && !(kind === 'up' && e.pointerType !== 'mouse')
  }

  const game = screen.name === 'game' ? GAMES.find((g) => g.id === screen.id) : null
  const home = () => { speechSynthesis?.cancel?.(); setScreen({ name: 'home' }) }

  return (
    <div className="app" onPointerMove={(e) => onPtr(e, 'move')} onPointerDown={(e) => onPtr(e, 'down')} onPointerUp={(e) => onPtr(e, 'up')} onPointerLeave={(e) => onPtr(e, 'leave')} onPointerCancel={(e) => onPtr(e, 'leave')}>
      <video ref={videoRef} className={`cam ${settings.mirror ? 'mirror' : ''} ${settings.camView}`} playsInline muted />
      <canvas ref={canvasRef} className={`motion ${settings.mirror ? 'mirror' : ''}`} width={96} height={72} />
      <div className="veil" />

      {screen.name === 'start' ? (
        <div className="start">
          <div className="logo"><span className="sprout">🌱</span>쑥쑥 무브</div>
          <div className="tag">몸으로 배우는 우리 집 놀이 채널</div>
          <button className="startbtn" onClick={start}>시작하기</button>
          <div className="guide">
            <span>📱 갤럭시 탭을 TV 아래에 세워 두고 화면 미러링</span>
            <span>🧍 아이는 화면에서 1.5~2m 떨어져 서기</span>
            <span>📷 카메라 허용을 눌러 주세요</span>
          </div>
        </div>
      ) : (
        <div className="safe">
          {screen.name === 'home' && (
            <div className="home">
              <div className="hhead">
                <div className="hlogo"><span>🌱</span>쑥쑥 무브</div>
                <div className="hhint">{cam === 'on' ? '👋 하고 싶은 채널 그림 위에서 손을 흔들어요' : '👆 하고 싶은 채널을 눌러요'}</div>
                <div className="hset">{LABELS.topic[settings.topic]} · {LABELS.difficulty[settings.difficulty]}</div>
              </div>
              <div className="grid">
                {GAMES.map((g) => (
                  <MotionButton key={g.id} className="ch" fill={2.1} cameraTarget=".scr" disabled={modal} onActivate={() => setScreen({ name: 'game', id: g.id, run: Date.now() })}>
                    <div className="scr" style={{ background: g.bg }}><span>{g.emoji}</span></div>
                    <div className="lbl">{g.title}<small>{g.sub}</small></div>
                  </MotionButton>
                ))}
                <MotionButton className="ch classic" fill={2.1} cameraTarget=".scr" disabled={modal} onActivate={() => { location.href = './classic/' }}>
                  <div className="scr" style={{ background: 'linear-gradient(160deg,#EEF2F6,#CBD5E1)' }}><span>🕹️</span></div>
                  <div className="lbl">예전 게임 20종<small>클래식</small></div>
                </MotionButton>
                <div className="ch empty"><div className="scr" /><div className="lbl">곧 만나요</div></div>
              </div>
            </div>
          )}
          {game && <game.C key={(screen as any).run} settings={settings} onHome={home} onRetry={() => setScreen({ name: 'game', id: game.id, run: Date.now() })} />}
          <Dock onHome={home} muted={settings.muted} onMute={() => set({ muted: !settings.muted })} mirror={settings.mirror} onMirror={() => set({ mirror: !settings.mirror })} onParent={() => setModal(true)} cam={cam} />
        </div>
      )}
      {cam === 'denied' && screen.name !== 'start' && !modal && <div className="toast">카메라를 쓸 수 없어 터치 모드로 해요 · 부모 설정에서 다시 켤 수 있어요</div>}
      {modal && <ParentModal s={settings} set={set} onClose={() => setModal(false)} onRetryCam={startCam} cam={cam} />}
    </div>
  )
}
