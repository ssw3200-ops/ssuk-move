/* Web Audio 효과음 + 음성 안내. 틀렸을 때도 경고음 대신 부드러운 힌트음만 쓴다. */
class Sound {
  ctx: AudioContext | null = null
  master: GainNode | null = null
  volume = 0.7
  muted = false

  init() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || (window as any).webkitAudioContext
        this.ctx = new AC()
        this.master = this.ctx.createGain()
        this.master.connect(this.ctx.destination)
        this.apply()
      }
      this.ctx.resume()
    } catch (e) {}
  }
  apply() {
    if (this.master) this.master.gain.value = this.muted ? 0 : this.volume
  }
  setVolume(v: number) {
    this.volume = v
    this.apply()
  }
  setMuted(m: boolean) {
    this.muted = m
    this.apply()
    if (m) try { speechSynthesis.cancel() } catch (e) {}
  }
  get now() {
    return this.ctx ? this.ctx.currentTime : performance.now() / 1000
  }

  tone(f: number, d = 0.15, type: OscillatorType = 'sine', vol = 0.25, when = 0, slideTo = 0) {
    const c = this.ctx
    if (!c || !this.master) return
    const t = when || c.currentTime
    const o = c.createOscillator(),
      g = c.createGain()
    o.type = type
    o.frequency.setValueAtTime(f, t)
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + d)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, t + d)
    o.connect(g).connect(this.master)
    o.start(t)
    o.stop(t + d + 0.02)
  }
  noise(d = 0.08, vol = 0.2, when = 0, hp = 5000) {
    const c = this.ctx
    if (!c || !this.master) return
    const t = when || c.currentTime
    const buf = c.createBuffer(1, Math.floor(c.sampleRate * d), c.sampleRate)
    const ch = buf.getChannelData(0)
    for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length)
    const s = c.createBufferSource()
    s.buffer = buf
    const f = c.createBiquadFilter()
    f.type = 'highpass'
    f.frequency.value = hp
    const g = c.createGain()
    g.gain.value = vol
    s.connect(f).connect(g).connect(this.master)
    s.start(t)
  }

  select() { this.tone(660, 0.09, 'triangle', 0.18); this.tone(990, 0.12, 'triangle', 0.16, this.now + 0.07) }
  hover() { this.tone(880, 0.05, 'sine', 0.06) }
  pop() { this.tone(500, 0.12, 'sine', 0.3, 0, 1400); this.noise(0.05, 0.12, 0, 3000) }
  correct() { [784, 988, 1175].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.18, this.now + i * 0.08)) }
  /** 틀렸을 때: 낮고 부드러운 두 음 (경고음 X) */
  hint() { this.tone(523, 0.22, 'sine', 0.12); this.tone(659, 0.28, 'sine', 0.1, this.now + 0.14) }
  star() { this.tone(1318, 0.1, 'triangle', 0.14); this.tone(1760, 0.16, 'triangle', 0.12, this.now + 0.06) }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, i === 3 ? 0.45 : 0.16, 'triangle', 0.2, this.now + i * 0.11)) }
  pad(i: number, d = 0.4) { this.tone([392, 523, 659, 784][i % 4], d, 'triangle', 0.22) }
  kick(t: number) { this.tone(150, 0.18, 'sine', 0.45, t, 45) }
  snare(t: number) { this.noise(0.12, 0.22, t, 1800); this.tone(220, 0.06, 'triangle', 0.08, t) }
  hat(t: number) { this.noise(0.03, 0.08, t, 8000) }
  bass(t: number, f: number) { this.tone(f, 0.2, 'triangle', 0.18, t) }
  bell(t: number, f: number) { this.tone(f, 0.16, 'sine', 0.12, t) }

  say(text: string) {
    if (this.muted) return
    try {
      speechSynthesis.cancel()
      const u = new SpeechSynthesisUtterance(text)
      u.lang = 'ko-KR'
      u.rate = 1.0
      u.pitch = 1.15
      u.volume = Math.min(1, this.volume + 0.2)
      speechSynthesis.speak(u)
    } catch (e) {}
  }
}
export const sound = new Sound()
