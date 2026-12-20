import type {
  EmojiData,
  EmojiElement,
  IconData,
  IconElement,
  ImageData,
  ImageElement,
  LineData,
  LineElement,
  NoteData,
  NoteElement,
  PadData,
  DotData,
  DotElement,
  DotPoolData,
  RoomData,
  RoomElement,
  MatrixData,
  MatrixElement,
  DotPoolElement,
  WheelData,
  WheelElement,
  MoodData,
  MoodElement,
  PollData,
  PollElement,
  TableData,
  TableElement,
  PadElement,
  ParkingData,
  ParkingElement,
  PenData,
  PenElement,
  ShapeData,
  ShapeElement,
  TextData,
  TextElement,
  TimerData,
  TimerElement,
  TopicData,
  TopicElement,
  TodoData,
  TodoElement,
  VideoData,
  VideoElement,
  RankingData,
  RankingElement,
} from '@/whiteboard/model'

/** Elements for tests: a square of 100 at the origin unless the test says otherwise. */

/** A parking lot: 320 by 200 at the origin unless the test says otherwise. */
export function parking(
  id: string,
  data: Partial<ParkingData> = {},
): ParkingElement {
  return {
    id,
    type: 'parking',
    z: 1,
    version: 1,
    data: {
      x: 0,
      y: 0,
      w: 320,
      h: 200,
      label: 'Done',
      color: 'green',
      ...data,
    },
  }
}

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

