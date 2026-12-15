/* 학습 문제 만들기: 숫자 / 한글 / 색깔·도형 / 혼합 × 난이도 */
import type { Diff, Topic } from './settings'

export type ShapeKey = 'circle' | 'tri' | 'square' | 'star' | 'heart' | 'diamond'
export type Item = {
  id: string
  kind: 'num' | 'syl' | 'word' | 'pic' | 'color' | 'shape' | 'combo'
  name: string // 읽어 줄 이름
  text?: string
  emoji?: string
  color?: string
  shape?: ShapeKey
}

export const rnd = (a: number, b: number) => a + Math.random() * (b - a)
export const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)]
export function shuffle<T>(a: T[]): T[] {
  const b = a.slice()
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}
/** 받침 유무에 맞는 조사 */
export const josa = (w: string, a: string, b: string) => {
  const last = w.charCodeAt(w.length - 1)
  const c = last - 0xac00
  if (c >= 0 && c < 11172) return w + (c % 28 ? a : b)
  if (/[0-9]$/.test(w)) return w + ('013678'.includes(w.slice(-1)) ? a : b) // 영,일,삼,육,칠,팔
  return w + b
}

export const COLORS = [
  { k: 'red', n: '빨간색', c: '#EF4444' },
  { k: 'blue', n: '파란색', c: '#3B82F6' },
  { k: 'yellow', n: '노란색', c: '#FACC15' },
  { k: 'green', n: '초록색', c: '#22C55E' },
  { k: 'orange', n: '주황색', c: '#F97316' },
  { k: 'purple', n: '보라색', c: '#A855F7' },
]
export const SHAPES: { k: ShapeKey; n: string }[] = [
  { k: 'circle', n: '동그라미' },
  { k: 'tri', n: '세모' },
  { k: 'square', n: '네모' },
  { k: 'star', n: '별' },
  { k: 'heart', n: '하트' },
  { k: 'diamond', n: '마름모' },
]
const SYL = '가나다라마바사아자차카타파하'.split('')
export const WORDS: [string, string][] = [
  ['🍎', '사과'], ['🍌', '바나나'], ['🍇', '포도'], ['🍓', '딸기'], ['🍉', '수박'], ['🐶', '강아지'], ['🐱', '고양이'],
  ['🐰', '토끼'], ['🐻', '곰'], ['🦁', '사자'], ['🐘', '코끼리'], ['🐸', '개구리'], ['🦒', '기린'], ['🐷', '돼지'],
  ['🚗', '자동차'], ['🚌', '버스'], ['✈️', '비행기'], ['🌙', '달'], ['🌸', '꽃'], ['🏠', '집'], ['🐟', '물고기'], ['🥕', '당근'],
]

const colorsFor = (d: Diff) => COLORS.slice(0, d === 'hard' ? 6 : 4)
const shapesFor = (d: Diff) => SHAPES.slice(0, d === 'hard' ? 6 : 4)
const numMax = (d: Diff) => (d === 'easy' ? 5 : d === 'normal' ? 10 : 20)

export const numItem = (n: number): Item => ({ id: 'n' + n, kind: 'num', name: String(n), text: String(n) })
export const colorItem = (c: (typeof COLORS)[number]): Item => ({ id: 'c' + c.k, kind: 'color', name: c.n, color: c.c })
export const shapeItem = (s: (typeof SHAPES)[number], color = '#0EA5E9'): Item => ({ id: 's' + s.k, kind: 'shape', name: s.n, shape: s.k, color })

export type Resolved = 'num' | 'hangul' | 'color' | 'shape'
export function resolve(t: Topic): Resolved {
  if (t === 'num') return 'num'
  if (t === 'hangul') return 'hangul'
  if (t === 'colorshape') return pick(['color', 'shape'] as Resolved[])
  return pick(['num', 'hangul', 'color', 'shape'] as Resolved[])
}

export type Question = { answer: Item; choices: Item[]; prompt: string; speak: string; promptItem?: Item }

