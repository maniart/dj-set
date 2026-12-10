import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import TrackForm from './TrackForm'

describe('TrackForm', () => {
  it('renders artist and title inputs', () => {
    render(<TrackForm onAdd={vi.fn()} />)
    expect(screen.getByPlaceholderText('Artist')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Title')).toBeInTheDocument()
  })

  it('renders optional BPM and Key inputs', () => {
    render(<TrackForm onAdd={vi.fn()} />)
    expect(screen.getByPlaceholderText('BPM')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Key')).toBeInTheDocument()
  })

  it('calls onAdd with form values and clears the form', async () => {
    const onAdd = vi.fn()
    render(<TrackForm onAdd={onAdd} />)
    const user = userEvent.setup()

    await user.type(screen.getByPlaceholderText('Artist'), 'Bicep')
    await user.type(screen.getByPlaceholderText('Title'), 'Glue')
    await user.type(screen.getByPlaceholderText('BPM'), '130')
    await user.click(screen.getByRole('button', { name: /add/i }))

    expect(onAdd).toHaveBeenCalledWith({ artist: 'Bicep', title: 'Glue', bpm: 130, key: undefined })
    expect(screen.getByPlaceholderText('Artist')).toHaveValue('')
  })

  it('does not call onAdd when artist or title is empty', async () => {
    const onAdd = vi.fn()
    render(<TrackForm onAdd={onAdd} />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /add/i }))
    expect(onAdd).not.toHaveBeenCalled()
  })

  it('submits on Enter key', async () => {
    const onAdd = vi.fn()
    render(<TrackForm onAdd={onAdd} />)
    const user = userEvent.setup()
    await user.type(screen.getByPlaceholderText('Artist'), 'Bicep')
    await user.type(screen.getByPlaceholderText('Title'), 'Glue')
    await user.keyboard('{Enter}')
    expect(onAdd).toHaveBeenCalled()
  })
})