export function video(id: string, data: Partial<VideoData> = {}): VideoElement {
  return {
    id,
    type: 'video',
    z: 1,
    version: 1,
    data: {
      x: 0,
      y: 0,
      w: 480,
      h: 270,
      provider: 'youtube',
      video: 'dQw4w9WgXcQ',
      hash: null,
      start: 0,
      title: 'A song',
      image: `img-${id}`,
      together: false,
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

/** A to-do list with the entries given as texts, `[x]` in front for done; their ids are `e1`, `e2` and so on. */
export function todo(
  id: string,
  entries: readonly string[] = [],
  data: Partial<TodoData> = {},
): TodoElement {
  return {
    id,
    type: 'todo',
    z: 1,
    version: 1,
    data: {
      x: 0,
      y: 0,
      w: 240,
      color: 'yellow',
      title: '',
      hideDone: false,
      entries: entries.map((text, index) => ({
        id: `e${index + 1}`,
        text: text.replace(/^\[x\] /, ''),
        done: text.startsWith('[x] '),
      })),
      ...data,
    },
  }
}

export function emoji(id: string, data: Partial<EmojiData> = {}): EmojiElement {
  return {
    id,
    type: 'emoji',
    z: 1,
    version: 1,
    data: { x: 0, y: 0, w: 64, h: 64, emoji: '🎉', ...data },
  }
}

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

export function timer(id: string, data: Partial<TimerData> = {}): TimerElement {
  return {
    id,
    type: 'timer',
    z: 1,
    version: 1,
    data: {
      x: 0,
      y: 0,
      w: 200,
      h: 120,
      label: 'Group A',
      color: 'white',
      mode: 'countdown',
      seconds: 300,
      ...data,
    },
  }
}

/** A note pad: a yellow square of 100 at the origin unless the test says otherwise. */
export function pad(id: string, data: Partial<PadData> = {}): PadElement {
  return {
    id,
    type: 'pad',
    z: 1,
    version: 1,
    data: { x: 0, y: 0, w: 100, h: 100, color: 'yellow', ...data },
  }
}

/**
 * A table at the origin with the columns and rows the test names, by id; the
 * names are "Column <id>" and "Row <id>". Its size is that of its empty layout.
 */
export function table(
  id: string,
  columns: string[] = ['c1', 'c2'],
  rows: string[] = [],
  data: Partial<TableData> = {},
): TableElement {
  return {
    id,
    type: 'table',
    z: 0,
    version: 1,
    data: {
      x: 0,
      y: 0,
      w: 0,
      h: 0,
      columns: columns.map((column) => ({
        id: column,
        name: `Column ${column}`,
      })),
      rows: rows.map((row) => ({ id: row, name: `Row ${row}` })),
      color: 'blue',
      ...data,
    },
  }
}

/** A dot pool: an anonymous blue square of 120 at the origin unless the test says otherwise. */
export function dotPool(
  id: string,
  data: Partial<DotPoolData> = {},
): DotPoolElement {
  return {
    id,
    type: 'dotpool',
    z: 1,
    version: 1,
    data: { x: 0, y: 0, w: 120, h: 120, colors: ['blue'], ...data },
  }
}

/** A voting dot: an anonymous blue dot of 36 at the origin unless the test says otherwise. */
export function dot(id: string, data: Partial<DotData> = {}): DotElement {
  return {
    id,
    type: 'dot',
    z: 1,
    version: 1,
    data: { x: 0, y: 0, w: 36, h: 36, color: 'blue', ...data },
  }
}

/** A mood meter: an anonymous one of 400 by 120 at the origin without sliders unless the test says otherwise. */
export function meter(id: string, data: Partial<MoodData> = {}): MoodElement {
  return {
    id,
    type: 'mood',
    z: 1,
    version: 1,
    data: { x: 0, y: 0, w: 400, h: 120, votes: [], ...data },
  }
}

/** A wheel of fortune: 400 by 460 at the origin with the entries Ada, Bob and Cyd unless the test says otherwise. */
export function wheel(id: string, data: Partial<WheelData> = {}): WheelElement {
  return {
    id,
    type: 'wheel',
    z: 1,
    version: 1,
    data: {
      x: 0,
      y: 0,
      w: 400,
      h: 460,
      entries: [
        { id: 'a', text: 'Ada' },
        { id: 'b', text: 'Bob' },
        { id: 'c', text: 'Cyd' },
      ],
      ...data,
    },
  }
}

/** An anonymous area (#322): a blank-named blue room of 800 by 600 at the origin, flagged anonymous, unless the test says otherwise. */
export function anonymousArea(
  id: string,
  data: Partial<RoomData> = {},
): RoomElement {
  return {
    id,
    type: 'room',
    z: 1,
    version: 1,
    data: {
      x: 0,
      y: 0,
      w: 800,
      h: 600,
      label: '',
      color: 'blue',
      anonymous: true,
      ...data,
    },
  }
}

/**
 * A ranking (#391): a blue one of 300 wide at the origin, sorted together,
 * with the entries A, B, C and D (ids a to d), unless the test says otherwise.
 */
export function ranking(
  id: string,
  data: Partial<RankingData> = {},
): RankingElement {
  return {
    id,
    type: 'ranking',
    z: 1,
    version: 1,
    data: {
      x: 0,
      y: 0,
      w: 300,
      color: 'blue',
      title: 'Priorities',
      entries: ['a', 'b', 'c', 'd'].map((entry) => ({
        id: entry,
        text: entry.toUpperCase(),
      })),
      top: 3,
      ranks: [],
      ...data,
    },
  }
}

/** A poll: an open, anonymous one of 320 by 200 at the origin asking "Go?" with the answers yes and no, without votes unless the test says otherwise. */
export function poll(id: string, data: Partial<PollData> = {}): PollElement {
  return {
    id,
    type: 'poll',
    z: 1,
    version: 1,
    data: {
      x: 0,
      y: 0,
      w: 320,
      h: 200,
      question: 'Go?',
      options: [
        { id: 'yes', text: 'Yes' },
        { id: 'no', text: 'No' },
      ],
      votes: [],
      ...data,
    },
  }
}

/**
 * A 2×2 matrix (#387): a blue one of 1044 by 844 at the origin, so that its
 * quadrant area is 1000 by 800 and each quadrant 500 by 400, with the axes "X"
 * and "Y" and the titles "A" to "D", unless the test says otherwise.
 */
export function matrix(
  id: string,
  data: Partial<MatrixData> = {},
): MatrixElement {
  return {
    id,
    type: 'matrix',
    z: 0,
    version: 1,
    data: {
      x: 0,
      y: 0,
      w: 1044,
      h: 844,
      color: 'blue',
      xAxis: 'X',
      yAxis: 'Y',
      quadrants: [
        { title: 'A' },
        { title: 'B' },
        { title: 'C' },
        { title: 'D' },
      ],
      ...data,
    },
  }
}
