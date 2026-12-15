export const CATEGORIES = [
  { id: 'move', title: '운동', emoji: '🏃', color: '#23af87' },
  { id: 'reaction', title: '순발력', emoji: '⚡', color: '#d57a2c' },
  { id: 'memory', title: '두뇌', emoji: '🧠', color: '#8063d6' },
  { id: 'learn', title: '배움', emoji: '📚', color: '#2e98d5' },
] as const

export type Category = typeof CATEGORIES[number]['id']

export const MODERN_CATEGORIES: Record<string, Category> = {
  bubble: 'reaction', side: 'learn', target: 'reaction', pose: 'move', simon: 'memory', rhythm: 'move',
}

type ClassicGame = { title: string; emoji: string; color: string; cameraOnly?: boolean }

export const CLASSIC_GAMES: Record<Category, ClassicGame[]> = {
  move: [
    { title: '과일 닌자', emoji: '🍉', color: '#ff7a45' },
    { title: '두더지 잡기', emoji: '🐹', color: '#2fbf71' },
    { title: '벽 피하기', emoji: '🧱', color: '#5b6cff' },
    { title: '별 잡기', emoji: '⭐', color: '#f5a524' },
    { title: '동작 미션', emoji: '🙆', color: '#13b5a8', cameraOnly: true },
  ],
  reaction: [
    { title: '무궁화 놀이', emoji: '🙈', color: '#ff4fa3' },
    { title: '신호등 반응', emoji: '🚦', color: '#ef4444' },
    { title: '박수 챌린지', emoji: '👏', color: '#8b5cf6' },
  ],
  memory: [
    { title: '수학놀이', emoji: '➕', color: '#3b82f6' },
    { title: '숫자 순서 터치', emoji: '🔢', color: '#ec4899' },
    { title: '수 세기', emoji: '🧮', color: '#f59e0b' },
    { title: '다른 하나 찾기', emoji: '🔍', color: '#14b8a6' },
    { title: '순서 기억', emoji: '🐶', color: '#8b5cf6' },
    { title: '짝 맞추기', emoji: '🃏', color: '#ef4444' },
  ],
  learn: [
    { title: '한글 낱말', emoji: '가', color: '#ef4444' },
    { title: '첫소리 찾기', emoji: 'ㄱ', color: '#f97316' },
    { title: '영어 단어', emoji: '🔊', color: '#3b82f6' },
    { title: '알파벳 짝꿍', emoji: '🔤', color: '#22c55e' },
    { title: '색깔 찾기', emoji: '🎨', color: '#a855f7' },
    { title: '모양 찾기', emoji: '🔺', color: '#14b8a6' },
  ],
}
