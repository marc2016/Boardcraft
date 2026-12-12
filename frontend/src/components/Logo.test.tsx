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

  it('comes in one solid colour and in white for dark backgrounds', () => {
    const { container, rerender } = render(<Logo variant="mono" />)
    const mark = () => container.querySelector('[data-slot="logo-mark"]')!

    expect(mark()).toHaveClass('text-current')
    expect(mark().querySelector('path')).not.toHaveAttribute('fill-opacity')
    rerender(<Logo variant="inverse" />)
    expect(mark()).toHaveClass('text-white')
    expect(screen.getByText('Boardcraft')).toHaveClass('text-white')
  })
})
