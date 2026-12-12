import { isStoredPoint, readDeadGroups } from '../replay/records'
import { agreeToScore, commitHuman, createPlaySession, takeComputerTurn, type PlaySession } from './session'

const KEY = 'the-go-room.active-game.v1'
const maxMoves = 5000

function seed(value: unknown): value is number {
  return typeof value === 'number' && (value >>> 0) === value
}

// 只存正式落子。按原顺序重放，让引擎重新计算提子、全局同形和停手状态。
function restore(raw: string): PlaySession | null {
  if (raw.length > 200000) return null
  const data = JSON.parse(raw)
  if (data?.version !== 1 || !Array.isArray(data.moves) || data.moves.length > maxMoves ||
      !seed(data.rng) || !(data.undo === null || seed(data.undo)) ||
      !(data.previousUndo === null || seed(data.previousUndo)) ||
      typeof data.agreed !== 'boolean' || typeof data.review !== 'boolean' ||
      !Number.isInteger(data.notices) || data.notices < 0 || data.notices > 3) return null
  let session = createPlaySession(data.rng)
  for (const p of data.moves) {
    if (p !== null && !isStoredPoint(p)) return null
    const game = session.match.game
    if (game.phase !== 'playing') return null
    const point = p === null ? null : { x: p.x, y: p.y }
    if (game.toPlay === 'black') {
      session = commitHuman(session, point)
      if (session.match.game === game) return null
    } else {
      const turn = takeComputerTurn(session, () => point ? { kind: 'play', point } : { kind: 'pass' })
      if (turn.error) return null
      session = turn.session
    }
  }
  if (data.agreed) {
    session = agreeToScore(session)
    if (!session.match.agreedPasses) return null
  }
  const { match, undo, scoringReturn } = session
  const dead = readDeadGroups(match.game.board, data.dead)
  if (!match.game.history.length || !dead || (dead.length && match.game.phase !== 'scoring')) return null
  // 重放电脑实际走过的棋，不重新抽取落点。保留悔棋和退出数子时对应的随机状态。
  return {
    ...session,
    match: { ...match, dead, notices: match.notices.slice(match.notices.length - data.notices) },
    captureReview: data.review ? session.captureReview : null,
    undo: undo && data.undo !== null ? { ...undo, rngState: data.undo } : null,
    scoringReturn: scoringReturn && {
      ...scoringReturn,
      captureReview: null,
      rngState: data.undo ?? session.rngState,
      undo: scoringReturn.undo && data.previousUndo !== null
        ? { ...scoringReturn.undo, rngState: data.previousUndo } : null,
    },
  }
}

export function loadActiveGame() {
  try {
    const raw = window.localStorage.getItem(KEY)
    if (raw !== null) {
      const session = restore(raw)
      if (session) return { session, message: null }
      throw new Error('Invalid game')
    }
    return { session: createPlaySession(Date.now()), message: null }
  } catch {
    return { session: createPlaySession(Date.now()), message: '无法读取上次的对局，已打开空棋盘。' }
  }
}

export function saveActiveGame(session: PlaySession): string | null {
  const { match } = session
  const history = match.game.history
  try {
    if (!history.length) {
      window.localStorage.removeItem(KEY)
      return null
    }
    if (history.length > maxMoves) throw new Error('Game too long')
    const confirmed = match.agreedPasses ? history.slice(0, -match.agreedPasses) : history
    window.localStorage.setItem(KEY, JSON.stringify({
      version: 1, moves: confirmed.map(move => move.kind === 'pass' ? null : move.point),
      agreed: !!match.agreedPasses, dead: match.dead, notices: match.notices.length,
      rng: session.rngState, undo: session.undo?.rngState ?? null,
      previousUndo: session.scoringReturn?.undo?.rngState ?? null,
      review: !!session.captureReview,
    }))
    return null
  } catch {
    return history.length ? '自动保存失败，刷新后可能丢失最新几手。' : '未能清除旧存档，刷新后可能恢复上一盘。'
  }
}
