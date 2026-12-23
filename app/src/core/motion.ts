/* 프레임 차분(Motion Detection) 기반 움직임 감지 엔진
 * - 카메라 프레임을 작게(96px 폭) 줄여 흑백으로 만든 뒤, 이전 프레임과 밝기 차이가 임계값을 넘는 픽셀을 '움직임'으로 본다.
 * - 화면 전체의 45% 이상이 한꺼번에 바뀌면 조명 변화로 보고 무시한다.
 * - 화면 좌표(px) → 카메라 좌표 변환은 object-fit: cover 와 거울 모드를 그대로 반영한다.
 */
import { useCallback, useEffect, useRef, useState } from 'react'

export type Sens = 'low' | 'mid' | 'high'
const SENS: Record<Sens, { pix: number; on: number }> = {
  low: { pix: 40, on: 0.17 },
  mid: { pix: 28, on: 0.1 },
  high: { pix: 19, on: 0.06 },
}

export type Rect = { left: number; top: number; width: number; height: number }

class MotionEngine {
  video: HTMLVideoElement | null = null
  overlay: HTMLCanvasElement | null = null
  private work = document.createElement('canvas')
  private wctx = this.work.getContext('2d', { willReadFrequently: true })!
  SW = 96
  SH = 72
  private prev: Uint8Array | null = null
  heat = new Float32Array(96 * 72)
  mirror = true
  pix = 28
  onLevel = 0.1
  camOn = false
  paused = false
  level = 0
  listeners = new Set<(dt: number, now: number) => void>()
  pointer = { x: -1, y: -1, down: false, type: 'mouse', inside: false }
  private cameraRequest = 0
  private last = performance.now()

  constructor() {
    requestAnimationFrame(this.loop)
  }

  setSens(s: Sens) {
    this.pix = SENS[s].pix
    this.onLevel = SENS[s].on
  }

