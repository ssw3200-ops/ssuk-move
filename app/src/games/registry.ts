/* 미니게임 목록 — 새 게임은 컴포넌트를 만들고 여기에 한 줄만 추가하면 홈 채널에 나타나요 */
import type { ComponentType } from 'react'
import type { GameProps } from '../core/settings'
import BubblePop from './BubblePop'
import SideQuiz from './SideQuiz'
import TargetShoot from './TargetShoot'
import PoseCopy from './PoseCopy'
import SimonSays from './SimonSays'
import RhythmWave from './RhythmWave'

export type GameDef = { id: string; title: string; sub: string; emoji: string; bg: string; C: ComponentType<GameProps> }

export const GAMES: GameDef[] = [
  { id: 'bubble', title: '방울 팡팡', sub: '숫자·한글', emoji: '🫧', bg: 'linear-gradient(160deg,#E0F7FF,#9BE1FA)', C: BubblePop },
  { id: 'side', title: '좌우 퀴즈', sub: '몸 이동 OX', emoji: '↔️', bg: 'linear-gradient(160deg,#FFF6D6,#FFD978)', C: SideQuiz },
  { id: 'target', title: '과녁 맞추기', sub: '색깔·도형', emoji: '🎯', bg: 'linear-gradient(160deg,#FFE4EC,#FFB3C7)', C: TargetShoot },
  { id: 'pose', title: '포즈 따라 하기', sub: '동물·행동', emoji: '🙆', bg: 'linear-gradient(160deg,#E4FBE9,#A8EDBA)', C: PoseCopy },
  { id: 'simon', title: '순서 기억하기', sub: '기억력', emoji: '🧠', bg: 'linear-gradient(160deg,#EEE8FF,#C9B8FF)', C: SimonSays },
  { id: 'rhythm', title: '리듬 흔들기', sub: '신체·리듬', emoji: '🥁', bg: 'linear-gradient(160deg,#FFEEDD,#FFC48F)', C: RhythmWave },
]
