import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import TrackCard from './TrackCard'
import type { TrackEntry } from '@/lib/types'

const track: TrackEntry = { id: 'abc', artist: 'Bicep', title: 'Glue', bpm: 130, key: '6A' }
const defaultProps = {
  track,
  index: 0,
  onDelete: vi.fn(),
  onDragStart: vi.fn(),
  onDragOver: vi.fn(),
  onDrop: vi.fn(),
}

describe('TrackCard', () => {
  it('renders artist and title', () => {
    render(<TrackCard {...defaultProps} />)
    expect(screen.getByText('Bicep')).toBeInTheDocument()
    expect(screen.getByText('Glue', { exact: false })).toBeInTheDocument()
  })

  it('renders BPM and key badges', () => {
    render(<TrackCard {...defaultProps} />)
    expect(screen.getByText('130 BPM')).toBeInTheDocument()
    expect(screen.getByText('6A')).toBeInTheDocument()
  })

  it('renders track position number', () => {
    render(<TrackCard {...defaultProps} index={2} />)
    expect(screen.getByText('3')).toBeInTheDocument()
  })

  it('calls onDelete with track id when delete is clicked', async () => {
    const onDelete = vi.fn()
    render(<TrackCard {...defaultProps} onDelete={onDelete} />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /delete/i }))
    expect(onDelete).toHaveBeenCalledWith('abc')
  })

  it('renders Find on YouTube link that opens cobalt.tools', () => {
    render(<TrackCard {...defaultProps} />)
    const link = screen.getByRole('link', { name: /youtube/i })
    expect(link).toHaveAttribute('href', 'https://cobalt.tools')
    expect(link).toHaveAttribute('target', '_blank')
  })
})
