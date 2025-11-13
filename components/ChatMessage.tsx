'use client'

import React from 'react'
import { Transition } from '@headlessui/react'
import ReactMarkdown from 'react-markdown'

import MessageStates from './MessageStates'

interface ToolExecution {
  id: string
  name: string
  status: 'executing' | 'completed' | 'error'
}

interface ChatMessageProps {
  role: 'user' | 'assistant'
  content: string
  suggestions?: string[]
  onSuggestionClick?: (suggestion: string) => void
  isPlanning?: boolean
  toolExecutions?: ToolExecution[]
  isStreaming?: boolean
}

export default function ChatMessage({ 
  role, 
  content, 
  suggestions = [],
  onSuggestionClick,
  isPlanning = false,
  toolExecutions = [],
  isStreaming = false,
}: ChatMessageProps) {
  const isUser = role === 'user'
  const hasContent = content.trim().length > 0
  // Always show tool indicators when tools exist (for UX - shows what was done)
  // Show planning indicator if planning and no content yet
  // Keep tool indicators visible even after content arrives (completed state)
  const showStates = !isUser && (isPlanning || toolExecutions.length > 0)
  // Hide suggestions when there are active thinking indicators or tool executions
  const showSuggestions = !isUser && suggestions.length > 0 && !isStreaming && !showStates

  if (toolExecutions.length > 0) {
    console.log('[CLIENT] Rendering message with', toolExecutions.length, 'tools:', toolExecutions.map(e => e.name).join(', '))
  }

  return (
    <Transition
      show={true}
      appear
      enter="transition-opacity duration-200"
      enterFrom="opacity-0"
      enterTo="opacity-100"
    >
      <div
        className={`flex flex-col w-full ${
          isUser ? 'items-end' : 'items-start'
        } mb-4`}
      >
        {hasContent && (
          <div
            className={`max-w-[80%] rounded-lg px-4 py-2 shadow-sm ${
              isUser
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-foreground'
            }`}
          >
            {isUser ? (
              <p className="whitespace-pre-wrap break-words">{content}</p>
            ) : (
              <div className="break-words markdown-content">
                <ReactMarkdown
                components={{
                  p: ({ children }) => <p className="my-2 last:mb-0 first:mt-0">{children}</p>,
                  h1: ({ children }) => <h1 className="text-2xl font-semibold mt-4 mb-2 first:mt-0">{children}</h1>,
                  h2: ({ children }) => <h2 className="text-xl font-semibold mt-4 mb-2 first:mt-0">{children}</h2>,
                  h3: ({ children }) => <h3 className="text-lg font-semibold mt-3 mb-2 first:mt-0">{children}</h3>,
                  ul: ({ children }) => <ul className="list-disc pl-6 my-2 space-y-1">{children}</ul>,
                  ol: ({ children }) => <ol className="list-decimal pl-6 my-2 space-y-1">{children}</ol>,
                  li: ({ children }) => <li className="my-1">{children}</li>,
                  code: ({ className, children, ...props }) => {
                    // If className exists, it's likely a code block (has language class)
                    // Inline code won't have className
                    if (className) {
                      // Code block - return as-is, will be wrapped in pre
                      return <code className={className} {...props}>{children}</code>
                    }
                    // Inline code
                    return (
                      <code className="bg-muted-foreground/10 text-foreground px-1.5 py-0.5 rounded text-sm font-mono" {...props}>
                        {children}
                      </code>
                    )
                  },
                  pre: ({ children }) => (
                    <pre className="bg-muted-foreground/10 p-3 rounded-lg overflow-x-auto my-2 text-sm font-mono">
                      {children}
                    </pre>
                  ),
                  blockquote: ({ children }) => (
                    <blockquote className="border-l-4 border-muted-foreground/30 pl-4 italic text-muted-foreground my-2">
                      {children}
                    </blockquote>
                  ),
                  a: ({ href, children }) => (
                    <a href={href} className="text-primary underline hover:text-primary/80" target="_blank" rel="noopener noreferrer">
                      {children}
                    </a>
                  ),
                  hr: () => <hr className="border-muted-foreground/30 my-4" />,
                  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                  em: ({ children }) => <em className="italic">{children}</em>,
                }}
              >
                  {content}
                </ReactMarkdown>
              </div>
            )}
          </div>
        )}
        {showStates && (
          <div className="max-w-[80%] mt-2">
            <MessageStates
              isPlanning={isPlanning && !hasContent}
              toolExecutions={toolExecutions}
            />
          </div>
        )}
        {showSuggestions && (
          <Transition
            show={true}
            appear
            enter="transition-opacity duration-300 delay-200"
            enterFrom="opacity-0"
            enterTo="opacity-100"
          >
            <div className="flex flex-wrap gap-2 mt-2 max-w-[80%]">
              {suggestions.map((suggestion, index) => (
                <button
                  key={index}
                  onClick={() => onSuggestionClick?.(suggestion)}
                  className="rounded-full bg-secondary/50 hover:bg-secondary border border-border px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors duration-200 cursor-pointer"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </Transition>
        )}
      </div>
    </Transition>
  )
}
