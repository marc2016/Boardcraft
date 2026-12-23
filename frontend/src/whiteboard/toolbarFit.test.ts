import { describe, expect, it } from 'vitest'

import { barLength, FULL_SLOT, fitToolbar, NARROW_SLOT } from './toolbarFit'

// Handle, two dividers, the switch and the padding.
const extras = { single: 90, double: 90 }

describe('fitting the toolbar to the window (#404)', () => {
  it('keeps one row where the buttons fit, given some of their width', () => {
    const available = barLength(28, 1, extras.single)
    expect(
      fitToolbar({
        buttons: 28,
        extras,
        available,
        foldable: true,
        chosenDouble: false,
      }),
    ).toEqual({
      double: false,
      forced: false,
      room: Infinity,
    })
  })

  it('folds in two on its own where one row does not fit', () => {
    const available = barLength(28, 1, extras.single) - 1
    expect(
      fitToolbar({
        buttons: 28,
        extras,
        available,
        foldable: true,
        chosenDouble: false,
      }),
    ).toEqual({
      double: true,
      forced: true,
      room: Infinity,
    })
  })

  it('keeps the two rows the person chose, without overruling them', () => {
    expect(
      fitToolbar({
        buttons: 28,
        extras,
        available: 700,
        foldable: true,
        chosenDouble: true,
      }),
    ).toEqual({ double: true, forced: false, room: Infinity })
  })

  it('measures each way of laying the bar out by its own extras', () => {
    const available = barLength(28, 1, 40)
    // Folded in two, the bar measured longer extras; one row still fits by its own.
    expect(
      fitToolbar({
        buttons: 28,
        extras: { single: 40, double: 70 },
        available,
        foldable: true,
        chosenDouble: false,
      }).double,
    ).toBe(false)
  })

  it('puts what does not fit in two rows into the menu', () => {
    const available = 360
    const fit = fitToolbar({
      buttons: 28,
      extras,
      available,
      foldable: true,
      chosenDouble: false,
    })
    expect(fit.double).toBe(true)
    expect(fit.room).toBe(
      2 * Math.floor((available - extras.double + 2) / FULL_SLOT),
    )
    expect(barLength(fit.room, 2, extras.double)).toBeLessThanOrEqual(available)
  })

  it('cannot fold a bar that does not fold, and shortens it instead', () => {
    const fit = fitToolbar({
      buttons: 10,
      extras: { single: 50, double: 60 },
      available: 200,
      foldable: false,
      chosenDouble: true,
    })
    expect(fit).toEqual({
      double: false,
      forced: false,
      room: Math.floor((200 - 50 + 2) / NARROW_SLOT),
    })
  })

  it('always keeps a tool and the menu', () => {
    expect(
      fitToolbar({
        buttons: 28,
        extras,
        available: 50,
        foldable: true,
        chosenDouble: false,
      }).room,
    ).toBe(2)
  })
})
