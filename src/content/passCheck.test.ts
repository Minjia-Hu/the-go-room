import { describe, expect, it } from 'vitest'
import { getCell, scoreGame } from '../engine'
import { PASS_DIAGRAMS } from './passCheck'

describe('停手判断', () => {
  const [open, closed] = PASS_DIAGRAMS
  it('黑先，原图只差补在缺口的一颗黑子', () => {
    const before = open.initial.board.cells
    expect(closed.initial.board.cells.filter((cell, index) => before[index] !== cell)).toEqual(['black'])
    expect(closed.initial.board).toEqual(open.fill.game.board)
    expect(closed.initial.toPlay).toBe('black')
  })
  it('黑漏补时白能伸入，补住缺口能围住里面的空点', () => {
    const inside = closed.point.y * closed.initial.board.size + closed.point.x
    expect(getCell(open.pass.game.board, open.point)).toBe('white')
    expect(scoreGame(open.pass.game.board, [], 0).ownership[inside]).toBeNull()
    expect(scoreGame(open.fill.game.board, [], 0).ownership[inside]).toBe('black')
  })
  it('封口后填自己的空不增分，双方连续停手才进入数子', () => {
    expect(scoreGame(closed.fill.game.board, [], 0)).toEqual(scoreGame(closed.initial.board, [], 0))
    expect(closed.pass.game.phase).toBe('scoring')
    expect(closed.pass.game.consecutivePasses).toBe(2)
  })
})
