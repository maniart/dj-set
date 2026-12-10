'use client'
import ReactMarkdown from 'react-markdown'

interface MessageResponseProps {
  content: string
}

export function MessageResponse({ content }: MessageResponseProps) {
  return (
    <div className="prose prose-sm prose-invert max-w-none">
      <ReactMarkdown>{content}</ReactMarkdown>
    </div>
  )
}
