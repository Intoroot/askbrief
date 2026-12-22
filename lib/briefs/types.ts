export type QuestionType =
  | 'short_text'
  | 'long_text'
  | 'email'
  | 'phone'
  | 'single_choice'
  | 'multiple_choice'
  | 'date'
  | 'file'

export type Question = {
  id: string
  type: QuestionType
  label: string
  help?: string
  required: boolean
  options?: string[]
}

export type BriefContent = {
  title: string
  description: string
  questions: Question[]
  /** Short labels used to group and filter submissions (mainly for custom briefs). */
  tags?: string[]
}

// The 8 question types supported in the MVP (spec, Section 9).
export const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: 'short_text', label: 'Short text' },
  { value: 'long_text', label: 'Long text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'single_choice', label: 'Single choice' },
  { value: 'multiple_choice', label: 'Multiple choice' },
  { value: 'date', label: 'Date' },
  { value: 'file', label: 'File upload' },
]

export const typeLabel = (t: QuestionType) => QUESTION_TYPES.find((q) => q.value === t)?.label ?? t

export const hasOptions = (t: QuestionType) => t === 'single_choice' || t === 'multiple_choice'

// File limits from the spec (Section 20).
export const MAX_FILES_PER_QUESTION = 10
export const MAX_FILE_BYTES = 10 * 1024 * 1024

export const newId = () => Math.random().toString(36).slice(2, 10)
