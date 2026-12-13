import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type WheelEvent,
} from 'react'

import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { Slider } from '@/components/ui/slider'
import { focusOnClose } from '@/lib/focus'

import {
  centred,
  clamp,
  coverScale,
  FRAME,
  MAX_ZOOM,
  OUTPUT,
  sourceOf,
  zoomed,
  type Crop,
} from './cropping'

/** The largest picture the server takes. */
const LIMIT = 512 * 1024

/** The chosen section as a JPEG of OUTPUT pixels, smaller until the server takes it. */
async function cropped(
  image: HTMLImageElement,
  crop: Crop,
): Promise<Blob | null> {
  const canvas = document.createElement('canvas')
  canvas.width = OUTPUT
  canvas.height = OUTPUT
  const context = canvas.getContext('2d')
  if (context === null) {
    return null
  }
  const source = sourceOf(crop, image.naturalWidth, image.naturalHeight)
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, OUTPUT, OUTPUT)
  context.drawImage(
    image,
    source.x,
    source.y,
    source.side,
    source.side,
    0,
    0,
    OUTPUT,
    OUTPUT,
  )
  for (const quality of [0.9, 0.75, 0.6]) {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', quality),
    )
    if (blob !== null && blob.size <= LIMIT) {
      return blob
    }
  }
  return null
}

/**
 * Chooses the section of a picture that becomes the profile picture: drag to
 * move, the slider or the wheel to zoom, or the arrow keys and + and −.
 */
export function PictureDialog({
  file,
  onSave,
  onClose,
  opener,
}: {
  file: File
  onSave: (picture: Blob) => Promise<void>
  onClose: () => void
  opener?: HTMLElement | null
}) {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [failed, setFailed] = useState(false)
  const [crop, setCrop] = useState<Crop | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const drag = useRef<{ x: number; y: number; crop: Crop } | null>(null)

  useEffect(() => {
    const url = URL.createObjectURL(file)
    const loading = new Image()
    let current = true
    loading.onload = () => {
      if (current) {
        setImage(loading)
        setCrop(centred(loading.naturalWidth, loading.naturalHeight))
      }
    }
    loading.onerror = () => current && setFailed(true)
    loading.src = url
    return () => {
      current = false
      URL.revokeObjectURL(url)
    }
  }, [file])

  const width = image?.naturalWidth ?? 1
  const height = image?.naturalHeight ?? 1
  const scale = crop ? coverScale(width, height) * crop.zoom : 1

  function move(dx: number, dy: number) {
    if (crop) {
      setCrop(clamp({ ...crop, x: crop.x + dx, y: crop.y + dy }, width, height))
    }
  }

  function zoom(to: number) {
    if (crop) {
      setCrop(zoomed(crop, to, width, height))
    }
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (crop) {
      event.currentTarget.setPointerCapture(event.pointerId)
      drag.current = { x: event.clientX, y: event.clientY, crop }
    }
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current
    if (start) {
      setCrop(
        clamp(
          {
            ...start.crop,
            x: start.crop.x + event.clientX - start.x,
            y: start.crop.y + event.clientY - start.y,
          },
          width,
          height,
        ),
      )
    }
  }

  function onWheel(event: WheelEvent<HTMLDivElement>) {
    if (crop) {
      zoom(crop.zoom * Math.exp(-event.deltaY / 500))
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 40 : 10
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [step, 0],
      ArrowRight: [-step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    }
    if (moves[event.key]) {
      event.preventDefault()
      move(...moves[event.key])
    } else if ((event.key === '+' || event.key === '=') && crop) {
      event.preventDefault()
      zoom(crop.zoom * 1.25)
    } else if (event.key === '-' && crop) {
      event.preventDefault()
      zoom(crop.zoom / 1.25)
    }
  }

  async function save() {
    if (!image || !crop) {
      return
    }
    setPending(true)
    setError(null)
    try {
      const picture = await cropped(image, crop)
      if (picture === null) {
        setError('This browser cannot crop the picture.')
        return
      }
      await onSave(picture)
      onClose()
    } catch {
      setError('The picture could not be saved. Try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent onCloseAutoFocus={focusOnClose(opener)}>
        <DialogTitle>Profile picture</DialogTitle>
        <DialogDescription>
          Drag the picture or use the arrow keys to choose what is shown; zoom
          with the slider, the wheel or + and −. Others see it in a circle.
        </DialogDescription>
        {error && <Alert variant="destructive">{error}</Alert>}
        {failed ? (
          <Alert variant="destructive">
            This file cannot be shown as a picture. Choose a PNG, JPEG, GIF or
            WebP image.
          </Alert>
        ) : (
          <div className="grid justify-items-center gap-4">
            <div
              role="img"
              aria-label="Section of the picture"
              aria-roledescription="movable picture"
              tabIndex={0}
              data-slot="picture-crop"
              className="relative cursor-grab touch-none overflow-hidden rounded-md bg-muted outline-none select-none focus-ring active:cursor-grabbing"
              style={{ width: FRAME, height: FRAME }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={() => (drag.current = null)}
              onPointerCancel={() => (drag.current = null)}
              onWheel={onWheel}
              onKeyDown={onKeyDown}
            >
              {image && crop && (
                <img
                  src={image.src}
                  alt=""
                  draggable={false}
                  className="pointer-events-none absolute top-0 left-0 max-w-none origin-top-left"
                  style={{
                    width: width * scale,
                    height: height * scale,
                    transform: `translate(${crop.x}px, ${crop.y}px)`,
                  }}
                />
              )}
              {/* The circle others see; the corners are only dimmed. */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_200px_rgb(0_0_0/0.45)]"
              />
            </div>
            <Slider
              aria-label="Zoom"
              aria-valuetext={`${Math.round((crop?.zoom ?? 1) * 100)} %`}
              className="max-w-64"
              min={1}
              max={MAX_ZOOM}
              step={0.01}
              value={[crop?.zoom ?? 1]}
              disabled={!crop}
              onValueChange={([value]) => zoom(value)}
            />
          </div>
        )}
        <div className="flex justify-end gap-2">
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </DialogClose>
          <Button
            type="button"
            disabled={pending || !crop || failed}
            onClick={() => void save()}
          >
            Save picture
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
