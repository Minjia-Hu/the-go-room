import { PASS_EXERCISE, passCheckDone } from '../../content/passCheck'
import { PRACTICE_DANGER_SCENES, PRACTICE_RESCUE_SCENES, PRIORITY_SCENES } from '../../content/practiceExtras'
import { EYE_LESSON, DEAD_EXERCISE } from '../../content/lifeAndDeath'
import { LESSONS } from '../../content/lessons'
import { LADDER_DEFENSE_SCENES } from '../../content/ladderDefense'
import { defenseCompletion } from './ladderDefenseRunner'
import { CAPTURE_SCENES } from '../../content/capture'
import { captureCompletion } from './captureRunner'
import { SURVIVAL_SCENES } from '../../content/survival'
import { ENDGAME_LESSONS, RULE_SEQUENCE_SCENES } from '../../content/endgame'
import { STRATEGY_LESSONS } from '../../content/strategy'
import { INDEPENDENT_SCENES } from '../../content/independent'
import { WALK_MOVES, WALK_QUESTIONS } from '../../content/walkthrough'
import type { LearningSession } from './learningSession'
import { isLessonDone } from './lessonRunner'
import { survivalCompletion } from './survivalRunner'

export const LEARNING_KEY = 'the-go-room.learning.v1'
export type Completion = 'guided' | 'independent' | 'retry' | 'hint' | 'demo'
export const COMPLETION_LABELS: Record<Completion, string> = {
  guided: '跟着引导完成', independent: '独立完成', retry: '重试后完成', hint: '借助提示完成', demo: '跟着演示完成',
}
export function practiceCompletion(run: { readonly help: number; readonly mistakes: number }): Completion {
  return run.help > 0 ? 'hint' : run.mistakes > 0 ? 'retry' : 'independent'
}

export interface LearningUnit {
  readonly id: string
  readonly page: Exclude<LearningSession['page'], 'home'>
  readonly index: number
  readonly title: string
}
/** 持久化使用带章节前缀的稳定 ID，不保存数组位置、棋盘或答案。 */
export const LEARNING_UNITS: readonly LearningUnit[] = [
  ...LESSONS.map((lesson, index) => ({ id: `rules/${lesson.id}`, page: 'rules' as const, index, title: lesson.title })),
  ...RULE_SEQUENCE_SCENES.map((scene, index) => ({ id: `rule-sequence/${scene.id}`, page: 'rule-sequence' as const, index, title: scene.title })),
  ...SURVIVAL_SCENES.map((scene, index) => ({ id: `survival/${scene.id}`, page: 'survival' as const, index, title: `生存练习 ${scene.course} · ${scene.guided ? '一起练习' : '自己试试'}：${scene.title}` })),
  EYE_LESSON,
  ...CAPTURE_SCENES.map((scene, index) => ({ id: `capture/${scene.id}`, page: 'capture' as const, index, title: `吃子技巧 ${scene.lesson} · ${scene.guided ? '一起练习' : '自己试试'}：${scene.title}` })),
  ...ENDGAME_LESSONS.map((lesson, index) => ({ id: `endgame/${lesson.id}`, page: 'endgame' as const, index, title: lesson.title })),
  DEAD_EXERCISE, PASS_EXERCISE,
  ...STRATEGY_LESSONS.map((lesson, index) => ({ id: `strategy/${lesson.id}`, page: 'strategy' as const, index, title: lesson.title })),
  { id: 'walkthrough/full-game', page: 'walkthrough', index: 0, title: '一盘九路，从头到尾' },
  ...INDEPENDENT_SCENES.map((scene, index) => ({ id: `independent/${scene.id}`, page: 'independent' as const, index, title: `独立练习 · 第 ${index + 1} 题` })),
]
export const COURSE_PROGRESS_UNITS = LEARNING_UNITS.filter(unit => unit.page !== 'rule-sequence')
const PRACTICE_IDS = [...PRACTICE_DANGER_SCENES, ...PRACTICE_RESCUE_SCENES, ...PRIORITY_SCENES, ...LADDER_DEFENSE_SCENES].map((scene) => `practice/${scene.id}`)

export interface LearningProgress {
  readonly version: 1
  readonly completed: Readonly<Record<string, Completion>>
  readonly lastVisited: string | null
}
export function emptyLearningProgress(): LearningProgress { return { version: 1, completed: {}, lastVisited: null } }
export function currentLearningUnit(session: LearningSession): LearningUnit | undefined {
  const index = session.page === 'rules' ? session.rules.index : session.page === 'survival' ? session.sceneIndex
    : session.page === 'rule-sequence' ? session.sequence.sceneIndex : session.page === 'endgame' ? session.endgameIndex
      : session.page === 'capture' ? session.captureIndex : session.page === 'strategy' ? session.strategyIndex : session.page === 'independent' ? session.independentIndex : 0
  return LEARNING_UNITS.find((unit) => unit.page === session.page && unit.index === index)
}
const RANK: Record<Completion, number> = { demo: 0, hint: 1, guided: 2, retry: 2, independent: 3 }

