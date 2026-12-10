import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Logo } from '@/components/Logo'

describe('Logo', () => {
  it('shows the mark and the name', () => {
    const { container } = render(<Logo />)

    expect(screen.getByText('Boardcraft')).toBeVisible()
    expect(container.querySelectorAll('svg path')).toHaveLength(2)
  })

  it('keeps the name for assistive technology when only the mark is shown', () => {
    render(<Logo markOnly />)

    expect(screen.getByText('Boardcraft')).toHaveClass('sr-only')
  })
})
