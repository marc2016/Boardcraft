import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import type { Template } from '@/lib/api'
import { board } from '@/test/boards'
import { renderAppAt } from '@/test/render'
import { ADA, refusal, server, type Call } from '@/test/server'
import { template } from '@/test/templates'
import { orderTemplates } from '@/templates/order'

function serve(templates: Template[]) {
  const current = { templates }
  server.on('GET', '/api/templates', () => current.templates)
  return current
}

function names() {
  const list = screen.queryByRole('list', { name: 'Templates' })
  return list
    ? within(list)
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent)
    : []
}

const RETRO = template()
const PLANNING = template({
  id: 't-planning',
  name: 'Sprint planning',
  description: 'Goals and capacity',
  average: 4.5,
  ratingCount: 2,
  publishedAt: '2026-12-01T10:00:00Z',
})
const MAP = template({
  id: 't-map',
  name: 'Story map',
  description: 'Retro of a release',
  average: 3,
  ratingCount: 8,
  publishedAt: '2026-12-08T10:00:00Z',
})

describe('templates page', () => {
  it('is an entry of the sidebar and lists every template with what it is', async () => {
    serve([RETRO, PLANNING])

    await renderAppAt('/')
    await userEvent.click(screen.getByRole('link', { name: 'Templates' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Templates' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Templates' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    const planning = await screen.findByRole('listitem', {
      name: 'Sprint planning',
    })
    expect(planning).toHaveTextContent('Grace Hopper')
    expect(planning).toHaveTextContent('Goals and capacity')
    expect(planning).toHaveTextContent('4.5 · 2 ratings')
    expect(
      screen.getByRole('listitem', { name: 'Team retrospective' }),
    ).toHaveTextContent('No ratings yet')
  })

  it('explains how to publish one while there are none', async () => {
    serve([])

    await renderAppAt('/templates')

    expect(
      await screen.findByRole('heading', { name: 'No templates yet' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/Publish as template/)).toBeInTheDocument()
  })

  it('orders by rating or by newest, and searches name and description', async () => {
    serve([RETRO, PLANNING, MAP])
    await renderAppAt('/templates')
    await screen.findByRole('list', { name: 'Templates' })

    expect(names()).toEqual([
      'Sprint planning',
      'Story map',
      'Team retrospective',
    ])

    await userEvent.click(screen.getByRole('radio', { name: 'Newest' }))
    expect(names()).toEqual([
      'Story map',
      'Team retrospective',
      'Sprint planning',
    ])

    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Search templates' }),
      'RETRO',
    )
    expect(names()).toEqual(['Story map', 'Team retrospective'])

    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Search templates' }),
      'xyz',
    )
    expect(screen.getByText('No template matches “RETROxyz”.')).toBeVisible()
  })

  it('puts more ratings first when the average is the same', () => {
    const few = template({ id: 'few', average: 4, ratingCount: 1 })
    const many = template({ id: 'many', average: 4, ratingCount: 9 })
    expect(orderTemplates([few, many], 'best').map((t) => t.id)).toEqual([
      'many',
      'few',
    ])
  })

  it('rates with the keyboard, changes and takes the rating back', async () => {
    const user = userEvent.setup()
    serve([RETRO])
    server.on('PUT', '/api/templates/t-retro/rating', (call: Call) => {
      const stars = (call.body as { stars: number }).stars
      return template({ myStars: stars, average: stars, ratingCount: 1 })
    })
    server.on('DELETE', '/api/templates/t-retro/rating', () => template())
    await renderAppAt('/templates')

    const group = await screen.findByRole('radiogroup', {
      name: 'Your rating of Team retrospective',
    })
    await user.click(within(group).getByRole('radio', { name: '4 stars' }))
    await waitFor(() =>
      expect(
        within(group).getByRole('radio', { name: '4 stars' }),
      ).toBeChecked(),
    )
    expect(
      server.requests('PUT', '/api/templates/t-retro/rating')[0].body,
    ).toEqual({ stars: 4 })
    expect(
      screen.getByRole('listitem', { name: 'Team retrospective' }),
    ).toHaveTextContent('4 · 1 rating')

    await user.keyboard('{ArrowLeft}')
    await waitFor(() =>
      expect(
        within(group).getByRole('radio', { name: '3 stars' }),
      ).toBeChecked(),
    )

    await user.click(screen.getByRole('button', { name: 'Remove rating' }))
    await waitFor(() =>
      expect(
        screen.getByRole('listitem', { name: 'Team retrospective' }),
      ).toHaveTextContent('No ratings yet'),
    )
    expect(
      screen.queryByRole('button', { name: 'Remove rating' }),
    ).not.toBeInTheDocument()
  })

  it('offers no rating of the own template, but editing and removing it', async () => {
    const mine = template({
      mine: true,
      author: { id: ADA.id, name: ADA.name },
    })
    const current = serve([mine, PLANNING])
    server.on('PATCH', '/api/templates/t-retro', (call: Call) => ({
      ...mine,
      ...(call.body as Partial<Template>),
    }))
    server.on('DELETE', '/api/templates/t-retro', () => {
      current.templates = [PLANNING]
    })
    await renderAppAt('/templates')

    const tile = await screen.findByRole('listitem', {
      name: 'Team retrospective',
    })
    expect(within(tile).queryByRole('radiogroup')).not.toBeInTheDocument()
    expect(tile).toHaveTextContent('Your template')
    expect(
      screen.queryByRole('button', { name: 'Menu of Sprint planning' }),
    ).not.toBeInTheDocument()

    await userEvent.click(
      screen.getByRole('button', { name: 'Menu of Team retrospective' }),
    )
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Edit details' }),
    )
    const dialog = await screen.findByRole('dialog', { name: 'Edit template' })
    const field = within(dialog).getByLabelText('Description (optional)')
    await userEvent.clear(field)
    await userEvent.type(field, 'New words')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    await waitFor(() =>
      expect(
        screen.getByRole('listitem', { name: 'Team retrospective' }),
      ).toHaveTextContent('New words'),
    )

    await userEvent.click(
      screen.getByRole('button', { name: 'Menu of Team retrospective' }),
    )
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Remove' }),
    )
    await userEvent.click(
      await screen.findByRole('button', { name: 'Remove template' }),
    )
    await waitFor(() => expect(names()).toEqual(['Sprint planning']))
  })

  it('lets an administrator remove the template of somebody else', async () => {
    server.signedIn({ ...ADA, admin: true })
    serve([RETRO])
    await renderAppAt('/templates')

    await userEvent.click(
      await screen.findByRole('button', { name: 'Menu of Team retrospective' }),
    )

    expect(
      await screen.findByRole('menuitem', { name: 'Remove' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('menuitem', { name: 'Edit details' }),
    ).not.toBeInTheDocument()
  })

  it('shows a larger picture and starts a board from the template under the chosen name', async () => {
    serve([RETRO])
    server.on('POST', '/api/templates/t-retro/boards', (call: Call) =>
      board({ id: 'b-new', name: (call.body as { name: string }).name }),
    )
    server.on('GET', '/api/boards/b-new', () => refusal(404, 'not_found'))
    await renderAppAt('/templates')

    await userEvent.click(
      await screen.findByRole('button', { name: 'Show Team retrospective' }),
    )
    const shown = await screen.findByRole('dialog', {
      name: 'Team retrospective',
    })
    expect(shown).toHaveTextContent('By Grace Hopper')
    expect(shown).toHaveTextContent('Start, stop, keep')
    await userEvent.click(
      within(shown).getByRole('button', { name: 'Use template' }),
    )

    const dialog = await screen.findByRole('dialog', {
      name: 'Start a board from this template',
    })
    const name = within(dialog).getByLabelText('Name')
    expect(name).toHaveValue('Team retrospective')
    await userEvent.clear(name)
    await userEvent.type(name, 'Retro March')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Create board' }),
    )

    await waitFor(() =>
      expect(server.requests('GET', '/api/boards/b-new')).not.toHaveLength(0),
    )
    expect(
      server.requests('POST', '/api/templates/t-retro/boards')[0].body,
    ).toEqual({ name: 'Retro March' })
  })

  it('says so when the template was removed meanwhile', async () => {
    serve([RETRO])
    server.on('POST', '/api/templates/t-retro/boards', () =>
      refusal(404, 'template_gone'),
    )
    await renderAppAt('/templates')

    const tile = await screen.findByRole('listitem', {
      name: 'Team retrospective',
    })
    await userEvent.click(
      within(tile).getByRole('button', { name: 'Use template' }),
    )
    await userEvent.click(
      await screen.findByRole('button', { name: 'Create board' }),
    )

    expect(
      await screen.findByText('This template no longer exists.'),
    ).toBeVisible()
  })
})
