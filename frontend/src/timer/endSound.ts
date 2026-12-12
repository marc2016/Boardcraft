/**
 * The short, gentle sound at the end of a countdown: two soft notes made with
 * the Web Audio API, so that no audio file is needed. Browsers let a page make
 * sounds only after a gesture on it, so `unlock()` is called on the first
 * pointer or key press; until then the end is only seen. Whether the sound is
 * on is the person's choice on this device.
 */

export const TIMER_SOUND_KEY = 'boardcraft.timerSound'

export function readTimerSound(): boolean {
  try {
    return localStorage.getItem(TIMER_SOUND_KEY) !== 'off'
  } catch {
    return true
  }
}

export function storeTimerSound(on: boolean) {
  try {
    localStorage.setItem(TIMER_SOUND_KEY, on ? 'on' : 'off')
  } catch {
    // Not kept, but still switched for this visit.
  }
}

type ContextFactory = () => AudioContext | null

function createContext(): AudioContext | null {
  const Context =
    typeof window === 'undefined' ? undefined : window.AudioContext
  return Context === undefined ? null : new Context()
}

/** The two notes: an E and the A above it, quiet and with a soft fade. */
const NOTES = [
  { frequency: 659.25, at: 0 },
  { frequency: 880, at: 0.22 },
]
const VOLUME = 0.12
const LENGTH = 0.9

export class EndSound {
  private context: AudioContext | null = null
  private readonly create: ContextFactory

  constructor(create: ContextFactory = createContext) {
    this.create = create
  }

  /** Called on a gesture of the person: from now on the page may make sounds. */
  unlock() {
    try {
      this.context ??= this.create()
      if (this.context?.state === 'suspended') {
        void this.context.resume().catch(() => undefined)
      }
    } catch {
      this.context = null
    }
  }

  /** Plays the sound if the page may. @return whether it played */
  play(): boolean {
    const context = this.context
    if (context === null || context.state !== 'running') {
      return false
    }
    const start = context.currentTime
    for (const note of NOTES) {
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.value = note.frequency
      gain.gain.setValueAtTime(0, start + note.at)
      gain.gain.linearRampToValueAtTime(VOLUME, start + note.at + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + note.at + LENGTH)
      oscillator.connect(gain)
      gain.connect(context.destination)
      oscillator.start(start + note.at)
      oscillator.stop(start + note.at + LENGTH)
    }
    return true
  }
}

/** The one sound of this page. */
export const endSound = new EndSound()
