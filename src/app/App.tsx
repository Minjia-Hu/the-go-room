import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { InkMark } from './InkMark'
import { openPracticeItem, type PracticeTarget } from './lessons/practiceCatalog'
import { PracticePage } from './lessons/PracticePage'
import { LearningPage } from './lessons/LearningPage'
import { createLearningSession, openLearningUnit } from './lessons/learningSession'
import type { LearningSession } from './lessons/learningSession'
import { currentLearningUnit, LEARNING_UNITS, emptyLearningProgress, readLearningProgress, recordLearningProgress, writeLearningProgress } from './lessons/learningProgress'
import type { LearningProgress } from './lessons/learningProgress'
import { PlayPage } from './play/PlayPage'
import { createPlaySession } from './play/session'
import { loadActiveGame, saveActiveGame } from './play/autosave'
import { readCoaching, writeCoaching } from './play/preferences'
import type { Match } from './play/match'
import { ReplayPage } from './replay/ReplayPage'
import { createRecordId, prependGame, readGames, saveRecord, writeGames } from './replay/records'
import type { SavedGame } from './replay/records'
import { usePage } from './router'
import type { Page } from './router'

// 导航用单字，完整名称作为无障碍名称和悬停提示。
const NAV: readonly { page: Page; label: string; glyph: string }[] = [
  { page: 'lessons', label: '教学', glyph: '学' },
  { page: 'practice', label: '练习', glyph: '练' },
  { page: 'play', label: '对局', glyph: '弈' },
  { page: 'replay', label: '复盘', glyph: '复' },
]

