"use client";

import { useChat } from 'ai/react';
import ChatMessage from '@/components/ChatMessage';
import ChatInput from '@/components/ChatInput';
import Header from '@/components/Header';
import { useEffect, useRef } from 'react';
import { SparklesIcon } from '@heroicons/react/24/outline';
import { 
  LightBulbIcon, 
  CodeBracketIcon, 
  BeakerIcon, 
  BugAntIcon 
} from '@heroicons/react/24/solid';

export default function ChatPage() {
  const { messages, input, handleInputChange, handleSubmit, isLoading, stop, error } = useChat({
    api: '/api/chat',
    onResponse: async (response) => {
      console.log('[chat] onResponse:', { 
        status: response.status, 
        ok: response.ok,
        headers: Object.fromEntries(response.headers.entries()),
        contentType: response.headers.get('content-type')
      });
      
      // Log first chunk of response body for debugging
      if (!response.ok) {
        const text = await response.clone().text();
        console.error('[chat] non-ok response body:', text.substring(0, 500));
      }
    },
    onFinish: (message) => {
      console.log('[chat] onFinish:', { messageId: message.id, role: message.role, contentLength: message.content.length });
    },
    onError: (error) => {
      console.error('[chat] onError:', error, {
        message: error.message,
        stack: error.stack,
        cause: error.cause
      });
    },
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    console.log('[chat] messages updated:', { count: messages.length, isLoading });
  }, [messages, isLoading]);

  useEffect(() => {
    if (error) {
      console.error('[chat] error state:', error);
    }
  }, [error]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  return (
    <div className="flex flex-col h-screen bg-white dark:bg-gray-950">
      <Header />

      {/* Messages */}
      <div className="flex-1 overflow-y-auto">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full px-4 text-center">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center mb-4">
              <SparklesIcon className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
              How can I help you today?
            </h2>
            <p className="text-gray-600 dark:text-gray-400 max-w-md">
              Ask me anything, and I&apos;ll do my best to assist you with clear and helpful responses.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-8 max-w-2xl w-full">
              <button
                onClick={() => {
                  const event = {
                    target: { value: "Explain quantum computing in simple terms" }
                  } as any;
                  handleInputChange(event);
                }}
                className="group p-4 text-left rounded-xl border border-gray-200 dark:border-gray-800 hover:border-blue-500 dark:hover:border-blue-500 hover:shadow-md transition-all"
              >
                <LightBulbIcon className="w-5 h-5 text-gray-400 group-hover:text-blue-500 mb-2 transition-colors" />
                <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  Explain quantum computing
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  in simple terms
                </div>
              </button>
              
              <button
                onClick={() => {
                  const event = {
                    target: { value: "Write a Python function to calculate fibonacci numbers" }
                  } as any;
                  handleInputChange(event);
                }}
                className="group p-4 text-left rounded-xl border border-gray-200 dark:border-gray-800 hover:border-blue-500 dark:hover:border-blue-500 hover:shadow-md transition-all"
              >
                <CodeBracketIcon className="w-5 h-5 text-gray-400 group-hover:text-blue-500 mb-2 transition-colors" />
                <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  Write a Python function
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  to calculate fibonacci numbers
                </div>
              </button>
              
              <button
                onClick={() => {
                  const event = {
                    target: { value: "What are the best practices for React hooks?" }
                  } as any;
                  handleInputChange(event);
                }}
                className="group p-4 text-left rounded-xl border border-gray-200 dark:border-gray-800 hover:border-blue-500 dark:hover:border-blue-500 hover:shadow-md transition-all"
              >
                <BeakerIcon className="w-5 h-5 text-gray-400 group-hover:text-blue-500 mb-2 transition-colors" />
                <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  React hooks best practices
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Tips for better code
                </div>
              </button>
              
              <button
                onClick={() => {
                  const event = {
                    target: { value: "Help me debug a TypeScript error" }
                  } as any;
                  handleInputChange(event);
                }}
                className="group p-4 text-left rounded-xl border border-gray-200 dark:border-gray-800 hover:border-blue-500 dark:hover:border-blue-500 hover:shadow-md transition-all"
              >
                <BugAntIcon className="w-5 h-5 text-gray-400 group-hover:text-blue-500 mb-2 transition-colors" />
                <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  Debug TypeScript error
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Get help with errors
                </div>
              </button>
            </div>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto">
            {messages.map((message) => (
              <ChatMessage key={message.id} message={message} />
            ))}
            {isLoading && messages[messages.length - 1]?.role === 'user' && (
              <div className="flex gap-4 p-4 bg-gray-50 dark:bg-gray-900">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 text-white flex items-center justify-center">
                    <SparklesIcon className="w-5 h-5" />
                  </div>
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-sm mb-2">Assistant</div>
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input */}
      <ChatInput
        input={input}
        isLoading={isLoading}
        handleInputChange={handleInputChange}
        handleSubmit={handleSubmit}
        stop={stop}
      />
    </div>
  );
}
 
