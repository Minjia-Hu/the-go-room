import type { Lesson } from './types'

export type { Lesson, LessonStep, PlaceStep, PointHint, SelectStep } from './types'

const EMPTY_9 = ['.........', '.........', '.........', '.........', '.........', '.........', '.........', '.........', '.........']

const koTake = { x: 4, y: 3 }
const whiteCapture = { x: 3, y: 3 }
const threat = { x: 6, y: 8 }
const reply = { x: 5, y: 7 }

export const LESSONS: readonly Lesson[] = [
  {
    id: 'place',
    title: '落子',
    intro: '围棋的棋子下在线和线的交叉点上,不是格子里。黑棋先下,下了就不能再移动。',
    rows: EMPTY_9,
    toPlay: 'black',
    steps: [
      {
        kind: 'place',
        goal: '在棋盘上任意一个交叉点下一颗黑子。',
        accept: 'any-legal',
        fallbackHint: '请点一个空的交叉点。',
        success: '这就是落子。接下来认识棋子的"气"。',
      },
    ],
  },
  {
    id: 'liberties',
    title: '气',
    intro: '紧挨着棋子的上下左右空点叫"气"。相连的同色棋子是一块,共用所有的气。斜着的点不算。',
    rows: ['.........', '.........', '.........', '....O....', '....XX...', '.........', '.........', '.........', '.........'],
    toPlay: 'black',
    highlight: [
      { x: 4, y: 4 },
      { x: 5, y: 4 },
    ],
    steps: [
      {
        kind: 'select',
        goal: '点出被圈起来的这块黑棋的所有气。白子占住的点不算。',
        targets: [
          { x: 3, y: 4 },
          { x: 6, y: 4 },
          { x: 5, y: 3 },
          { x: 4, y: 5 },
          { x: 5, y: 5 },
        ],
        wrongHint: '这个点不是这块棋的气。气是紧挨着棋子上下左右的空点,斜着的和被对方占住的都不算。',
        success: '这块棋有 5 口气。白子占住了一口,所以不是 6 口。气全部被占住,棋子就会被提走。',
      },
    ],
  },
  {
    id: 'capture',
    title: '提子',
    intro: '当一颗棋子或一块相连的棋失去所有气时，就会被拿走。这叫“提子”。',
    rows: ['.........', '.........', '.........', '....X....', '...XO....', '....X....', '.........', '.........', '.........'],
    toPlay: 'black',
    highlight: [{ x: 4, y: 4 }],
    steps: [
      {
        kind: 'place',
        goal: '圈起来的白子只剩最后一口气了。下在那里,把它提掉。',
        accept: [{ x: 5, y: 4 }],
        fallbackHint: '找一找白子紧挨着的空点,它只剩一个了。',
        success: '白子的最后一口气没了,被提走了。提掉的子不会再回到棋盘上。',
      },
    ],
  },
  {
    id: 'suicide',
    title: '禁入点',
    intro: '落子之后自己的棋至少要有一口气,除非这一手能提掉对方的子。一下去就没气、又提不了子的点,叫"禁入点",不能下。',
    rows: ['.........', '..O......', '.O.O.....', '..O......', '.........', '.....O...', '....O.O..', '.........', '.........'],
    toPlay: 'black',
    highlight: [
      { x: 2, y: 2 },
      { x: 5, y: 6 },
    ],
    steps: [
      {
        kind: 'place',
        goal: '两个标记点里,只有一个能下。试试看。',
        accept: [{ x: 5, y: 6 }],
        fallbackHint: '请在两个标记点里选一个。',
        rejectHints: {
          suicide: '这里是禁入点:下进去黑子一口气也没有,又提不掉任何白子,所以不能下。换另一个试试。',
        },
        success: '这里下面还有一口气,可以下。记住:落子后至少要有一口气,或者能提掉对方的子。',
      },
    ],
  },
  {
    id: 'ko',
    title: '劫',
    intro: '白刚提走一颗黑子。看看黑棋怎样争回这个点。',
    rows: ['.........', '.........', '...XO....', '..X.XO...', '...XO....', '.........', '......XX.', '......OOX', '.......X.'],
    toPlay: 'white',
    setupMoves: [whiteCapture],
    steps: [
      {
        kind: 'place', goal: '执黑点 A，试着马上提回白子。',
        marker: { point: koTake, text: 'A' }, accept: [],
        expectReject: { point: koTake, reason: 'repeated-position' },
        fallbackHint: '先试试在刚被提子的位置提回去。',
        success: '马上提回会让全盘回到白棋落子前，所以这一手不能下。这就是劫。',
      },
      {
        kind: 'place', goal: '黑棋换到右下角，在 B 叫吃两颗白子。',
        marker: { point: threat, text: 'B' }, accept: [threat],
        fallbackHint: '找右下角的 B，让相连的两颗白子只剩一口气。',
        success: '如果白棋不救，黑棋下一手就能提走这两子。这样的威胁叫劫材。',
      },
      {
        kind: 'place', goal: '换执白棋，在 C 长出一手，救出这两子。',
        marker: { point: reply, text: 'C' }, accept: [reply],
        fallbackHint: '点 C，让这两颗白子向左长出新的气。',
        success: '白棋应了劫。右下角多了黑白各一子，全盘已经变了。',
      },
      {
        kind: 'place', goal: '现在执黑，再试一次在 A 提回。',
        marker: { point: koTake, text: 'A' }, accept: [koTake],
        fallbackHint: '回到上方的 A，试着提回刚才那颗白子。',
        success: '这次提回成功。现在轮到白棋，白棋也不能立刻回提。',
      },
      {
        kind: 'variation', goal: '如果白棋不救右下角，会怎样？',
        button: '回到黑棋找劫材之后', setupMoves: [whiteCapture, threat],
      },
      {
        kind: 'place', goal: '这次执白点 A，填住劫口。',
        marker: { point: koTake, text: 'A' }, accept: [koTake],
        fallbackHint: '在上方的 A 补一颗白子。',
        success: '白棋填住了劫口，黑棋已经提不回来。右下角的两颗白子还有一口气。',
      },
      {
        kind: 'place', goal: '执黑点 C，兑现刚才的威胁。',
        marker: { point: reply, text: 'C' }, accept: [reply],
        fallbackHint: '看看右下角两颗白子的最后一口气。',
        success: '黑棋提走了右下两颗白子。白棋救这两子，黑棋就能回提劫；白棋填劫，黑棋就能吃这两子。',
      },
    ],
  },
]
