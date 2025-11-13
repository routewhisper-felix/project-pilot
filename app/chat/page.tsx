'use client'

import { useChat } from '@ai-sdk/react'
import { useEffect, useRef, useState } from 'react'
import Header from '@/components/Header'
import ChatMessage from '@/components/ChatMessage'
import ChatInput from '@/components/ChatInput'

const INITIAL_SUGGESTIONS = [
  'Help me research my product idea',
  'I need help validating my business',
  'What are the must-fields for my business?',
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
  const [toolExecutions, setToolExecutions] = useState<Record<string, ToolExecution[]>>({})
  const activeToolCallsRef = useRef<Record<string, ToolExecution[]>>({})
  
  const { messages, sendMessage, isLoading, error, status, stop } = useChat({
    api: '/api/chat',
    onToolCall: async ({ toolCall }) => {
      console.log('[CLIENT] Tool call detected:', toolCall.toolName)
      
      // Track tool calls as they happen in real-time
      const currentMessageId = messages[messages.length - 1]?.id || 'current'
      
      if (!activeToolCallsRef.current[currentMessageId]) {
        activeToolCallsRef.current[currentMessageId] = []
      }
      
      // Check if this tool call already exists
      const existingIndex = activeToolCallsRef.current[currentMessageId].findIndex(
        (tc) => tc.id === toolCall.toolCallId
      )
      
      if (existingIndex === -1) {
        // Add new tool call
        const newToolCall = {
          id: toolCall.toolCallId,
          name: toolCall.toolName,
          status: 'executing' as const,
          startTime: Date.now(),
        }
        activeToolCallsRef.current[currentMessageId].push(newToolCall)
        
        // Update state to trigger re-render
        setToolExecutions((prev) => ({
          ...prev,
          [currentMessageId]: [...activeToolCallsRef.current[currentMessageId]],
        }))
      }
    },
  })

  // Track message updates to see when text content arrives
  // Enhanced v6: Support both content (legacy) and parts (v6) formats
  useEffect(() => {
    if (messages.length > 0) {
      const lastMessage = messages[messages.length - 1]
      if (lastMessage.role === 'assistant') {
        // Handle v6 parts array structure if present
        const messageAny = lastMessage as any
        if (messageAny.parts && Array.isArray(messageAny.parts)) {
          const textParts = messageAny.parts.filter((p: any) => p.type === 'text')
          const totalLength = textParts.reduce((sum: number, p: any) => sum + (p.text?.length || 0), 0)
          if (totalLength > 0) {
            console.log(`[CLIENT] Assistant message updated: ${totalLength} chars (v6 parts format)`)
          }
        } else if (lastMessage.content) {
          // Legacy content format
          const contentLength = lastMessage.content.length
          if (contentLength > 0) {
            console.log(`[CLIENT] Assistant message updated: ${contentLength} chars`)
          }
        }
      }
    }
  }, [messages])

  const [suggestions, setSuggestions] = useState<Record<string, string[]>>({})
  const [loadingSuggestions, setLoadingSuggestions] = useState<Record<string, boolean>>({})
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const lastAssistantMessageIdRef = useRef<string | null>(null)
  const processedMessageIdsRef = useRef<Set<string>>(new Set())

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Track tool calls from messages (primary method - works with AI SDK streaming)
  useEffect(() => {
    setToolExecutions((prevExecutions) => {
      const newToolExecutions: Record<string, ToolExecution[]> = { ...prevExecutions }
      
      messages.forEach((message) => {
        if (message.role === 'assistant' && message.id) {
          const messageId = message.id
          const executions: ToolExecution[] = []
          
          // Check if message has tool invocations (AI SDK v4 format)
          const messageAny = message as any
          
          // AI SDK v4 uses toolInvocations array
          if (messageAny.toolInvocations && Array.isArray(messageAny.toolInvocations)) {
            messageAny.toolInvocations.forEach((invocation: any) => {
              const toolId = invocation.toolCallId || invocation.id || `${messageId}-${invocation.toolName || invocation.name}`
              const toolName = invocation.toolName || invocation.name
              
              // Determine status based on invocation state
              let status: 'executing' | 'completed' | 'error' = 'executing'
              if (invocation.state === 'result' || invocation.result !== undefined) {
                status = 'completed'
              } else if (invocation.state === 'error' || invocation.error) {
                status = 'error'
              } else if (invocation.state === 'call' || !invocation.state) {
                status = 'executing'
              }
              
              if (toolName) {
                const execution = {
                  id: toolId,
                  name: toolName,
                  status,
                }
                executions.push(execution)
              }
            })
          }
          
          // Also check for tool calls in different format (legacy or alternative)
          if (messageAny.toolCalls && Array.isArray(messageAny.toolCalls)) {
            messageAny.toolCalls.forEach((toolCall: any) => {
              const toolId = toolCall.id || toolCall.toolCallId || `${messageId}-${toolCall.name || toolCall.toolName}`
              const toolName = toolCall.name || toolCall.toolName
              
              if (toolName) {
                // Check if we already have this tool in executions (from toolInvocations)
                const existing = executions.find((e) => e.id === toolId || e.name === toolName)
                if (!existing) {
                  executions.push({
                    id: toolId,
                    name: toolName,
                    status: 'executing',
                  })
                }
              }
            })
          }
          
          // Merge with any active tool calls tracked via experimental_onToolCall
          if (activeToolCallsRef.current[messageId]) {
            const activeCalls = activeToolCallsRef.current[messageId]
            activeCalls.forEach((activeCall) => {
              const existing = executions.find((e) => e.id === activeCall.id || e.name === activeCall.name)
              if (!existing) {
                executions.push(activeCall)
              } else {
                // Update existing execution with active call status if it's executing
                if (activeCall.status === 'executing') {
                  existing.status = activeCall.status
                }
              }
            })
          }
          
          // If message has content and streaming is done, mark all executing tools as completed
          const messageHasContent = message.content && message.content.trim().length > 0
          const isLastMessage = message.id === messages[messages.length - 1]?.id
          if (messageHasContent && !isLoading && isLastMessage) {
            executions.forEach((exec) => {
              if (exec.status === 'executing') {
                exec.status = 'completed'
                exec.endTime = Date.now()
              }
            })
          }
          
          if (executions.length > 0) {
            newToolExecutions[messageId] = executions
            console.log('[CLIENT] Found', executions.length, 'tools for message:', executions.map(e => `${e.name}(${e.status})`).join(', '))
          } else if (newToolExecutions[messageId] && !activeToolCallsRef.current[messageId]) {
            // Clean up if no executions found and no active calls
            delete newToolExecutions[messageId]
          }
        }
      })
      
      return newToolExecutions
    })
  }, [messages, isLoading])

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
    // sendMessage accepts either { text: string } or a full message object
    sendMessage({
      text: message,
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
            
            // Enhanced v6: Extract content from parts array if present, otherwise use legacy content
            const messageAny = message as any
            let messageContent = ''
            let hasContent = false
            
            if (messageAny.parts && Array.isArray(messageAny.parts)) {
              // v6 parts format: extract text from parts
              const textParts = messageAny.parts.filter((p: any) => p.type === 'text')
              messageContent = textParts.map((p: any) => p.text || '').join('')
              hasContent = messageContent.trim().length > 0
            } else {
              // Legacy format: use content directly
              messageContent = message.content || ''
              hasContent = messageContent.trim().length > 0
            }
            
            const isPlanning = isLoading && isLastMessage && message.role === 'assistant' && !hasContent
            
            // Get tool executions for this message, with fallback to active calls
            const messageId = message.id || 'current'
            const messageToolExecutions = toolExecutions[messageId] || 
              (isLastMessage && activeToolCallsRef.current[messageId] ? activeToolCallsRef.current[messageId] : [])
            
            // For the last streaming message, also check if there are any tool invocations in the message itself
            // This helps catch tool calls that are happening during streaming
            let activeToolExecutions = messageToolExecutions
            
            // Enhanced v6: Check for tool invocations in parts array
            if (messageAny.parts && Array.isArray(messageAny.parts)) {
              const toolInvocationParts = messageAny.parts.filter((p: any) => p.type === 'tool-invocation' || p.type === 'tool-call')
              if (toolInvocationParts.length > 0) {
                const activeExecutions: ToolExecution[] = [...messageToolExecutions]
                toolInvocationParts.forEach((part: any) => {
                  const invocation = part.toolInvocation || part.toolCall
                  if (invocation) {
                    const toolName = invocation.toolName || invocation.name
                    const toolId = invocation.toolCallId || invocation.id || `${messageId}-${toolName}`
                    
                    if (toolName) {
                      let status: 'executing' | 'completed' | 'error' = 'executing'
                      if (invocation.state === 'result' || invocation.result !== undefined) {
                        status = 'completed'
                      } else if (invocation.state === 'error' || invocation.error) {
                        status = 'error'
                      }
                      
                      const existing = activeExecutions.find((e) => e.id === toolId || e.name === toolName)
                      if (!existing) {
                        activeExecutions.push({
                          id: toolId,
                          name: toolName,
                          status,
                          ...(status === 'completed' ? { endTime: Date.now() } : {}),
                        })
                      } else {
                        if (status === 'completed' || status === 'error') {
                          existing.status = status
                          if (status === 'completed' && !existing.endTime) {
                            existing.endTime = Date.now()
                          }
                        }
                      }
                    }
                  }
                })
                
                if (activeExecutions.length > 0) {
                  activeToolExecutions = activeExecutions
                }
              }
            }
            
            // Legacy format: Check toolInvocations array
            if (isStreaming && messageAny.toolInvocations && Array.isArray(messageAny.toolInvocations)) {
              const activeExecutions: ToolExecution[] = [...messageToolExecutions]
              messageAny.toolInvocations.forEach((invocation: any) => {
                const toolName = invocation.toolName || invocation.name
                const toolId = invocation.toolCallId || invocation.id || `${messageId}-${toolName}`
                
                if (toolName) {
                  // Determine status based on invocation state
                  let status: 'executing' | 'completed' | 'error' = 'executing'
                  if (invocation.state === 'result' || invocation.result !== undefined || invocation.state === 'partial-result') {
                    status = 'completed'
                  } else if (invocation.state === 'error' || invocation.error) {
                    status = 'error'
                  }
                  
                  // Check if already exists
                  const existing = activeExecutions.find((e) => e.id === toolId || e.name === toolName)
                  if (!existing) {
                    activeExecutions.push({
                      id: toolId,
                      name: toolName,
                      status,
                      ...(status === 'completed' ? { endTime: Date.now() } : {}),
                    })
                  } else {
                    // Update status if tool completed or errored
                    if (status === 'completed' || status === 'error') {
                      existing.status = status
                      if (status === 'completed' && !existing.endTime) {
                        existing.endTime = Date.now()
                      }
                    }
                  }
                }
              })
              
              if (activeExecutions.length > 0) {
                activeToolExecutions = activeExecutions
              }
            }
            
            return (
            <ChatMessage
              key={message.id}
              role={message.role}
                content={messageContent}
                suggestions={suggestions[message.id]}
                onSuggestionClick={handleSuggestionClick}
                isPlanning={isPlanning}
                toolExecutions={activeToolExecutions.length > 0 ? activeToolExecutions : messageToolExecutions}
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
