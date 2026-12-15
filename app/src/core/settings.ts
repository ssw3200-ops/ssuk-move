import type { Sens } from './motion'

export type Topic = 'num' | 'hangul' | 'colorshape' | 'mixed'
export type Diff = 'easy' | 'normal' | 'hard'
export type CamView = 'blur' | 'clear' | 'off'
export type Settings = {
  topic: Topic
  difficulty: Diff
  sensitivity: Sens
  timer: boolean
  volume: number
  camView: CamView
  muted: boolean
  mirror: boolean
}

export const DEFAULTS: Settings = {
  topic: 'mixed',
  difficulty: 'normal',
  sensitivity: 'mid',
  timer: true,
  volume: 0.7,
  camView: 'blur',
  muted: false,
  mirror: true,
}

const KEY = 'ssuk2_settings'
export function loadSettings(): Settings {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }
  } catch (e) {
    return { ...DEFAULTS }
  }
}
export function saveSettings(s: Settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch (e) {}
}

export const LABELS = {
  topic: { num: '숫자', hangul: '한글', colorshape: '색깔·도형', mixed: '혼합' },
  difficulty: { easy: '쉬움', normal: '보통', hard: '어려움' },
  sensitivity: { low: '둔감', mid: '보통', high: '민감' },
  camView: { blur: '흐리게', clear: '선명', off: '끄기' },
}

export type GameProps = { settings: Settings; onHome: () => void; onRetry: () => void }
