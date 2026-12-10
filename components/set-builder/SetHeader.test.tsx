import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import SetHeader from './SetHeader'
import type { DJSet } from '@/lib/types'

const sets: DJSet[] = [
  { id: '1', name: 'Friday Set', tracks: [], updatedAt: '' },
  { id: '2', name: 'Saturday Set', tracks: [], updatedAt: '' },
]

describe('SetHeader', () => {
  it('renders active set name in input', () => {
    render(<SetHeader activeSet={sets[0]} sets={sets} onRename={vi.fn()} onSelectSet={vi.fn()} onNewSet={vi.fn()} />)
    expect(screen.getByDisplayValue('Friday Set')).toBeInTheDocument()
  })

  it('calls onRename when Enter is pressed after editing name', async () => {
    const onRename = vi.fn()
    render(<SetHeader activeSet={sets[0]} sets={sets} onRename={onRename} onSelectSet={vi.fn()} onNewSet={vi.fn()} />)
    const user = userEvent.setup()
    const input = screen.getByDisplayValue('Friday Set')
    await user.clear(input)
    await user.type(input, 'Sunday Set')
    await user.keyboard('{Enter}')
    expect(onRename).toHaveBeenCalledWith('Sunday Set')
  })

  it('calls onNewSet when New Set is clicked', async () => {
    const onNewSet = vi.fn()
    render(<SetHeader activeSet={sets[0]} sets={sets} onRename={vi.fn()} onSelectSet={vi.fn()} onNewSet={onNewSet} />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /new set/i }))
    expect(onNewSet).toHaveBeenCalled()
  })
})
