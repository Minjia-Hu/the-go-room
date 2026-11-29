import { describe, expect, it } from 'vitest'
import { createGame, getCell, getGroup, inspectPlay, play, toPoint } from '../engine'
import { CHANGED_STONE, EYE_A, EYE_B, captureDead, deadGroup, eyeExamples, lastLiberty, scoringPosition } from './lifeAndDeath'

describe('真假眼与终局辨死活的棋形', () => {
  it('两图只换一颗棋。白棋在第一图的两眼均禁入，在第二图 A 提三子', () => {
    const [first, second] = eyeExamples
    const changed = first.board.cells.flatMap((cell, i) => cell === second.board.cells[i] ? [] : [toPoint(first.board, i)])
    expect(changed).toEqual([CHANGED_STONE])
    expect(first.trial.result).toEqual({ ok: false, reason: 'suicide' })
    expect(inspectPlay(createGame({ board: first.board, toPlay: 'white' }), EYE_B).result).toEqual(first.trial.result)
    expect(second.trial.result.ok).toBe(true)
    expect(second.trial.captured).toHaveLength(3)
    expect(second.trial.ownLiberties.length).toBeGreaterThan(1)
    expect(getGroup(second.board, { x: 0, y: 1 })?.liberties).toEqual([EYE_A])
  })
  it('下方白块即使先行也无法脱身，上方白块的两个眼都提不进去', () => {
    expect(captureDead.result.ok).toBe(true)
    expect(captureDead.captured).toEqual(expect.arrayContaining([...deadGroup.stones]))
    expect(captureDead.captured).toHaveLength(deadGroup.stones.length)
    const black = createGame({ board: scoringPosition })
    for (const eye of getGroup(scoringPosition, { x: 0, y: 0 })!.liberties) {
      expect(play(black, eye)).toEqual({ ok: false, reason: 'suicide' })
    }
    const white = createGame({ board: scoringPosition, toPlay: 'white' })
    expect(play(white, lastLiberty)).toEqual({ ok: false, reason: 'suicide' })
    for (let i = 0; i < scoringPosition.cells.length; i++) {
      const defense = play(white, toPoint(scoringPosition, i))
      if (!defense.ok) continue
      const capture = play(defense.state, lastLiberty)
      expect(capture.ok && deadGroup.stones.every(p => !getCell(capture.state.board, p))).toBe(true)
    }
  })
})
