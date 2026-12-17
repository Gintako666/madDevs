import { useMemo, useSyncExternalStore } from 'react'

/**
 * One shared clock for the whole app, with minute precision. A single timer is
 * aimed at the next minute boundary, and subscribers re-render only when the
 * minute actually changes (not every few seconds, and not once per component).
 */
const MINUTE = 60_000

const floorToMinute = (time: number) => Math.floor(time / MINUTE) * MINUTE

let current = floorToMinute(Date.now())
let timer: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()

function schedule() {
  const untilNextMinute = MINUTE - (Date.now() % MINUTE) + 50
  timer = setTimeout(() => {
    current = floorToMinute(Date.now())
    for (const listener of listeners) listener()
    schedule()
  }, untilNextMinute)
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) {
    current = floorToMinute(Date.now()) // may be stale after a period with no subscribers
    schedule()
  }
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) clearTimeout(timer)
  }
}

const getSnapshot = () => current

/** Current time, rounded down to the minute, so "past / ongoing" labels stay correct. */
export function useNow(): Date {
  const time = useSyncExternalStore(subscribe, getSnapshot)
  return useMemo(() => new Date(time), [time])
}