export function App() {
  const { page, lessonId, navigate } = usePage()
  const [activePractice, setActivePractice] = useState<PracticeTarget>(null)
  const [catalogVisit, setCatalogVisit] = useState(0)
  // 离开练习后，下次从导航或浏览器历史进入时先显示题目列表。
  if (page !== 'practice' && activePractice !== null) setActivePractice(null)
  useLayoutEffect(() => {
    document.documentElement.scrollTop = 0
    document.body.scrollTop = 0
  }, [page])
  const [loadedLearning] = useState(() => {
    try { return readLearningProgress(window.localStorage) }
    catch { return { progress: emptyLearningProgress(), message: '无法读取此浏览器的学习记录，本次仍可正常学习。' } }
  })
  const [learning, setLearning] = useState(() => ({ ...createLearningSession(), progress: loadedLearning.progress }))
  const [learningMessage, setLearningMessage] = useState<string | null>(loadedLearning.message)
  const [loadedGame] = useState(loadActiveGame)
  const [session, setSession] = useState(loadedGame.session)
  const [gameMessage, setGameMessage] = useState<string | null>(loadedGame.message)
  const previousSession = useRef(session)
  useLayoutEffect(() => {
    if (previousSession.current === session) return
    previousSession.current = session
    setGameMessage(saveActiveGame(session))
  }, [session])
  const [coaching, setCoaching] = useState(() => { try { return readCoaching(window.localStorage) } catch { return true } })
  const [preferenceMessage, setPreferenceMessage] = useState<string | null>(null)
  const [games, setGames] = useState<SavedGame[]>(() => {
    try { return readGames(window.localStorage) } catch { return [] }
  })
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [storageMessage, setStorageMessage] = useState<string | null>(null)

  function saveLearning(progress: LearningProgress) {
    // 只在学习动作或明确清除时写入；首次读取失败不覆盖原始数据。
    let saved = false
    try { saved = writeLearningProgress(window.localStorage, progress) } catch { /* 本次内存记录仍然有效。 */ }
    setLearningMessage(saved ? null : '学习记录未能保存到此浏览器。本次操作仍有效，刷新后可能丢失新进度或恢复旧记录。')
  }

  const unit = LEARNING_UNITS.find(entry => entry.id === lessonId)
  if (page === 'lessons' && currentLearningUnit(learning)?.id !== unit?.id) {
    // 同步直接访问与浏览器历史。回首页只改变视图，保留书签。
    const next = unit ? openLearningUnit(learning, unit) : { ...learning, page: 'home' as const }
    const progress = unit && !loadedLearning.message ? recordLearningProgress(learning.progress, next) : learning.progress
    setLearning({ ...next, progress })
  }

  const previousProgress = useRef(loadedLearning.progress)
  useEffect(() => {
    if (previousProgress.current === learning.progress) return
    previousProgress.current = learning.progress
    saveLearning(learning.progress)
  }, [learning.progress])

  function changeLearning(next: LearningSession, visit = true) {
    const progress = recordLearningProgress(learning.progress, next, { visit })
    setLearning({ ...next, progress })
    if (visit) navigate('lessons', currentLearningUnit(next)?.id)
  }
  function clearLearning() {
    const next = createLearningSession()
    setLearning(next)
  }

  function openPractice(item: PracticeTarget) {
    if (item && item !== 'mixed') changeLearning(openPracticeItem(learning, item), false)
    // 再练同一道题时也触发换题后的滚动定位。
    setActivePractice(item && item !== 'mixed' ? { ...item } : item)
    navigate('practice')
  }

  function openCourseCatalog() {
    // 先挂载卷目，再把键盘焦点和视口一起移到目录。
    flushSync(() => {
      setCatalogVisit(visit => visit + 1)
      setLearning(current => ({ ...current, page: 'home' }))
      navigate('lessons')
    })
    const courseHeading = document.getElementById('course-catalog-heading')
    courseHeading?.focus({ preventScroll: true })
    courseHeading?.scrollIntoView?.({ block: 'start' })
  }

  function finish(completed: Match) {
    if (completed.game.phase !== 'scoring') return
    const record = saveRecord(completed, createRecordId(games), new Date().toISOString())
    const next = prependGame(games, record)
    let saved = false
    try { saved = writeGames(window.localStorage, next) } catch { /* 浏览器可能禁止访问 localStorage。 */ }
    setStorageMessage(saved ? null : '棋谱未能保存到此浏览器。当前仍可复盘，刷新或关闭页面后本次棋谱会丢失。')
    setGames(next)
    setSelectedId(record.id)
    const fresh = createPlaySession(Date.now())
    // 棋谱写入失败时保留最后一次自动存档，避免同时丢失两份记录。
    if (!saved) previousSession.current = fresh
    setSession(fresh)
    navigate('replay')
  }

  function changeCoaching(enabled: boolean) {
    setCoaching(enabled)
    let saved = false
    try { saved = writeCoaching(window.localStorage, enabled) } catch { /* 禁止访问 Storage 时保留内存设置。 */ }
    setPreferenceMessage(saved ? null : '本次设置已生效，刷新后可能恢复默认。')
  }

  return (
    <>
      <header className="topbar topbar--four-items">
        <a className="brand" href="#/lessons" aria-label="The Go Room 首页" onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
          event.preventDefault()
          setCatalogVisit(visit => visit + 1)
          setLearning((current) => ({ ...current, page: 'home' }))
          navigate('lessons')
          window.scrollTo(0, 0)
        }}>
          <InkMark size={36} />
          <h1 className="topbar__title">The Go Room</h1>
        </a>
        <nav className="topbar__nav" aria-label="主导航">
          {NAV.map((item) => (
            <button
              key={item.page}
              type="button"
              className="topbar__link"
              aria-current={item.page === page ? 'page' : undefined}
              aria-label={item.label}
              title={item.label}
              onClick={() => {
                if (item.page === 'lessons') return openCourseCatalog()
                if (item.page === 'practice') return openPractice(null)
                navigate(item.page)
              }}
            >
              {item.glyph}
            </button>
          ))}
        </nav>
      </header>
      <main>
        {page === 'lessons' && <LearningPage catalogVisit={catalogVisit} onPractice={openPractice} session={learning} onChange={changeLearning} onPlay={() => navigate('play')}
          activeMoves={session.match.game.history.length}
          storageMessage={learningMessage} onClear={clearLearning} />}
        {page === 'practice' && <PracticePage active={activePractice} onOpen={openPractice} session={learning} onChange={(next) => changeLearning(next, false)}
          onLesson={unit => changeLearning(openLearningUnit(learning, unit))}
          onPlay={() => navigate('play')} storageMessage={learningMessage} />}
        {page === 'play' && <PlayPage session={session} onChange={setSession} onFinish={finish} coaching={coaching} onCoachingChange={changeCoaching}
          saveMessage={gameMessage} restored={loadedGame.session.match.game === session.match.game && session.match.game.history.length > 0}
          preferenceMessage={preferenceMessage} />}
        {page === 'replay' && <ReplayPage games={games} selectedId={selectedId} onSelect={setSelectedId} onPlay={() => navigate('play')} storageMessage={storageMessage} />}
      </main>
      <footer className="site-footer"><span>不急着赢，先看懂每一步。</span><InkMark size={22} /></footer>
    </>
  )
}
