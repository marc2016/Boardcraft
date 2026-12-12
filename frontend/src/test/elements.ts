import type {
  IconData,
  IconElement,
  ImageData,
  ImageElement,
  LineData,
  LineElement,
  NoteData,
  NoteElement,
  PenData,
  PenElement,
  ShapeData,
  ShapeElement,
  TextData,
  TextElement,
  TopicData,
  TopicElement,
} from '@/whiteboard/model'

/** Elements for tests: a square of 100 at the origin unless the test says otherwise. */

export function image(id: string, data: Partial<ImageData> = {}): ImageElement {
  return {
    id,
    type: 'image',
    z: 1,
    version: 1,
    data: {
      x: 0,
      y: 0,
      w: 100,
      h: 100,
      image: `img-${id}`,
      name: 'photo.png',
      ...data,
    },
  }
}

export function note(id: string, data: Partial<NoteData> = {}): NoteElement {
  return {
    id,
    type: 'note',
    z: 1,
    version: 1,
    data: { x: 0, y: 0, w: 100, h: 100, color: 'yellow', text: '', ...data },
  }
}

export function shape(id: string, data: Partial<ShapeData> = {}): ShapeElement {
  return {
    id,
    type: 'shape',
    z: 1,
    version: 1,
    data: {
      x: 0,
      y: 0,
      w: 100,
      h: 100,
      shape: 'rectangle',
      color: 'ink',
      fill: false,
      fillOpacity: 100,
      text: '',
      ...data,
    },
  }
}

export function text(id: string, data: Partial<TextData> = {}): TextElement {
  return {
    id,
    type: 'text',
    z: 1,
    version: 1,
    data: {
      x: 0,
      y: 0,
      w: 200,
      color: 'ink',
      size: 's',
      text: 'Hello',
      ...data,
    },
  }
}

export function pen(id: string, data: Partial<PenData> = {}): PenElement {
  return {
    id,
    type: 'pen',
    z: 1,
    version: 1,
    data: { points: [0, 0, 100, 0], color: 'ink', width: 4, ...data },
  }
}

export function line(id: string, data: Partial<LineData> = {}): LineElement {
  return {
    id,
    type: 'line',
    z: 1,
    version: 1,
    data: {
      from: { x: 0, y: 0 },
      to: { x: 100, y: 0 },
      color: 'ink',
      width: 2,
      startHead: false,
      endHead: true,
      ...data,
    },
  }
}

export function icon(id: string, data: Partial<IconData> = {}): IconElement {
  return {
    id,
    type: 'icon',
    z: 1,
    version: 1,
    data: {
      x: 0,
      y: 0,
      w: 48,
      h: 48,
      icon: 'lightbulb-outline',
      color: 'ink',
      ...data,
    },
  }
}

/** A topic of a mind map: 100 by 30 at the origin, a centre unless it names a parent. */
export function topic(id: string, data: Partial<TopicData> = {}): TopicElement {
  return {
    id,
    type: 'topic',
    z: 1,
    version: 1,
    data: {
      x: 0,
      y: 0,
      w: 100,
      h: 30,
      text: id,
      side: 'right',
      order: 0,
      folded: false,
      ...data,
    },
  }
}
