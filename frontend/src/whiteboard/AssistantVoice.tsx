import { mdiClose, mdiLoading, mdiMicrophone, mdiStop } from '@mdi/js'
import { useEffect, useId, useRef, useState } from 'react'

import { Icon } from '@/components/Icon'
import { Button } from '@/components/ui/button'
import { useLanguage, useT } from '@/i18n/LanguageContext'
import { transcribeForAssistant } from '@/lib/api'
import { describeError } from '@/lib/errors'

import {
  sendsRightAway,
  startRecording,
  storeSendsRightAway,
  VOICE_SECONDS,
  voiceTime,
  type Recording,
} from './assistantVoice'

/**
 * The microphone of the assistant panel (#329): a tap records, a second tap
 * ends the recording and has the server write it down. The text goes to the
 * request field, or straight to the assistant where the person chose that.
 * It lives only while the panel is open, so closing the panel lets the
 * microphone go.
 */
export function AssistantVoice({
  boardId,
  disabled,
  onSaid,
  onFailure,
}: {
  boardId: string
  disabled: boolean
  /** What was said, and whether it is to be sent without a look at it. */
  onSaid: (text: string, sendNow: boolean) => void
  /** What to tell the person; null takes back what was told before. */
  onFailure: (message: string | null) => void
}) {
  const t = useT()
  const a = t.assistant
  const { language } = useLanguage()
  const [state, setState] = useState<
    'idle' | 'starting' | 'recording' | 'transcribing'
  >('idle')
  const [seconds, setSeconds] = useState(0)
  const [sendNow, setSendNow] = useState(sendsRightAway)
  const recording = useRef<Recording | null>(null)
  const ticking = useRef(0)
  const asking = useRef<AbortController | null>(null)
  const button = useRef<HTMLButtonElement>(null)
  const sendNowId = useId()

  useEffect(
    () => () => {
      // The panel closed or the board was left: nothing is recorded or sent any more.
      window.clearInterval(ticking.current)
      recording.current?.cancel()
      asking.current?.abort()
    },
    [],
  )

  async function start() {
    onFailure(null)
    setState('starting')
    try {
      recording.current = await startRecording()
    } catch (error) {
      // Why, for whoever looks into it; the person is told what to do.
      console.warn('The recording did not start.', error)
      setState('idle')
      onFailure(a.noMicrophone)
      return
    }
    const startedAt = performance.now()
    setSeconds(0)
    setState('recording')
    ticking.current = window.setInterval(() => {
      const passed = (performance.now() - startedAt) / 1000
      setSeconds(passed)
      if (passed >= VOICE_SECONDS) {
        // As if the person had tapped: with what is in the panel now.
        button.current?.click()
      }
    }, 250)
  }

  async function finish() {
    const current = recording.current
    if (current === null) {
      return
    }
    window.clearInterval(ticking.current)
    recording.current = null
    setState('transcribing')
    const controller = new AbortController()
    asking.current = controller
    try {
      const wav = await current.stop()
      if (controller.signal.aborted) {
        return
      }
      if (wav === null) {
        onFailure(a.nothingHeard)
        return
      }
      const said = (
        await transcribeForAssistant(boardId, wav, language, controller.signal)
      ).trim()
      if (said === '') {
        onFailure(a.nothingHeard)
      } else {
        onSaid(said, sendNow)
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        onFailure(describeError(error))
      }
    } finally {
      if (asking.current === controller) {
        asking.current = null
        setState('idle')
      }
    }
  }

  function cancel() {
    window.clearInterval(ticking.current)
    recording.current?.cancel()
    recording.current = null
    asking.current?.abort()
    asking.current = null
    setState('idle')
  }

  const active = state === 'recording' || state === 'transcribing'
  return (
    <>
      <Button
        ref={button}
        type="button"
        size="icon"
        variant={state === 'recording' ? 'destructive' : 'ghost'}
        data-slot="assistant-voice"
        data-state={state}
        aria-label={state === 'recording' ? a.stopSpeaking : a.speak}
        title={state === 'recording' ? a.stopSpeaking : a.speak}
        aria-pressed={state === 'recording'}
        disabled={disabled || state === 'starting' || state === 'transcribing'}
        onClick={() => void (state === 'recording' ? finish() : start())}
      >
        <Icon
          path={
            state === 'recording'
              ? mdiStop
              : state === 'transcribing'
                ? mdiLoading
                : mdiMicrophone
          }
          className={
            state === 'transcribing' ? 'size-5 animate-spin' : 'size-5'
          }
        />
      </Button>
      {active && (
        <span
          data-voice-active
          className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs"
        >
          <span role="status" data-slot="assistant-voice-status">
            {state === 'recording'
              ? a.recording(voiceTime(seconds))
              : a.transcribing}
          </span>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-7"
            aria-label={a.cancelSpeaking}
            title={a.cancelSpeaking}
            data-slot="assistant-voice-cancel"
            onClick={cancel}
          >
            <Icon path={mdiClose} className="size-4" />
          </Button>
          <label
            htmlFor={sendNowId}
            className="flex items-center gap-1.5 text-muted-foreground"
          >
            <input
              id={sendNowId}
              type="checkbox"
              className="size-4 accent-primary"
              data-slot="assistant-voice-send-now"
              checked={sendNow}
              onChange={(event) => {
                setSendNow(event.target.checked)
                storeSendsRightAway(event.target.checked)
              }}
            />
            {a.sendRightAway}
          </label>
        </span>
      )}
    </>
  )
}