  async start(video: HTMLVideoElement, overlay: HTMLCanvasElement) {
    this.stop()
    const request = this.cameraRequest
    this.video = video
    this.overlay = overlay
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('no-media')
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false,
    }).catch((error) => {
      if (request === this.cameraRequest) throw error
      return null
    })
    if (!stream) return false
    if (request !== this.cameraRequest) {
      stream.getTracks().forEach((track) => track.stop())
      return false
    }
    video.srcObject = stream
    try {
      await video.play()
    } catch (error) {
      if (request !== this.cameraRequest) return false
      this.stop()
      throw error
    }
    if (request !== this.cameraRequest) return false
    this.camOn = true
    return true
  }

  stop() {
    this.cameraRequest++
    this.camOn = false
    const stream = this.video?.srcObject as MediaStream | null
    stream?.getTracks().forEach((track) => track.stop())
    if (this.video) this.video.srcObject = null
    this.prev = null
    this.heat.fill(0)
    this.level = 0
    this.drawOverlay()
  }

  private loop = (now: number) => {
    const dt = Math.min(0.05, (now - this.last) / 1000) || 0.016
    this.last = now
    if (this.camOn) this.process(dt)
    this.listeners.forEach((f) => f(dt, now))
    requestAnimationFrame(this.loop)
  }

  private process(dt: number) {
    const v = this.video!
    if (v.readyState < 2 || !v.videoWidth) return
    const SH = Math.max(1, Math.round((this.SW * v.videoHeight) / v.videoWidth))
    if (SH !== this.SH || this.work.width !== this.SW) {
      this.SH = SH
      this.heat = new Float32Array(this.SW * SH)
      this.prev = null
      this.work.width = this.SW
      this.work.height = SH
      if (this.overlay) {
        this.overlay.width = this.SW
        this.overlay.height = SH
      }
    }
    this.wctx.drawImage(v, 0, 0, this.SW, this.SH)
    const d = this.wctx.getImageData(0, 0, this.SW, this.SH).data
    const n = this.SW * this.SH
    const g = new Uint8Array(n)
    for (let i = 0; i < n; i++) g[i] = (d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8
    const decay = Math.exp(-dt * 7)
    if (this.prev) {
      let cnt = 0
      const bits = new Uint8Array(n)
      for (let i = 0; i < n; i++)
        if (Math.abs(g[i] - this.prev[i]) > this.pix) {
          bits[i] = 1
          cnt++
        }
      const frac = cnt / n
      this.level = frac
      const flicker = frac > 0.45 // 조명이 한꺼번에 바뀐 프레임은 무시
      for (let i = 0; i < n; i++) {
        const h = this.heat[i] * decay
        this.heat[i] = !flicker && bits[i] ? 1 : h
      }
    }
    this.prev = g
    this.drawOverlay()
  }

  private drawOverlay() {
    const c = this.overlay
    if (!c) return
    const ctx = c.getContext('2d')!
    const img = ctx.createImageData(this.SW, this.SH)
    const p = img.data
    for (let i = 0; i < this.heat.length; i++) {
      const h = this.heat[i]
      if (h < 0.06) continue
      p[i * 4] = 56
      p[i * 4 + 1] = 189
      p[i * 4 + 2] = 248
      p[i * 4 + 3] = Math.min(255, h * 190)
    }
    ctx.putImageData(img, 0, 0)
  }

  /** 화면 좌표(px) → 카메라 프레임 좌표(0~1). object-fit: cover + 거울 모드 반영 */
  map(x: number, y: number): [number, number] {
    const W = innerWidth,
      H = innerHeight
    const vw = this.video?.videoWidth || 640,
      vh = this.video?.videoHeight || 480
    const s = Math.max(W / vw, H / vh)
    const dw = vw * s,
      dh = vh * s
    const ox = (W - dw) / 2,
      oy = (H - dh) / 2
    let u = (x - ox) / dw
    if (this.mirror) u = 1 - u
    return [u, (y - oy) / dh]
  }

  camActivity(r: Rect) {
    if (!this.camOn || r.width <= 0 || r.height <= 0) return 0
    const [u0, v0] = this.map(r.left, r.top)
    const [u1, v1] = this.map(r.left + r.width, r.top + r.height)
    const x0 = Math.max(0, Math.floor(Math.min(u0, u1) * this.SW)),
      x1 = Math.min(this.SW - 1, Math.ceil(Math.max(u0, u1) * this.SW))
    const y0 = Math.max(0, Math.floor(Math.min(v0, v1) * this.SH)),
      y1 = Math.min(this.SH - 1, Math.ceil(Math.max(v0, v1) * this.SH))
    if (x1 < x0 || y1 < y0) return 0
    let s = 0,
      c = 0
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        s += this.heat[y * this.SW + x]
        c++
      }
    return c ? s / c : 0
  }

  pointerActivity(r: Rect) {
    const p = this.pointer
    if (!p.inside) return 0
    const inside = p.x >= r.left && p.x <= r.left + r.width && p.y >= r.top && p.y <= r.top + r.height
    if (!inside) return 0
    return p.type === 'mouse' || p.down ? 1 : 0
  }

  activity(r: Rect) {
    return Math.max(this.camActivity(r), this.pointerActivity(r))
  }
}

export const engine = new MotionEngine()

/** 움직임을 모아 게이지를 채우고, 다 차면 한 번 발동 → 쿨다운(약 1초) */
export class Charger {
  v = 0
  cool = 0
  hot = false
  constructor(public coolTime = 1.05) {}
  step(act: number, dt: number, fill: number) {
    this.hot = act > engine.onLevel
    if (this.cool > 0) {
      this.cool -= dt
      this.v = Math.max(0, this.v - dt * 2)
      return false
    }
    if (this.hot) this.v += dt / fill
    else this.v = Math.max(0, this.v - dt / (fill * 0.8))
    if (this.v >= 1) {
      this.v = 0
      this.cool = this.coolTime
      return true
    }
    return false
  }
}

export function useFrame(cb: (dt: number, now: number) => void) {
  const r = useRef(cb)
  r.current = cb
  useEffect(() => {
    const f = (dt: number, now: number) => r.current(dt, now)
    engine.listeners.add(f)
    return () => {
      engine.listeners.delete(f)
    }
  }, [])
}

/** 게임 진행용 프레임: 부모 설정이 열려 있으면 멈춘다 */
export function useGameFrame(cb: (dt: number, now: number) => void) {
  useFrame((dt, now) => { if (!engine.paused) cb(dt, now) })
}

export function useForce() {
  const [, s] = useState(0)
  return useCallback(() => s((x) => (x + 1) % 1e9), [])
}

/** 무대(stage) 안 비율 좌표 → 화면 px 사각형 */
export function stageRect(sr: DOMRect, cx: number, cy: number, w: number, h: number): Rect {
  return { left: sr.left + (cx - w / 2) * sr.width, top: sr.top + (cy - h / 2) * sr.height, width: w * sr.width, height: h * sr.height }
}
