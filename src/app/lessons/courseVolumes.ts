import { PASS_EXERCISE } from '../../content/passCheck'
import { EYE_LESSON, DEAD_EXERCISE } from '../../content/lifeAndDeath'
import { CAPTURE_SCENES } from '../../content/capture'
import { SURVIVAL_SCENES } from '../../content/survival'
import { LEARNING_UNITS, type LearningUnit } from './learningProgress'

interface Entry {
  readonly unit: LearningUnit
  readonly title: string
  readonly tag?: '练习' | '慢镜头' | '独立练习'
}
interface Group {
  readonly label?: string
  readonly entries: readonly Entry[]
}
export interface CourseVolume {
  readonly number: string
  readonly title: string
  readonly count: string
  readonly groups: readonly Group[]
}

function units(page: LearningUnit['page']) {
  return LEARNING_UNITS.filter(unit => unit.page === page)
}

function paired(page: 'survival' | 'capture'): Group[] {
  const lessons = units(page).map(unit => {
    const scene = page === 'survival' ? SURVIVAL_SCENES[unit.index] : CAPTURE_SCENES[unit.index]
    return { unit, scene, number: 'course' in scene ? scene.course : scene.lesson }
  })
  return lessons.filter(({ scene }) => scene.guided).map(lesson => ({
    label: `第 ${lesson.number} 课：${lesson.scene.title}`,
    entries: lessons.filter(({ number }) => number === lesson.number).map(({ unit, scene, number }) =>
      scene.guided ? { unit, title: `${number}. ${scene.title}` } : { unit, title: scene.title, tag: '练习' }),
  }))
}

function numbered(page: 'endgame' | 'strategy'): Group[] {
  return units(page).map(unit => ({ entries: [
    { unit, title: `${unit.index + 1}. ${unit.title}` },
    ...(unit.id === 'endgame/ending' ? [DEAD_EXERCISE, PASS_EXERCISE].map(exercise => ({ unit: exercise, title: exercise.title, tag: '练习' as const })) : []),
  ] }))
}

export const COURSE_VOLUMES: readonly CourseVolume[] = [
  { number: '壹', title: '认识规则', count: '五课', groups: units('rules').map(unit => ({
    entries: [
      { unit, title: `${unit.index + 1}. ${unit.title}` },
      ...(unit.id === 'rules/suicide' ? units('rule-sequence').map(scene => ({
        unit: scene, title: scene.title, tag: '慢镜头' as const,
      })) : []),
    ],
  })) },
  { number: '贰', title: '保住自己的棋', count: '五课', groups: [...paired('survival'), { entries: [{ unit: EYE_LESSON, title: `5. ${EYE_LESSON.title}` }] }] },
  { number: '叁', title: '吃掉对方的棋', count: '五课', groups: paired('capture') },
  { number: '肆', title: '围地与终局', count: '四课', groups: numbered('endgame') },
  { number: '伍', title: '九路策略入门', count: '三课', groups: numbered('strategy') },
  { number: '陆', title: '从看懂到自己下', count: '一盘 · 六题', groups: [
    { entries: units('walkthrough').map(unit => ({ unit, title: unit.title })) },
    { entries: units('independent').map(unit => ({ unit, title: `第 ${unit.index + 1} 题`, tag: '独立练习' })) },
  ] },
]

export function volumeFor(unit: LearningUnit) {
  return COURSE_VOLUMES.find(volume => volume.groups.some(group => group.entries.some(entry => entry.unit.id === unit.id)))!
}

export function unitLocation(unit: LearningUnit) {
  const volume = volumeFor(unit)
  const prefix = `卷${volume.number}`
  if (unit.page === 'walkthrough') return `${prefix} · 整盘讲解`
  if (unit.page === 'independent') return `${prefix} · 第 ${unit.index + 1} 题`
  const group = volume.groups.findIndex(group => group.entries.some(entry => entry.unit.id === unit.id))
  const entry = volume.groups[group].entries.find(entry => entry.unit.id === unit.id)!
  const lesson = `${prefix}第 ${group + 1} 课`
  if (entry.tag === '慢镜头') return `${lesson} · 慢镜头 ${unit.index + 1}`
  return entry.tag === '练习' ? `${lesson} · 自己试试` : lesson
}

/** 课内目录保留配套题；首页按课展示，并按同一组条目统计进度。 */
export function homeVolume(volume: CourseVolume): CourseVolume {
  return { ...volume, groups: volume.groups.map(group => ({
    ...group, entries: group.entries.filter(entry => entry.tag !== '练习' && entry.tag !== '慢镜头'),
  })) }
}
