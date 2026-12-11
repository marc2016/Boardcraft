import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

import App from '@/App'

/**
 * Renders the whole application as if the browser had opened `path`, and waits
 * until it knows from the server whether somebody is signed in.
 */
export async function renderAppAt(path: string) {
  const view = render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
  await waitFor(() => {
    if (screen.queryByText('Loading…')) {
      throw new Error('The application is still loading')
    }
  })
  return view
}
