import { createGame, getGroup, inspectPlay, parseBoard } from '../engine'

export const EYE_LESSON = { id: 'survival/false-eye', page: 'eye-comparison', index: 0, title: '这两个空点，都是眼吗？（真假眼）' } as const
export const DEAD_EXERCISE = { id: 'endgame/dead-check', page: 'dead-check', index: 0, title: '数子前，哪块棋该拿掉？' } as const

export const EYE_A = { x: 1, y: 2 }
export const EYE_B = { x: 3, y: 2 }
export const CHANGED_STONE = { x: 2, y: 1 }
const trueEyeRows = ['OOOOOO...', 'XXXXXO...', 'X.X.XO...', 'OXXXXO...', 'OOOOOO...', '.........', '.........', '.........', '.........']
export const eyeExamples = [trueEyeRows, [trueEyeRows[0], 'XXOXXO...', ...trueEyeRows.slice(2)]].map(rows => {
  const board = parseBoard(rows)
  return { board, trial: inspectPlay(createGame({ board, toPlay: 'white' }), EYE_A) }
})

export const scoringPosition = parseBoard([
  'OOOOOXXXX', 'O.O.OX..X', 'OOOOOXXXX', 'XXXXXX..X', '.....X..X',
  'XXXXXX..X', 'OOOOXXXXX', 'O.OOX...X', 'OOOOXXXXX',
])
export const lastLiberty = { x: 1, y: 7 }
export const deadGroup = getGroup(scoringPosition, { x: 0, y: 7 })!
export const captureDead = inspectPlay(createGame({ board: scoringPosition, toPlay: 'black' }), lastLiberty)
