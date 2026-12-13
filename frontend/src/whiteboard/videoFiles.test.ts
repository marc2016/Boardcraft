import { describe, expect, it } from 'vitest'

import { VIDEO_MIN_RATIO, VIDEO_MIN_SIZE } from './model'
import { videoBox, videoFiles } from './videos'

describe('video files', () => {
  it('takes MP4 and WebM files by their type or name', () => {
    const files = [
      new File([''], 'talk.mp4', { type: 'video/mp4' }),
      new File([''], 'clip.webm', { type: '' }),
      new File([''], 'phone.MOV', { type: 'video/quicktime' }),
      new File([''], 'photo.png', { type: 'image/png' }),
    ]
    expect(videoFiles(files).map((file) => file.name)).toEqual([
      'talk.mp4',
      'clip.webm',
    ])
  })

  it('places a wide video as wide as one from a link, centred', () => {
    const box = videoBox(1920, 1080, { x: 0, y: 0 })
    expect(box.w).toBe(480)
    expect(box.x).toBe(-240)
    expect(box.h).toBeGreaterThan(270)
  })

  it('places an upright video upright, within the proportions the server takes', () => {
    const box = videoBox(1080, 1920, { x: 100, y: 100 })
    expect(box.h).toBeGreaterThan(box.w)
    expect(box.w).toBeGreaterThanOrEqual(VIDEO_MIN_SIZE.w)
    expect(box.w / box.h).toBeGreaterThanOrEqual(VIDEO_MIN_RATIO)
  })

  it('keeps an extreme strip within the proportions the server takes', () => {
    const tall = videoBox(100, 2000, { x: 0, y: 0 })
    expect(tall.w / tall.h).toBeGreaterThanOrEqual(VIDEO_MIN_RATIO)
    const wide = videoBox(4000, 100, { x: 0, y: 0 })
    expect(wide.w / wide.h).toBeLessThanOrEqual(1 / VIDEO_MIN_RATIO)
    expect(wide.h).toBeGreaterThanOrEqual(VIDEO_MIN_SIZE.h)
  })
})
