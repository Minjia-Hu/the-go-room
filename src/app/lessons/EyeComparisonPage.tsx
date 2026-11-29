import { CHANGED_STONE, EYE_A, EYE_B, EYE_LESSON, eyeExamples } from '../../content/lifeAndDeath'
import { samePoint } from '../../engine'
import { Board } from '../board/Board'
import { BoardLayout } from '../board/BoardLayout'
import type { BoardMark } from '../board/marks'
import { LessonTitle } from './LessonTitle'
import { LessonFeedback } from './LessonFeedback'
import { startEyes, type EyeRun } from './lifeAndDeathRuns'

interface Props { run: EyeRun; onChange: (run: EyeRun) => void; onNext: () => void }
export function EyeComparisonPage({ run, onChange, onNext }: Props) {
  const { diagram, prediction, tried } = run
  const { board, trial } = eyeExamples[diagram]
  const resultBoard = tried && trial.result.ok ? trial.result.state.board : board
  const captured = tried && trial.captured.length > 0
  const marks: BoardMark[] = [{ point: EYE_B, kind: 'label', text: 'B' }]
  if (!captured) marks.push({ point: EYE_A, kind: 'label', text: 'A' })
  if (diagram === 1 && !tried) marks.push({ point: CHANGED_STONE, kind: 'ring' })
  if (captured) trial.captured.forEach(point => marks.push({ point, kind: 'captured' }))
  const outcome = captured
    ? `白棋在 A 提走了左上角 ${trial.captured.length} 颗黑子。围住 A 的黑棋已经断开，这个假眼护不住它们。`
    : '白棋下不进 A。黑棋连成一块，还有 B 这口气。白棋自己没有气。下在 B 也一样，这两个真眼保住了黑棋。'
  return <BoardLayout
    heading={<><p className="eyebrow">第 5 课 · 图 {diagram + 1} / 2</p><LessonTitle title={EYE_LESSON.title} />
      {diagram === 1 && !tried && <p className="small">和上一图相比，圈出的那颗棋换成了白棋。</p>}
      {prediction === null ? <div className="study-question"><p className="turn">这块黑棋能靠 A 和 B 活下来吗？</p>
        <div className="actions">{[true, false].map(answer => <button key={String(answer)} className="button button--ghost"
          onClick={() => onChange({ ...run, prediction: answer, notice: null })}>{answer ? '两个都是真眼' : 'A 是假眼'}</button>)}</div></div>
        : !tried && <p className="turn">点 A，替白棋试下这一手。</p>}</>}
    board={<Board board={resultBoard} marks={marks} lastMove={captured ? EYE_A : null}
      disabled={prediction === null || tried} onPointClick={point => onChange(samePoint(point, EYE_A)
        ? { ...run, tried: true, notice: null } : { ...run, notice: '这次试下的位置是 A。' })} />}
    feedback={(tried || run.notice) && <LessonFeedback message={tried ? (prediction === !trial.result.ok ? '判断正确。' : '再对照一下。') + outcome : run.notice} />}
    primary={tried && (diagram === 0
      ? <button className="button" onClick={() => onChange({ ...startEyes(), diagram: 1 })}>换一颗棋，再判断</button>
      : <button className="button" onClick={onNext}>下一章 · 吃掉对方的棋 →</button>)}>
    {(prediction !== null || diagram === 1) && <button className="text-button" onClick={() => onChange(startEyes())}>重看第一图</button>}
  </BoardLayout>
}
