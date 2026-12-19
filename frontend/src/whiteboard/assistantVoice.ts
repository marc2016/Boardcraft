/**
 * Spoken requests to the assistant (#329): the browser records, turns the
 * recording into a small WAV file and sends that, so that the server gets the
 * same format from every browser. Chrome and Firefox record WebM, Safari MP4;
 * not every speech provider reads both.
 */

/** The rate a recording is sent in: enough for speech, and 32 kB a second. */
export const VOICE_RATE = 16000

/** The longest recording, in seconds; it ends by itself then. */
export const VOICE_SECONDS = 120

const SEND_NOW = 'boardcraft.assistant.voiceSend'

/** Whether this browser can record at all: a microphone API on a secure page. */
export function canRecord(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.mediaDevices?.getUserMedia === 'function' &&
    typeof MediaRecorder !== 'undefined' &&
    typeof OfflineAudioContext !== 'undefined'
  )
}

/** Whether a spoken request is sent without a look at its text, as remembered on this device. */
export function sendsRightAway(): boolean {
  try {
    return localStorage.getItem(SEND_NOW) === 'yes'
  } catch {
    return false
  }
}

export function storeSendsRightAway(on: boolean) {
  try {
    if (on) {
      localStorage.setItem(SEND_NOW, 'yes')
    } else {
      localStorage.removeItem(SEND_NOW)
    }
  } catch {
    // Then it holds until the page is left.
  }
}

/** Sound as a WAV file: 16-bit PCM with one channel. */
export function encodeWav(samples: Float32Array, rate: number): Blob {
  const bytes = new DataView(new ArrayBuffer(44 + samples.length * 2))
  const tag = (at: number, text: string) => {
    for (let i = 0; i < text.length; i++) {
      bytes.setUint8(at + i, text.charCodeAt(i))
    }
  }
  tag(0, 'RIFF')
  bytes.setUint32(4, 36 + samples.length * 2, true)
  tag(8, 'WAVE')
  tag(12, 'fmt ')
  bytes.setUint32(16, 16, true)
  bytes.setUint16(20, 1, true)
  bytes.setUint16(22, 1, true)
  bytes.setUint32(24, rate, true)
  bytes.setUint32(28, rate * 2, true)
  bytes.setUint16(32, 2, true)
  bytes.setUint16(34, 16, true)
  tag(36, 'data')
  bytes.setUint32(40, samples.length * 2, true)
  for (let i = 0; i < samples.length; i++) {
    const sample = Math.max(-1, Math.min(1, samples[i]))
    bytes.setInt16(
      44 + i * 2,
      Math.round(sample < 0 ? sample * 0x8000 : sample * 0x7fff),
      true,
    )
  }
  return new Blob([bytes.buffer], { type: 'audio/wav' })
}

/**
 * What the browser recorded as the WAV file that is sent: one channel at
 * `VOICE_RATE`, cut after `VOICE_SECONDS`. Null when the browser cannot read
 * its own recording, or it holds nothing.
 */
export async function toWav(recorded: Blob): Promise<Blob | null> {
  if (recorded.size === 0) {
    return null
  }
  let decoded: AudioBuffer
  const context = new AudioContext()
  try {
    decoded = await context.decodeAudioData(await recorded.arrayBuffer())
  } catch {
    return null
  } finally {
    void context.close()
  }
  const seconds = Math.min(decoded.duration, VOICE_SECONDS)
  const length = Math.floor(seconds * VOICE_RATE)
  if (length === 0) {
    return null
  }
  // Rendering into one channel at the wanted rate mixes and resamples in one go.
  const offline = new OfflineAudioContext(1, length, VOICE_RATE)
  const source = offline.createBufferSource()
  source.buffer = decoded
  source.connect(offline.destination)
  source.start()
  const rendered = await offline.startRendering()
  return encodeWav(rendered.getChannelData(0), VOICE_RATE)
}

/** A recording that runs. */
export interface Recording {
  /** Ends it and gives what was recorded. */
  stop(): Promise<Blob>
  /** Ends it and throws away what was recorded. */
  cancel(): void
}

/**
 * Starts recording from the microphone, which asks the person the first time.
 * The microphone is let go as soon as the recording ends.
 * @throws when the person or the browser refuses the microphone
 */
export async function startRecording(): Promise<Recording> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  const chunks: Blob[] = []
  let recorder: MediaRecorder
  try {
    recorder = new MediaRecorder(stream)
  } catch (error) {
    stream.getTracks().forEach((track) => track.stop())
    throw error
  }
  recorder.addEventListener('dataavailable', (event) => {
    if (event.data.size > 0) {
      chunks.push(event.data)
    }
  })
  const ended = new Promise<Blob>((resolve) => {
    recorder.addEventListener('stop', () => {
      stream.getTracks().forEach((track) => track.stop())
      resolve(new Blob(chunks, { type: recorder.mimeType }))
    })
  })
  recorder.start()
  const end = () => {
    if (recorder.state !== 'inactive') {
      recorder.stop()
    } else {
      stream.getTracks().forEach((track) => track.stop())
    }
  }
  return {
    stop() {
      end()
      return ended
    },
    cancel() {
      end()
    },
  }
}

/** A running time as m:ss. */
export function voiceTime(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds))
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}
