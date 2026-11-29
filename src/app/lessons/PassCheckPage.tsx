import { PASS_DIAGRAMS, PASS_EXERCISE, passCheckDone, startPassCheck } from '../../content/passCheck'
import type { PassCheckRun, PassChoice } from '../../content/passCheck'
import { Board } from '../board/Board'
import { BoardLayout } from '../board/BoardLayout'
import { LessonFeedback } from './LessonFeedback'

interface Props {
  run: PassCheckRun
  onChange: (next: PassCheckRun) => void
  onNext: () => void
  nextLabel: string
}
export function PassCheckPage({ run, onChange, onNext, nextLabel }: Props) {
  const diagram = PASS_DIAGRAMS[run.diagram]
  const outcome = run.choice && diagram[run.choice]
  const last = outcome?.game.history.at(-1)
  function choose(choice: PassChoice) {
    onChange({ ...run, choice, retried: run.retried || choice !== diagram.correct })
  }
  return <BoardLayout
    heading={<><p className="eyebrow">第 {run.diagram + 1} 图 / 共 2 图 · 黑先</p>
      <h2>{PASS_EXERCISE.title}</h2>
      {!outcome && <div className="study-question"><p className="turn">双方的棋都活着。黑棋要在 A 补一手吗？</p>
        <div className="actions"><button className="button button--ghost" onClick={() => choose('fill')}>补在 A</button>
          <button className="button button--ghost" onClick={() => choose('pass')}>停一手</button></div></div>}</>}
    board={<Board board={(outcome?.game ?? diagram.initial).board} disabled
      lastMove={last?.kind === 'play' ? last.point : null}
      marks={outcome ? [] : [{ kind: 'label', point: diagram.point, text: 'A' }]} />}
    feedback={outcome && <LessonFeedback message={outcome.message} kind={run.choice === diagram.correct ? 'success' : 'hint'} />}
    primary={outcome && (run.choice !== diagram.correct
      ? <button className="button" onClick={() => onChange({ ...run, choice: null })}>回到原图再选</button>
      : passCheckDone(run) ? <button className="button" onClick={onNext}>{nextLabel}</button>
        : <button className="button" onClick={() => onChange({ ...run, diagram: 1, choice: null })}>看第二图</button>)}>
    {(outcome || run.diagram === 1) && <button className="text-button" onClick={() => onChange(startPassCheck())}>重做这一题</button>}
  </BoardLayout>
}
