import { lessonTitleParts } from './lessonTerms'

export interface LessonNextProps {
  readonly nextLabel: string
  readonly onNext: () => void
  readonly onTry?: () => void
  readonly preferTry?: boolean
  readonly tryLabel?: string
  readonly playLabel?: string
  readonly onPlay?: () => void
}

export function LessonNextActions({ nextLabel, onNext, onTry, onPlay, preferTry, tryLabel = '自己试试', playLabel = '开始我的陪练' }: LessonNextProps) {
  const forward = { label: nextLabel, action: onNext }
  const practice = onTry && { label: tryLabel, action: onTry }
  const [primary, secondary] = preferTry && practice ? [practice, forward] : [forward, practice]
  return <div className="actions next-lesson">
    <NextButton {...primary} />
    {secondary && <NextButton {...secondary} secondary />}
    {onPlay && <button className="button button--ghost" onClick={onPlay}>{playLabel}</button>}
  </div>
}

function NextButton({ label, action, secondary }: { label: string; action: () => void; secondary?: boolean }) {
  const { name, term } = lessonTitleParts(label.replace(/ →$/u, ''))
  return <button className={secondary ? 'button button--ghost' : 'button'} onClick={action}
    aria-label={term ? label : undefined}>{term ? name + (label.endsWith(' →') ? ' →' : '') : label}</button>
}