/** 只记录已达到课程完成条件的结果；跳过与重做都不会抹去以前的最好记录。 */
export function recordLearningProgress(progress: LearningProgress, session: LearningSession, options: { readonly visit?: boolean } = {}): LearningProgress {
  let completed = progress.completed
  function record(id: string, mode: Completion) {
    if (completed[id] === undefined || RANK[mode] > RANK[completed[id]]) completed = { ...completed, [id]: mode }
  }
  if (isLessonDone(session.rules.run)) record(`rules/${session.rules.run.lesson.id}`, 'guided')
  session.sequence.solved.forEach((index) => record(`rule-sequence/${RULE_SEQUENCE_SCENES[index].id}`, 'guided'))
  session.runs.forEach((run) => { if (run.stage === 'done') record(`survival/${run.scene.id}`, survivalCompletion(run)) })
  if (session.eyes.diagram === 1 && session.eyes.tried) record(EYE_LESSON.id, 'guided')
  if (passCheckDone(session.passCheck)) record(PASS_EXERCISE.id, session.passCheck.retried ? 'retry' : 'independent')
  if (session.deadCheck.stage === 'done') record(DEAD_EXERCISE.id, session.deadCheck.retried ? 'retry' : 'independent')
  session.captureRuns.forEach((run) => { if (run.stage === 'done') record(`capture/${run.scene.id}`, captureCompletion(run)) })
  session.endgameRuns.forEach((run) => { if (run.done) record(`endgame/${run.lesson.id}`, run.assisted ? 'hint' : 'guided') })
  session.strategyRuns.forEach((run) => { if (run.done) record(`strategy/${run.lesson.id}`, 'guided') })
  if (session.walk.furthest === WALK_MOVES.length && WALK_QUESTIONS.every((question) => session.walk.answered.includes(question.step))) record('walkthrough/full-game', 'guided')
  session.independentRuns.forEach((run) => {
    if (run.stage === 'done') record(`independent/${run.scene.id}`, practiceCompletion(run))
  })
  session.practiceDangerRuns.forEach((run) => { if (run.stage === 'done') record(`practice/${run.scene.id}`, survivalCompletion(run)) })
  for (const run of [...session.practiceRescueRuns, ...session.priorityRuns]) {
    if (run.stage === 'done') record(`practice/${run.scene.id}`, practiceCompletion(run))
  }
  session.ladderDefenseRuns.forEach((run) => { if (run.stage === 'done') record(`practice/${run.scene.id}`, defenseCompletion(run)) })
  const lastVisited = options.visit === false ? progress.lastVisited : currentLearningUnit(session)?.id ?? progress.lastVisited
  return completed === progress.completed && lastVisited === progress.lastVisited ? progress : { version: 1, completed, lastVisited }
}

/** 未完成则回到该题；已完成则从后面寻找下一道未完成题，全部完成后回看最近一课。 */
export function continueLearningUnit(progress: LearningProgress): LearningUnit | undefined {
  const last = LEARNING_UNITS.findIndex((unit) => unit.id === progress.lastVisited)
  if (last < 0) return LEARNING_UNITS.some((unit) => progress.completed[unit.id]) ? COURSE_PROGRESS_UNITS.find((unit) => !progress.completed[unit.id]) : undefined
  if (!progress.completed[LEARNING_UNITS[last].id]) return LEARNING_UNITS[last]
  const ordered = [...LEARNING_UNITS.slice(last + 1), ...LEARNING_UNITS.slice(0, last)]
  const readingComparison = LEARNING_UNITS[last].page === 'rule-sequence'
  if (readingComparison) {
    const other = ordered.find(unit => unit.page === 'rule-sequence' && !progress.completed[unit.id])
    if (other) return other
  }
  const remaining = ordered.filter(unit => unit.page !== 'rule-sequence' && !progress.completed[unit.id])
  return remaining.find(unit => {
    if (unit.page === 'dead-check' || unit.page === 'pass-check') return false
    if (unit.page === 'survival') return SURVIVAL_SCENES[unit.index].guided
    if (unit.page === 'capture') return CAPTURE_SCENES[unit.index].guided
    return true
  }) ?? remaining[0] ?? LEARNING_UNITS[last]
}

function object(value: unknown): value is Record<string, unknown> { return typeof value === 'object' && value !== null && !Array.isArray(value) }
export function parseLearningProgress(raw: string): LearningProgress | null {
  try {
    if (raw.length > 50000) return null
    const value: unknown = JSON.parse(raw)
    if (!object(value) || value.version !== 1 || !object(value.completed)
      || (value.lastVisited !== null && typeof value.lastVisited !== 'string')) return null
    const completed: Record<string, Completion> = {}
    for (const id of [...LEARNING_UNITS.map((unit) => unit.id), ...PRACTICE_IDS]) {
      const mode = value.completed[id]
      if (mode === undefined) continue
      if (typeof mode !== 'string' || !Object.hasOwn(COMPLETION_LABELS, mode)) return null
      completed[id] = mode as Completion
    }
    return { version: 1, completed, lastVisited: LEARNING_UNITS.some((unit) => unit.id === value.lastVisited) ? value.lastVisited as string : null }
  } catch { return null }
}
interface LearningStorage { getItem(key: string): string | null; setItem(key: string, value: string): void }
export function readLearningProgress(storage: LearningStorage): { progress: LearningProgress; message: string | null } {
  try {
    const raw = storage.getItem(LEARNING_KEY)
    if (raw === null) return { progress: emptyLearningProgress(), message: null }
    const progress = parseLearningProgress(raw)
    if (progress) return { progress, message: null }
    return { progress: emptyLearningProgress(), message: '学习记录格式不兼容或已损坏，暂时从头开始；仍可正常学习。' }
  } catch {
    return { progress: emptyLearningProgress(), message: '无法读取此浏览器的学习记录，本次仍可正常学习。' }
  }
}
export function writeLearningProgress(storage: LearningStorage, progress: LearningProgress): boolean {
  try { storage.setItem(LEARNING_KEY, JSON.stringify(progress)); return true } catch { return false }
}
