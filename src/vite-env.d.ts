/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  readonly VITE_USE_MOCK_API?: string
  readonly VITE_WORK_DAY_START: string
  readonly VITE_WORK_DAY_END: string
  readonly VITE_MIN_DURATION_MINUTES: string
  readonly VITE_MAX_DURATION_MINUTES: string
  readonly VITE_SLOT_STEP_MINUTES: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
