import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

import App from '@/App'

/** Renders the whole application as if the browser had opened `path`. */
export function renderAppAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}
