import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { Switch } from '@/components/ui/switch'

function Example({ disabled = false }: { disabled?: boolean }) {
  const [on, setOn] = useState(false)
  return (
    <>
      <label htmlFor="example">Example</label>
      <Switch
        id="example"
        checked={on}
        onCheckedChange={setOn}
        disabled={disabled}
      />
    </>
  )
}

describe('Switch', () => {
  it('is a labelled switch that the keyboard can toggle', async () => {
    const user = userEvent.setup()
    render(<Example />)
    const control = screen.getByRole('switch', { name: 'Example' })
    expect(control).not.toBeChecked()

    await user.tab()
    expect(control).toHaveFocus()
    await user.keyboard(' ')
    expect(control).toBeChecked()
    await user.keyboard('{Enter}')
    expect(control).not.toBeChecked()
  })

  it('does not react when it is disabled', async () => {
    render(<Example disabled />)
    const control = screen.getByRole('switch', { name: 'Example' })

    await userEvent.click(control)

    expect(control).toBeDisabled()
    expect(control).not.toBeChecked()
  })
})