/** 정답 1개 + 오답(n-1개) 문제 */
export function makeQuestion(topic: Topic, diff: Diff, n: number): Question {
  const r = resolve(topic)
  const SHAPE_COLORS = ['#0EA5E9', '#F97316', '#22C55E', '#A855F7', '#EF4444', '#EAB308']
  if (r === 'num') {
    const max = numMax(diff)
    const nums = shuffle(Array.from({ length: max }, (_, i) => i + 1)).slice(0, Math.min(n, max))
    const ans = nums[0]
    return { answer: numItem(ans), choices: shuffle(nums.map(numItem)), prompt: `숫자 ${ans}`, speak: `숫자 ${josa(String(ans), '을', '를')} 찾아요`, promptItem: numItem(ans) }
  }
  if (r === 'hangul') {
    if (diff === 'easy') {
      const s = shuffle(SYL).slice(0, n)
      const it = (x: string): Item => ({ id: 'y' + x, kind: 'syl', name: x, text: x })
      return { answer: it(s[0]), choices: shuffle(s.map(it)), prompt: `글자 '${s[0]}'`, speak: `${josa(s[0], '을', '를')} 찾아요`, promptItem: it(s[0]) }
    }
    const ws = shuffle(WORDS).slice(0, n)
    const it = (w: [string, string]): Item => ({ id: 'w' + w[1], kind: 'word', name: w[1], text: w[1], emoji: w[0] })
    const a = ws[0]
    return {
      answer: it(a),
      choices: shuffle(ws.map(it)),
      prompt: `${a[0]} 이건 뭘까?`,
      speak: `${josa(a[1], '을', '를')} 찾아요`,
      promptItem: { id: 'p' + a[1], kind: 'pic', name: a[1], emoji: a[0] },
    }
  }
  if (r === 'color') {
    const cs = shuffle(colorsFor(diff)).slice(0, n)
    // 방울이 더 많으면 같은 색을 반복해서 채운다 (정답 색은 1번만)
    const list = cs.map(colorItem)
    while (list.length < n) list.push(colorItem(pick(cs.slice(1).length ? cs.slice(1) : cs)))
    return { answer: list[0], choices: shuffle(list), prompt: cs[0].n, speak: `${josa(cs[0].n, '을', '를')} 찾아요`, promptItem: list[0] }
  }
  const ss = shuffle(shapesFor(diff)).slice(0, n)
  const list = ss.map((s, i) => shapeItem(s, SHAPE_COLORS[i % SHAPE_COLORS.length]))
  while (list.length < n) { const s = pick(ss.slice(1).length ? ss.slice(1) : ss); list.push(shapeItem(s, pick(SHAPE_COLORS))) }
  return { answer: list[0], choices: shuffle(list), prompt: ss[0].n, speak: `${josa(ss[0].n, '을', '를')} 찾아요`, promptItem: shapeItem(ss[0], '#0EA5E9') }
}

/* ---------- 좌우 이동 퀴즈 (양자택일 / OX) ---------- */
export type SideChoice = { kind: 'item'; item: Item } | { kind: 'ox'; o: boolean } | { kind: 'count'; n: number; emoji: string }
export type SideQ = { prompt: string; speak: string; promptEmoji?: string; promptItem?: Item; left: SideChoice; right: SideChoice; correct: 'L' | 'R' }

const OX: [string, boolean, string][] = [
  ['고양이는 야옹 하고 울어요', true, '🐱'],
  ['물고기는 하늘을 날아요', false, '🐟'],
  ['바나나는 노란색이에요', true, '🍌'],
  ['해는 밤에 떠요', false, '☀️'],
  ['눈사람은 차가워요', true, '⛄'],
  ['코끼리는 개미보다 작아요', false, '🐘'],
  ['강아지는 멍멍 짖어요', true, '🐶'],
  ['딸기는 파란색이에요', false, '🍓'],
  ['세모는 뾰족한 곳이 3개예요', true, '🔺'],
  ['1 더하기 1은 3이에요', false, '➕'],
  ['자동차는 바퀴가 있어요', true, '🚗'],
  ['토끼는 귀가 길어요', true, '🐰'],
  ['개구리는 털이 복슬복슬해요', false, '🐸'],
  ['사과는 과일이에요', true, '🍎'],
]
const COUNT_EMO = ['🍎', '⭐', '🐥', '🍓', '🎈', '🐟', '🌸']

