/**
 * Spoken requests to the assistant (#329): the browser records, turns the
 * recording into a small WAV file and sends that, so that the server gets the
 * same format from every browser. What browsers record by themselves differs
 * (WebM in Chrome and Firefox, MP4 in Safari), and not every speech provider
 * reads both.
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
    typeof AudioWorkletNode !== 'undefined' &&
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
 * Sound as the WAV file that is sent: at `VOICE_RATE`, cut after
 * `VOICE_SECONDS`. Null when there is nothing to send.
 */
export async function toWav(
  samples: Float32Array,
  rate: number,
): Promise<Blob | null> {
  const length = Math.min(
    Math.floor((samples.length / rate) * VOICE_RATE),
    VOICE_SECONDS * VOICE_RATE,
  )
  if (length === 0) {
    return null
  }
  // Rendering at the wanted rate resamples.
  const offline = new OfflineAudioContext(1, length, VOICE_RATE)
  const buffer = offline.createBuffer(1, samples.length, rate)
  buffer.getChannelData(0).set(samples)
  const source = offline.createBufferSource()
  source.buffer = buffer
  source.connect(offline.destination)
  source.start()
  const rendered = await offline.startRendering()
  return encodeWav(rendered.getChannelData(0), VOICE_RATE)
}

/** Passes on what the microphone hears, block by block, and plays nothing. */
const LISTENER = `registerProcessor('boardcraft-voice', class extends AudioWorkletProcessor {
  process(inputs) {
    const heard = inputs[0] && inputs[0][0]
    if (heard) {
      this.port.postMessage(heard.slice(0))
    }
    return true
  }
})`

/** A recording that runs. */
export interface Recording {
  /** Ends it and gives what was recorded as a WAV file; null when that is nothing. */
  stop(): Promise<Blob | null>
  /** Ends it and throws away what was recorded. */
  cancel(): void
}

/**
 * Starts recording from the microphone, which asks the person the first time.
 * The sound is taken as it is, not in a format of the browser's choosing, so
 * nothing has to be decoded afterwards. The microphone is let go as soon as
 * the recording ends.
 * @throws when the person or the browser refuses the microphone
 */
export async function startRecording(): Promise<Recording> {
  // Made first, while the tap still counts: browsers let sound run only after one.
  const context = new AudioContext()
  const running = Promise.race([
    context.resume().catch(() => undefined),
    new Promise((done) => window.setTimeout(done, 2000)),
  ])
  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  } catch (error) {
    void context.close()
    throw error
  }
  let live = true
  const release = () => {
    if (live) {
      live = false
      stream.getTracks().forEach((track) => track.stop())
      void context.close()
    }
  }
  const chunks: Float32Array[] = []
  let length = 0
  try {
    const module = URL.createObjectURL(
      new Blob([LISTENER], { type: 'text/javascript' }),
    )
    try {
      // Never waited for without end: the person is told when sound does not start.
      await Promise.race([
        context.audioWorklet.addModule(module),
        new Promise((_, refuse) =>
          window.setTimeout(
            () => refuse(new Error('The audio worklet does not load.')),
            8000,
          ),
        ),
      ])
    } finally {
      URL.revokeObjectURL(module)
    }
    // A browser that does not let the sound run leaves this waiting for good;
    // a busy one can take some seconds.
    await running
    if (context.state !== 'running') {
      await new Promise<void>((done) => {
        const giveUp = window.setTimeout(done, 8000)
        context.addEventListener('statechange', () => {
          if (context.state === 'running') {
            window.clearTimeout(giveUp)
            done()
          }
        })
        // Once more now that the microphone is granted, which is what some browsers wait for.
        void context.resume().catch(() => undefined)
      })
    }
    if (context.state !== 'running') {
      throw new Error('The audio context does not run.')
    }
    const most = context.sampleRate * VOICE_SECONDS
    const listener = new AudioWorkletNode(context, 'boardcraft-voice', {
      // One channel, whatever the microphone has.
      channelCount: 1,
      channelCountMode: 'explicit',
    })
    listener.port.onmessage = (event: MessageEvent<Float32Array>) => {
      if (live && length < most) {
        chunks.push(event.data)
        length += event.data.length
      }
    }
    context.createMediaStreamSource(stream).connect(listener)
    // Connected onwards so that every browser keeps it running; it gives out silence.
    listener.connect(context.destination)
  } catch (error) {
    release()
    throw error
  }
  return {
    stop() {
      const rate = context.sampleRate
      release()
      const samples = new Float32Array(length)
      let at = 0
      for (const chunk of chunks) {
        samples.set(chunk, at)
        at += chunk.length
      }
      return toWav(samples, rate)
    },
    cancel: release,
  }
}

/** A running time as m:ss. */
export function voiceTime(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds))
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}
