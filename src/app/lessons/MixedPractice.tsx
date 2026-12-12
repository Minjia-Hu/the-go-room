import { useLayoutEffect, useRef, useState } from 'react'
import { INDEPENDENT_SCENES, type IndependentScene } from '../../content/independent'
import { PRACTICE_RESCUE_SCENES } from '../../content/practiceExtras'
import { getGroup, type Point } from '../../engine'
import { Board } from '../board/Board'
import { BoardLayout } from '../board/BoardLayout'
import type { BoardMark } from '../board/marks'
import { REJECTIONS } from '../play/match'
import { LessonFeedback } from './LessonFeedback'
import { independentTrial, startIndependent } from './independentRunner'

const pool = [...INDEPENDENT_SCENES, ...PRACTICE_RESCUE_SCENES]

function drawRound(previous: readonly IndependentScene[] = []) {
  const scenes = ['extend', 'capture', 'connect'].map(kind => {
    const choices = pool.filter(scene => scene.kind === kind && !previous.includes(scene))
    return choices[Math.floor(Math.random() * choices.length)]
  })
  for (let i = scenes.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const picked = scenes[i]
    scenes[i] = scenes[j]
    scenes[j] = picked
  }
  return scenes
}

export function MixedPractice({ onExit }: { onExit: () => void }) {
  const [scenes, setScenes] = useState(() => drawRound())
  const [index, setIndex] = useState(0)
  const [firstTry, setFirstTry] = useState(0)
  const last = index === scenes.length - 1
  function advance(clean: boolean) {
    if (last) {
      setScenes(drawRound(scenes))
      setFirstTry(0)
      setIndex(0)
    } else {
      setFirstTry(firstTry + Number(clean))
      setIndex(index + 1)
    }
  }
  return <div className="practice-exercise">
    <div className="learning-toolbar mixed-toolbar">
      <span>练 · 综合练习</span>
      <button className="text-button" onClick={onExit}>返回练习列表</button>
    </div>
    <MixedQuestion key={scenes[index].id} scene={scenes[index]} index={index} total={scenes.length}
      firstTry={firstTry} onNext={advance} />
  </div>
}

interface QuestionProps {
  scene: IndependentScene
  index: number
  total: number
  firstTry: number
  onNext: (clean: boolean) => void
}

function MixedQuestion({ scene, index, total, firstTry, onNext }: QuestionProps) {
  const [run] = useState(() => startIndependent(scene))
  const [point, setPoint] = useState<Point | null>(null)
  const [view, setView] = useState<'before' | 'after' | 'reply'>('before')
  const [help, setHelp] = useState(0)
  const [retried, setRetried] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    title.current?.focus({ preventScroll: true })
    document.documentElement.scrollTop = 0
    document.body.scrollTop = 0
  }, [])
  const trial = point && independentTrial(run, point)
  const after = trial?.result.ok ? trial.result.state : null
  // 综合题只看实际结果，能解围的其他走法也算对。
  const solved = !!trial?.group && trial.group.liberties.length >= 2
  const clean = help === 0 && !retried
  const last = index === total - 1
  const game = view === 'reply' && trial?.reply ? trial.reply : view === 'after' && after ? after : run.game
  const move = game.history.at(-1)
  const group = getGroup(game.board, scene.target)
  const marks: BoardMark[] = []
  if (help >= 1 || after) group?.stones.forEach(point => marks.push({ point, kind: 'target' }))
  if (after || help >= 2) group?.liberties.forEach(point => marks.push({ point, kind: 'liberty' }))
  if (move?.kind === 'play') move.captured.forEach(point => marks.push({ point, kind: 'captured' }))
  if (help === 3 && !after) marks.push({ point: scene.example, kind: 'label', text: 'A' })

  function choose(p: Point) {
    if (after) return
    setPoint(p)
    setView('after')
    if (trial) setRetried(true)
  }
  function retry() {
    setRetried(true)
    setPoint(null)
    setView('before')
  }
  function feedback() {
    if (!trial) return [null, '圈出的黑棋只剩一口气。', '看红点周围，怎样让整块黑棋多出气？', '试试在 A 落子，再数一数气。'][help]
    if (!trial.result.ok) return REJECTIONS[trial.result.reason]
    if (view === 'reply') return '白棋占住最后一口气，提走了这块黑棋。'
    if (view === 'before') return '落子前，圈出的黑棋只有一口气。'
    if (!solved) return '圈出的黑棋仍然只有一口气。再找找别的落点。'
    const before = getGroup(run.game.board, scene.target)!
    const action = trial.captured ? `提走 ${trial.captured} 颗白棋，腾出了空点`
      : trial.group!.stones.length > before.stones.length + 1 ? '两块黑棋连在一起，可以共用气' : '黑棋向外伸，接触到更多空点'
    return `${action}。这块棋从 1 口气增加到 ${trial.group!.liberties.length} 口气。`
  }
  return <BoardLayout
    heading={<>
      <p className="eyebrow">第 {index + 1} 题 / 共 {total} 题</p>
      <h2 ref={title} tabIndex={-1}>{solved ? last ? '本轮完成' : '黑棋暂时脱险了' : '轮到黑棋，你下在哪里？'}</h2>
      {solved && <p className="turn">{last ? `独立答对 ${firstTry + Number(clean)} / ${total} 题` : clean ? '独立完成' : help ? '借助提示完成' : '重试后完成'}</p>}
    </>}
    board={<>
      <Board board={game.board} marks={marks} disabled={!!after} ghostColor="black"
        lastMove={move?.kind === 'play' ? move.point : null} onPointClick={choose} />
      <p className="board-caption">{view === 'reply' ? '白棋回应' : after && view === 'after' ? '黑棋落子后' : '九路 · 黑先'}</p>
    </>}
    feedback={<LessonFeedback message={feedback()} kind={solved ? 'success' : 'hint'} />}
    primary={<div className="actions mixed-actions">
      {solved && <button className="button" onClick={() => onNext(clean)}>{last ? '再练三题' : '下一题'}</button>}
      {solved && <button className="text-button" onClick={() => setView(view === 'before' ? 'after' : 'before')}>{view === 'before' ? '看落子后' : '看原图'}</button>}
      {!solved && after && <button className="button" onClick={retry}>回到原图再试</button>}
      {!solved && trial?.reply && view !== 'reply' && <button className="text-button" onClick={() => setView('reply')}>看白棋怎样提</button>}
      {!after && help < 3 && <button className="text-button" onClick={() => { if (point) retry(); setHelp(help + 1) }}>
        {['给点提示', '看看还剩几口气', '标出一种下法'][help]}
      </button>}
    </div>}
  >{null}</BoardLayout>
}
