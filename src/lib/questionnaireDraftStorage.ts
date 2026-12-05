// Keeps the questionnaire answers across a page refresh. sessionStorage is cleared when the tab
// closes. Only the answers and the current step are saved here: never save generated plans,
// BOMs, cost estimates or topologies (manuscript delimitation).

const KEY = 'plannet.questionnaire.v1'

const SECTIONS = [
  'project',
  'physicalSpace',
  'existingNetwork',
  'internet',
  'devices',
  'preferences',
  'businessContext',
]

export interface QuestionnaireDraft {
  step: number
  values: Record<string, unknown>
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

/** Returns null when nothing usable is saved or the browser blocks storage. */
export function readQuestionnaireDraft(): QuestionnaireDraft | null {
  try {
    const saved: unknown = JSON.parse(window.sessionStorage.getItem(KEY) ?? 'null')
    if (!isPlainObject(saved) || !isPlainObject(saved.values)) return null

    const values = Object.fromEntries(
      Object.entries(saved.values).filter(
        ([section, answers]) => SECTIONS.includes(section) && isPlainObject(answers),
      ),
    )
    const step = Number.isInteger(saved.step) && Number(saved.step) >= 0 ? Number(saved.step) : 0

    return { step, values }
  } catch {
    return null
  }
}

export function saveQuestionnaireDraft(step: number, values: unknown): void {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify({ step, values }))
  } catch {
    // Storage is full or blocked: the answers then last only until the page is refreshed.
  }
}
