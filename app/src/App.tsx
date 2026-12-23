import { useEffect, useRef, useState } from 'react'
import { engine } from './core/motion'
import { sound } from './core/sound'
import { loadSettings, saveSettings, Settings, LABELS } from './core/settings'
import { GAMES } from './games/registry'
import { CATEGORIES, CLASSIC_GAMES, MODERN_CATEGORIES, type Category } from './games/categories'
import { Dock } from './components/Dock'
import { ParentModal } from './components/ParentModal'
import { MotionButton } from './components/ui'

type Screen = { name: 'start' } | { name: 'home' } | { name: 'game'; id: string; run: number } | { name: 'classic'; title: string; resumeCamera: boolean }

function goFullscreen() {
  try {
    const d: any = document.documentElement
    if (!document.fullscreenElement) (d.requestFullscreen?.({ navigationUI: 'hide' }) ?? d.webkitRequestFullscreen?.())?.catch?.(() => {})
    ;(screen.orientation as any)?.lock?.('landscape')?.catch?.(() => {})
  } catch (e) {}
}

export default function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'start' })
  const [category, setCategory] = useState<Category>('move')
  const frameRef = useRef<HTMLIFrameElement>(null)
  const [settings, setSettings] = useState<Settings>(loadSettings)
  const [cam, setCam] = useState<'off' | 'loading' | 'on' | 'denied'>('off')
  const [modal, setModal] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (screen.name !== 'game') return
    const i = GAMES.findIndex((g) => g.id === screen.id)
    if (i >= 0) (window as any).KidsRank?.begin('move-' + i)
  }, [screen])

  // 부모 설정을 여는 동안 게임(제한 시간·움직임 판정)을 멈춤
  useEffect(() => { engine.paused = modal }, [modal])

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
      if (await engine.start(videoRef.current!, canvasRef.current!)) setCam('on')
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
  const selectedCategory = CATEGORIES.find((entry) => entry.id === category)!
  const home = () => { window.speechSynthesis?.cancel(); setScreen({ name: 'home' }) }
  const openClassic = (title: string) => {
    engine.stop()
    setScreen({ name: 'classic', title, resumeCamera: cam === 'on' || cam === 'loading' })
    setCam(cam === 'denied' ? 'denied' : 'off')
  }

  const resumeCamera = screen.name === 'classic' && screen.resumeCamera
  const closeClassic = () => {
    home()
    if (resumeCamera) requestAnimationFrame(() => { void startCam() })
  }

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin === location.origin && event.source === frameRef.current?.contentWindow && event.data === 'ssuk-classic-home') {
        closeClassic()
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [resumeCamera])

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
      ) : screen.name === 'classic' ? (
        <section className="classic-player">
          <header><button type="button" onClick={closeClassic}>← 게임 목록</button><strong>{screen.title}</strong></header>
          <iframe ref={frameRef} title={screen.title} src={`./classic/?game=${encodeURIComponent(screen.title)}`} allow="camera" />
        </section>
      ) : (
        <div className="safe" data-game={game?.id}>
          {screen.name === 'home' && (
            <div className="home">
              <div className="hhead">
                <div className="hlogo"><span>🌱</span>쑥쑥 무브</div>
                <div className="hhint">{cam === 'on' ? '👋 하고 싶은 채널 그림 위에서 손을 흔들어요' : '👆 하고 싶은 채널을 눌러요'}</div>
                <div className="hset">{LABELS.topic[settings.topic]} · {LABELS.difficulty[settings.difficulty]}</div>
              </div>
              <nav className="categories" aria-label="게임 카테고리">
                {CATEGORIES.map((entry) => (
                  <MotionButton key={entry.id} className="category" style={{ '--category': entry.color }}
                    pressed={entry.id === category} fill={2.1} cameraTarget=".category-label" disabled={modal || entry.id === category}
                    onActivate={() => setCategory(entry.id)}>
                    <span className="category-label"><span aria-hidden="true">{entry.emoji}</span> {entry.title}</span>
                  </MotionButton>
                ))}
              </nav>
              <div className="grid" aria-label={`${selectedCategory.title} 게임`} style={{ '--category': selectedCategory.color } as React.CSSProperties}>
                {GAMES.filter((g) => MODERN_CATEGORIES[g.id] === category).map((g) => (
                  <MotionButton key={g.id} className="ch" fill={2.1} cameraTarget=".scr" disabled={modal} onActivate={() => setScreen({ name: 'game', id: g.id, run: Date.now() })}>
                    <div className="scr" style={{ '--art': g.bg } as React.CSSProperties}><span aria-hidden="true">{g.emoji}</span></div>
                    <div className="lbl">{g.title}<small>{g.sub}</small></div>
                  </MotionButton>
                ))}
                {CLASSIC_GAMES[category].map((g) => (
                  <MotionButton key={g.title} className="ch" fill={2.1} cameraTarget=".scr" disabled={modal} onActivate={() => openClassic(g.title)}>
                    <div className="scr" style={{ '--art': `linear-gradient(155deg, #fff, ${g.color}9c)` } as React.CSSProperties}><span aria-hidden="true">{g.emoji}</span></div>
                    <div className="lbl">{g.title}{g.cameraOnly && <small>카메라 필요</small>}</div>
                  </MotionButton>
                ))}
              </div>
            </div>
          )}
          {game && <game.C key={screen.name === 'game' ? screen.run : undefined} settings={settings} onHome={home} onRetry={() => setScreen({ name: 'game', id: game.id, run: Date.now() })} />}
          <Dock onHome={home} muted={settings.muted} onMute={() => set({ muted: !settings.muted })} mirror={settings.mirror} onMirror={() => set({ mirror: !settings.mirror })} onParent={() => setModal(true)} cam={cam} />
        </div>
      )}
      {cam === 'denied' && (screen.name === 'home' || screen.name === 'game') && !modal && <div className="toast">카메라를 쓸 수 없어 터치 모드로 해요 · 부모 설정에서 다시 켤 수 있어요</div>}
      {modal && <ParentModal s={settings} set={set} onClose={() => setModal(false)} onRetryCam={startCam} cam={cam} />}
    </div>
  )
}