export function makeSideQ(topic: Topic, diff: Diff): SideQ {
  const place = (a: SideChoice, b: SideChoice, p: Omit<SideQ, 'left' | 'right' | 'correct'>): SideQ =>
    Math.random() < 0.5 ? { ...p, left: a, right: b, correct: 'L' } : { ...p, left: b, right: a, correct: 'R' }
  if (Math.random() < 0.22) {
    const [t, ans, e] = pick(OX)
    const o: SideChoice = { kind: 'ox', o: true }, x: SideChoice = { kind: 'ox', o: false }
    const q = { prompt: t, speak: `${t}. 맞으면 오, 틀리면 엑스!`, promptEmoji: e }
    return Math.random() < 0.5 ? { ...q, left: o, right: x, correct: ans ? 'L' : 'R' } : { ...q, left: x, right: o, correct: ans ? 'R' : 'L' }
  }
  const r = resolve(topic)
  const max = numMax(diff)
  if (r === 'num') {
    const kind = pick(['count', 'big', 'find'])
    if (kind === 'count' && max <= 10) {
      const n = 1 + Math.floor(Math.random() * Math.min(max, 8))
      const m = n + (Math.random() < 0.5 || n === 1 ? 1 : -1)
      const e = pick(COUNT_EMO)
      return place({ kind: 'item', item: numItem(n) }, { kind: 'item', item: numItem(m) }, { prompt: '몇 개일까요?', speak: '몇 개일까요? 세어 보고 정답 쪽으로 가요', promptEmoji: e.repeat(n) })
    }
    if (kind === 'big' || max > 10) {
      let a = 1 + Math.floor(Math.random() * max), b = a
      while (b === a) b = 1 + Math.floor(Math.random() * max)
      const big = Math.max(a, b), small = Math.min(a, b)
      return place({ kind: 'item', item: numItem(big) }, { kind: 'item', item: numItem(small) }, { prompt: '더 큰 수는?', speak: '더 큰 수는 어느 쪽일까요?' })
    }
  }
  const q = makeQuestion(r === 'num' ? 'num' : r === 'hangul' ? 'hangul' : 'colorshape', diff, 2)
  const wrong = q.choices.find((c) => c.id !== q.answer.id) || q.choices[1]
  // 한글 낱말은 그림을 보여 주고 낱말을 고르게
  return place({ kind: 'item', item: q.answer }, { kind: 'item', item: wrong }, { prompt: q.promptItem?.kind === 'pic' ? '이건 뭘까?' : q.prompt, speak: q.speak.replace('찾아요', '어느 쪽일까요?'), promptItem: q.promptItem })
}

/* ---------- 과녁 맞추기 ---------- */
export type TargetRound = { targets: Item[]; answer: Item; prompt: string; speak: string; by: 'color' | 'shape' | 'both' }
export function makeTargetRound(diff: Diff): TargetRound {
  const n = diff === 'easy' ? 3 : diff === 'normal' ? 4 : 6
  const combo = (c: (typeof COLORS)[number], s: (typeof SHAPES)[number]): Item => ({ id: c.k + s.k, kind: 'combo', name: `${c.n.replace('색', '')} ${s.n}`, color: c.c, shape: s.k })
  if (diff === 'easy') {
    if (Math.random() < 0.5) {
      const cs = shuffle(COLORS.slice(0, 4)).slice(0, n)
      const t = cs.map((c) => combo(c, SHAPES[0]))
      return { targets: shuffle(t), answer: t[0], prompt: cs[0].n, speak: `${josa(cs[0].n, '을', '를')} 맞혀요!`, by: 'color' }
    }
    const ss = shuffle(SHAPES.slice(0, 4)).slice(0, n)
    const t = ss.map((s) => combo(COLORS[1], s))
    return { targets: shuffle(t), answer: t[0], prompt: ss[0].n, speak: `${josa(ss[0].n, '을', '를')} 맞혀요!`, by: 'shape' }
  }
  if (diff === 'normal') {
    const cs = shuffle(COLORS.slice(0, 4)).slice(0, n), ss = shuffle(SHAPES.slice(0, 4)).slice(0, n)
    const t = cs.map((c, i) => combo(c, ss[i]))
    const byColor = Math.random() < 0.5
    const a = t[0]
    const word = byColor ? cs[0].n : ss[0].n
    return { targets: shuffle(t), answer: a, prompt: word, speak: `${josa(word, '을', '를')} 맞혀요!`, by: byColor ? 'color' : 'shape' }
  }
  // 어려움: 색+모양을 함께 봐야 하는 문제 (같은 색 다른 모양, 같은 모양 다른 색 섞기)
  const c1 = pick(COLORS), s1 = pick(SHAPES)
  const others = shuffle(COLORS.filter((c) => c !== c1)), oshapes = shuffle(SHAPES.filter((s) => s !== s1))
  const t = [combo(c1, s1), combo(c1, oshapes[0]), combo(others[0], s1), combo(others[1], oshapes[1]), combo(c1, oshapes[2]), combo(others[2], s1)]
  return { targets: shuffle(t), answer: t[0], prompt: t[0].name, speak: `${josa(t[0].name, '을', '를')} 맞혀요!`, by: 'both' }
}
