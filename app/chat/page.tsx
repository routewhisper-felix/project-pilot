'use client'

import { useChat } from 'ai/react'
import { useEffect, useRef, useState } from 'react'
import Header from '@/components/Header'
import ChatMessage from '@/components/ChatMessage'
import ChatInput from '@/components/ChatInput'

const INITIAL_SUGGESTIONS = [
  'Help me research my product idea',
  'What are the must-fields for my business?',
  'I need help validating my business concept',
  'Can you help me understand my target market?',
]

interface ToolExecution {
  id: string
  name: string
  status: 'executing' | 'completed' | 'error'
  startTime?: number
  endTime?: number
}

export default function ChatPage() {
  const { messages, append, isLoading, error } = useChat({
    api: '/api/chat',
  })

  const [suggestions, setSuggestions] = useState<Record<string, string[]>>({})
  const [loadingSuggestions, setLoadingSuggestions] = useState<Record<string, boolean>>({})
  const [toolExecutions, setToolExecutions] = useState<Record<string, ToolExecution[]>>({})
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const lastAssistantMessageIdRef = useRef<string | null>(null)
  const processedMessageIdsRef = useRef<Set<string>>(new Set())

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Track tool calls from messages
  useEffect(() => {
    const newToolExecutions: Record<string, ToolExecution[]> = {}
    
    messages.forEach((message) => {
      if (message.role === 'assistant' && message.id) {
        const messageId = message.id
        const executions: ToolExecution[] = []
        
        // Check if message has tool calls (from AI SDK format)
        if (message.toolInvocations && message.toolInvocations.length > 0) {
          message.toolInvocations.forEach((invocation: any) => {
            const toolId = invocation.toolCallId || invocation.id || `${messageId}-${invocation.toolName}`
            const status = invocation.state === 'result' || invocation.result ? 'completed' : 
                          invocation.state === 'error' ? 'error' : 'executing'
            
            executions.push({
              id: toolId,
              name: invocation.toolName || invocation.name,
              status,
            })
          })
        }
        
        // Also check for tool calls in different format
        if (message.toolCalls && message.toolCalls.length > 0) {
          message.toolCalls.forEach((toolCall: any) => {
            const toolId = toolCall.id || `${messageId}-${toolCall.name}`
            executions.push({
              id: toolId,
              name: toolCall.name || toolCall.toolName,
              status: 'executing',
            })
          })
        }
        
        if (executions.length > 0) {
          newToolExecutions[messageId] = executions
        }
      }
    })
    
    setToolExecutions(newToolExecutions)
  }, [messages])

  // Fetch suggestions after assistant message completes
  useEffect(() => {
    if (!isLoading && messages.length > 0) {
      const lastMessage = messages[messages.length - 1]
      
      // Check if this is a new assistant message that just completed and we haven't processed yet
      if (
        lastMessage.role === 'assistant' &&
        lastMessage.id !== lastAssistantMessageIdRef.current &&
        !processedMessageIdsRef.current.has(lastMessage.id) &&
        !loadingSuggestions[lastMessage.id]
      ) {
        lastAssistantMessageIdRef.current = lastMessage.id
        processedMessageIdsRef.current.add(lastMessage.id)
        fetchSuggestions(lastMessage.id)
      }
    }
  }, [isLoading, messages, loadingSuggestions])

  const fetchSuggestions = async (messageId: string) => {
    setLoadingSuggestions((prev) => ({ ...prev, [messageId]: true }))

    try {
      const response = await fetch('/api/chat/suggestions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ messages }),
      })

      if (!response.ok) {
        throw new Error('Failed to fetch suggestions')
      }

      const data = await response.json()
      setSuggestions((prev) => ({
        ...prev,
        [messageId]: data.suggestions || [],
      }))
    } catch (error) {
      console.error('Error fetching suggestions:', error)
      // Don't set suggestions on error, just hide loading state
    } finally {
      setLoadingSuggestions((prev) => {
        const next = { ...prev }
        delete next[messageId]
        return next
      })
    }
  }

  const handleSend = (message: string) => {
    append({
      role: 'user',
      content: message,
    })
  }

  const handleSuggestionClick = (suggestion: string) => {
    handleSend(suggestion)
  }

  // Check if thinking bubble should be shown
  // Only show if loading and last message is not from assistant (streaming hasn't started)
  // With new architecture, we show planning/tool indicators instead
  const showThinkingBubble = false // Disabled in favor of planning indicators

  return (
    <div className="flex h-screen flex-col bg-background">
      <Header />
      <div className="flex-1 overflow-y-auto bg-background">
        <div className="mx-auto max-w-4xl px-4 py-6">
          {messages.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center">
              <div className="text-center mb-8">
                <h2 className="mb-2 text-2xl font-semibold text-foreground">
                  Welcome to Next.js Chatbot
                </h2>
                <p className="text-muted-foreground">
                  Start a conversation by typing a message below.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 justify-center max-w-2xl">
                {INITIAL_SUGGESTIONS.map((suggestion, index) => (
                  <button
                    key={index}
                    onClick={() => handleSend(suggestion)}
                    disabled={isLoading}
                    className="rounded-lg bg-secondary hover:bg-secondary/80 border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-secondary"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((message) => {
            const isLastMessage = message.id === messages[messages.length - 1]?.id
            const isStreaming = isLoading && isLastMessage && message.role === 'assistant'
            const isPlanning = isLoading && isLastMessage && message.role === 'assistant' && !message.content?.trim()
            const messageToolExecutions = toolExecutions[message.id] || []
            
            return (
              <ChatMessage
                key={message.id}
                role={message.role}
                content={message.content || ''}
                suggestions={suggestions[message.id]}
                onSuggestionClick={handleSuggestionClick}
                isPlanning={isPlanning}
                toolExecutions={messageToolExecutions}
                isStreaming={isStreaming}
              />
            )
          })}
          {showThinkingBubble && (
            <div className="flex justify-start mb-4">
              <div className="rounded-lg bg-muted px-4 py-2 shadow-sm">
                <p className="text-muted-foreground">Thinking...</p>
              </div>
            </div>
          )}
          {error && (
            <div className="mb-4 rounded-lg bg-destructive/10 border border-destructive/20 px-4 py-3">
              <p className="text-sm text-destructive">
                Error: {error.message || 'Failed to send message'}
              </p>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>
      <ChatInput onSend={handleSend} isLoading={isLoading} />
    </div>
  )
}
