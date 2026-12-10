import { mdiCogOutline } from '@mdi/js'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Icon } from '@/components/Icon'

describe('Icon', () => {
  it('is hidden from assistive technology when it has no label', () => {
    const { container } = render(<Icon path={mdiCogOutline} />)

    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).not.toHaveAttribute('role')
    expect(svg?.querySelector('path')).toHaveAttribute('d', mdiCogOutline)
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('is announced as an image when it has a label', () => {
    render(<Icon path={mdiCogOutline} label="Settings" />)

    const svg = screen.getByRole('img', { name: 'Settings' })
    expect(svg).not.toHaveAttribute('aria-hidden')
  })
})
