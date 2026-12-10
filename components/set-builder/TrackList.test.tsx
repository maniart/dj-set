import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import TrackList from './TrackList'
import type { TrackEntry } from '@/lib/types'

const tracks: TrackEntry[] = [
  { id: '1', artist: 'Bicep', title: 'Glue' },
  { id: '2', artist: 'Four Tet', title: 'Baby' },
  { id: '3', artist: 'Caribou', title: 'Sun' },
]

describe('TrackList', () => {
  it('renders all tracks', () => {
    render(<TrackList tracks={tracks} onDelete={vi.fn()} onReorder={vi.fn()} />)
    expect(screen.getByText('Bicep')).toBeInTheDocument()
    expect(screen.getByText('Four Tet')).toBeInTheDocument()
    expect(screen.getByText('Caribou')).toBeInTheDocument()
  })

  it('renders empty state when no tracks', () => {
    render(<TrackList tracks={[]} onDelete={vi.fn()} onReorder={vi.fn()} />)
    expect(screen.getByText(/add your first track/i)).toBeInTheDocument()
  })
})
