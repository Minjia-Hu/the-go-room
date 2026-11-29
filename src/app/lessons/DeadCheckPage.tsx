import { captureDead, DEAD_EXERCISE, deadGroup, lastLiberty, scoringPosition } from '../../content/lifeAndDeath'
import { getGroup, samePoint } from '../../engine'
import type { Point } from '../../engine'
import { Board } from '../board/Board'
import type { BoardMark } from '../board/marks'
import { BoardLayout } from '../board/BoardLayout'
import type { PracticeLabels } from './practiceCatalog'
import { LessonFeedback } from './LessonFeedback'
import { startDeadCheck, type DeadCheckRun } from './lifeAndDeathRuns'

interface Props { run: DeadCheckRun; onChange: (run: DeadCheckRun) => void; onNext: () => void; nextLabel: string; practice?: PracticeLabels }
export function DeadCheckPage({ run, onChange, onNext, nextLabel, practice }: Props) {
  const { stage } = run
  const selected = run.selected && getGroup(scoringPosition, run.selected)
  const marks: BoardMark[] = stage === 'done' ? captureDead.captured.map(point => ({ point, kind: 'captured' }))
    : (selected?.stones ?? []).map(point => ({ point, kind: 'dead' }))
  function select(point: Point) {
    if (stage === 'verify') {
      if (!samePoint(lastLiberty, point)) return onChange({ ...run, retried: true, message: '沿着标记的白棋找一找，哪里还留着一口气？' })
      onChange({ ...run, stage: 'done', message: `黑棋收紧最后一口气，提走了这 ${captureDead.captured.length} 颗白子。白棋自己填这里也没有气，提不到黑子。上方白棋留有两个真眼，可以保留。` })
      return
    }
    const group = getGroup(scoringPosition, point)
    if (group?.color !== 'white') return onChange({ ...run, message: '点一颗白子，就能选中它所在的整块棋。' })
    const deselect = selected?.stones.some(stone => samePoint(point, stone))
    onChange({ ...run, selected: deselect ? null : point, message: null })
  }
  function confirm() {
    const point = run.selected
    if (!point) return
    if (deadGroup.stones.some(stone => samePoint(stone, point))) {
      onChange({ ...run, stage: 'verify', message: null })
    } else {
      onChange({ ...run, selected: null, retried: true, message: '这块白棋有两个分开的眼。黑棋填任何一个都提不走它，再看看另一块。' })
    }
  }
  return <BoardLayout
    heading={<><p className="eyebrow">{practice?.eyebrow ?? '第 4 课 · 自己试试'}</p><h2>{DEAD_EXERCISE.title}</h2>
      <p className="turn">{stage === 'mark' ? '两块白棋都被围住了。点出该标为死子的那一块。'
        : stage === 'verify' ? '现在执黑，试着用一手提走标记的白棋。' : '死活已核对'}</p></>}
    board={<><Board board={stage === 'done' && captureDead.result.ok ? captureDead.result.state.board : scoringPosition} marks={marks}
      lastMove={stage === 'done' ? lastLiberty : null} disabled={stage === 'done'} onPointClick={select} />{practice && <p className="board-caption">{practice.figure}</p>}</>}
    feedback={run.message && <LessonFeedback message={run.message} />}
    primary={stage === 'mark' && selected ? <button className="button" onClick={confirm}>确认标记</button>
      : stage === 'done' && <button className="button" onClick={onNext}>{nextLabel}</button>}>
    {(run.selected || run.retried) && <button className="text-button" onClick={() => onChange(startDeadCheck())}>重做这一题</button>}
  </BoardLayout>
}
