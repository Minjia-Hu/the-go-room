import { createGame, parseBoard, pass, play } from '../engine'
import type { PlayResult } from '../engine'

export const PASS_EXERCISE = { id: 'endgame/pass-check', page: 'pass-check', index: 0, title: '现在该停手吗？' } as const
const gap = { x: 3, y: 4 }
const inside = { x: 2, y: 4 }

function position(result: PlayResult) {
  if (!result.ok) throw new Error(`停手练习的示例着法无效：${result.reason}`)
  return result.state
}

const open = createGame({ board: parseBoard([
  'XXXXOOOOO', 'X..XO...O', 'X..XO...O',
  'XXXXOOOOO', 'XX..OOOOO', 'XXXXOOOOO',
  'X..XO...O', 'X..XO...O', 'XXXXOOOOO',
]), toPlay: 'black' })
const blocked = position(play(open, gap))
// 两道判断都由黑棋先选，第二图单独摆好。
const closed = createGame({ board: blocked.board, toPlay: 'black' })

export const PASS_DIAGRAMS = [
  {
    initial: open, point: gap, correct: 'fill',
    fill: { game: blocked, message: '黑棋封住缺口，左边紧挨着的空点就归黑了。' },
    pass: { game: position(play(position(pass(open)), gap)), message: '黑棋停了一手，白棋从缺口伸了进来。看白子左边，那一点现在黑白都挨着。' },
  },
  {
    initial: closed, point: inside, correct: 'pass',
    fill: { game: position(play(closed, inside)), message: '这里已经是黑地。按数子法，用一颗黑子填掉自己的一个空点，总数一样。' },
    pass: { game: position(pass(position(pass(closed)))), message: '边界已封好，双方的棋都活着。黑停一手，白也停一手，现在可以数子了。' },
  },
] as const

export type PassChoice = 'fill' | 'pass'
export interface PassCheckRun { diagram: 0 | 1; choice: PassChoice | null; retried: boolean }
export function startPassCheck(): PassCheckRun { return { diagram: 0, choice: null, retried: false } }
export function passCheckDone(run: PassCheckRun) {
  return run.diagram === 1 && run.choice === PASS_DIAGRAMS[1].correct
}
