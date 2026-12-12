import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { Slider } from '@/components/ui/slider'

function Example() {
  const [value, setValue] = useState(60)
  return (
    <Slider
      aria-label="Opacity"
      aria-valuetext={`${value} %`}
      min={20}
      max={100}
      step={20}
      value={[value]}
      onValueChange={([next]) => setValue(next)}
    />
  )
}

describe('Slider', () => {
  it('is a named slider that says its value and moves in steps with the keyboard', async () => {
    const user = userEvent.setup()
    render(<Example />)
    const thumb = screen.getByRole('slider', { name: 'Opacity' })
    expect(thumb).toHaveAttribute('aria-valuenow', '60')
    expect(thumb).toHaveAttribute('aria-valuetext', '60 %')

    await user.tab()
    expect(thumb).toHaveFocus()
    await user.keyboard('{ArrowRight}')
    expect(thumb).toHaveAttribute('aria-valuenow', '80')
    expect(thumb).toHaveAttribute('aria-valuetext', '80 %')
    await user.keyboard('{End}{ArrowRight}')
    expect(thumb).toHaveAttribute('aria-valuenow', '100')
  })
})
