import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { DocsPage } from '../DocsPage'

describe('DocsPage', () => {
  it('renders the standardized onboarding sections', () => {
    render(
      <MemoryRouter>
        <DocsPage />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: /merchant api documentation that helps vendors onboard cleanly/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /onboarding checklist/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /sign every merchant request with hmac-sha256/i })).toBeInTheDocument()
    expect(screen.getAllByText(/https:\/\/api\.elitepayx\.com\/v1/i).length).toBeGreaterThan(0)
  })
})
