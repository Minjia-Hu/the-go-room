import type { Point } from '../../engine'

export interface EyeRun {
  diagram: 0 | 1
  prediction: boolean | null
  tried: boolean
  notice: string | null
}
export const startEyes = (): EyeRun => ({ diagram: 0, prediction: null, tried: false, notice: null })

export interface DeadCheckRun {
  stage: 'mark' | 'verify' | 'done'
  selected: Point | null
  retried: boolean
  message: string | null
}
export const startDeadCheck = (): DeadCheckRun => ({ stage: 'mark', selected: null, retried: false, message: null })
