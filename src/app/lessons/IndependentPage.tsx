import { LessonFeedback } from './LessonFeedback'
import { Board } from '../board/Board'
import { BoardLayout } from '../board/BoardLayout'
import { answerIndependent, confirmIndependent, independentHint, independentPoint, independentReasons, independentView, startIndependent } from './independentRunner'
import type { IndependentRun } from './independentRunner'

interface Props { readonly practiceTitle?: string; readonly nextLabel?: string; readonly run: IndependentRun; readonly index: number; readonly onChange: (run: IndependentRun) => void; readonly onNext: () => void; readonly allDone: boolean }
export function IndependentPage({ run, index, onChange, onNext, allDone, nextLabel, practiceTitle }: Props) {
  const view = independentView(run)
  const goal = run.scene.kind === 'capture' ? '试着用提子帮助目标黑棋，让它至少有两口气。' : run.scene.kind === 'connect' ? '把目标黑棋直线连接到旁边另一块黑棋，让整块至少有两口气。' : '选一手让目标黑块至少有两口气，先处理眼前危险。'
  return <BoardLayout
      legend={<p className="small">{view.marks.length ? '橙圈：关注棋块 · 小空心圈：气 · 虚线小圈：被提走的位置' : '不按棋子多少判断危险，要数整块棋的气'}</p>}
      feedback={run.message && <LessonFeedback message={run.message} />}
      heading={<>
        {!practiceTitle && <p className="eyebrow">独立练习 / 第 {index + 1} 题，共六题</p>}
        <h2>{practiceTitle ?? '这次，自己找出一手'}</h2>
        <p className="turn">{run.stage === 'find' ? '点一下只剩一口气的那块黑棋。' : run.stage === 'move' ? goal : run.stage === 'reason' ? '这手棋为什么有用？' : view.completion}</p>
        {(run.stage === 'find' || run.stage === 'move') && run.help < 2 && <button className="text-button hint-button" onClick={() => onChange(independentHint(run))}>
          {run.help === 0 ? '给我一点思路' : '标出需要观察的棋块'}
        </button>}
        {run.stage === 'reason' && <div className="reason-choices">{independentReasons(run).map((reason, reasonIndex) => <button key={reason} className="button button--ghost" onClick={() => onChange(answerIndependent(run, reasonIndex))}>{reason}</button>)}</div>}
      </>}
      board={<>
      <Board board={view.game.board} marks={view.marks} disabled={run.stage === 'reason' || run.stage === 'done' || run.view === 'reply'} ghostColor={run.stage === 'move' && run.view !== 'reply' ? 'black' : null} onPointClick={(point) => onChange(independentPoint(run, point))} />
      <p className="board-caption">{run.view === 'reply' ? '反例演示：白棋占住最后一气，目标黑棋被提走' : run.point && run.view === 'after' ? '试下结果 · 从题目原图计算，不写正式棋谱' : '题目原图 · 你执黑'}</p>
    </>}
      primary={view.trial?.result.ok && <>{(run.stage === "move" && (!run.message || run.view === "reply")) && <p className="board-brief">{run.view === "reply" ? "白棋填住最后一口气，提走了目标黑棋。回到原图再试。" : `试下后目标有 ${view.trial.group?.liberties.length ?? 0} 口气，提走 ${view.trial.captured} 颗白棋。${view.trial.meetsGoal ? "这手完成了本题目标。" : "这手还没有完成本题目标。"}`}</p>}<div className="actions">
        {run.stage === 'move' && <><button className="button" disabled={run.view !== 'after'} onClick={() => onChange(confirmIndependent(run))}>确认这一手</button><button className="text-button" onClick={() => onChange({ ...run, point: null, view: 'before', message: null })}>回到原图重试</button></>}</div><div className="actions">
        {run.view !== 'before' && <button className="button button--ghost" onClick={() => onChange({ ...run, view: 'before' })}>看原图</button>}
        {run.view !== 'after' && <button className="button button--ghost" onClick={() => onChange({ ...run, view: 'after' })}>看试下结果</button>}
        {run.view !== 'reply' && view.trial.reply && <button className="button button--ghost" onClick={() => onChange({ ...run, view: 'reply' })}>看白棋怎样提</button>}
      </div></>}
    >
      {run.stage === 'done' && <div className="actions next-lesson"><button className="button" onClick={onNext}>{nextLabel ?? (allDone ? '去陪练试试' : index === 5 ? '回到未完成的题' : '下一道独立练习')}</button></div>}
      {(run.stage !== 'find' || run.mistakes > 0) && <div className="restart"><button className="text-button" onClick={() => onChange(startIndependent(run.scene))}>重做这一题</button></div>}
    </BoardLayout>
}
