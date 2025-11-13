'use client'

import { Transition } from '@headlessui/react'

interface ToolExecutionIndicatorProps {
  toolName: string
  status: 'executing' | 'completed' | 'error'
  isCollapsible?: boolean
}

const toolDisplayNames: Record<string, string> = {
  web_scraper: 'Researching website',
  competitive_analysis: 'Analyzing competitors',
  target_market_data: 'Gathering market data',
  channel_performance: 'Analyzing channels',
  gap_detector: 'Checking progress',
  consistency_checker: 'Validating consistency',
  quality_validator: 'Validating quality',
  refinement_suggester: 'Generating suggestions',
  template_generator: 'Generating template',
  research_web_content: 'Researching content',
  validate_content: 'Validating content',
  generate_content: 'Generating content',
}

function getToolDisplayName(toolName: string): string {
  return toolDisplayNames[toolName] || toolName.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())
}

export default function ToolExecutionIndicator({
  toolName,
  status,
  isCollapsible = true,
}: ToolExecutionIndicatorProps) {
  const displayName = getToolDisplayName(toolName)


  return (
    <Transition
      show={true}
      enter="transition-opacity duration-200"
      enterFrom="opacity-0"
      enterTo="opacity-100"
    >
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        {status === 'executing' && (
          <>
            <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></div>
            <span>{displayName}...</span>
          </>
        )}
        {status === 'completed' && (
          <>
            <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>
            <span>{displayName}</span>
          </>
        )}
        {status === 'error' && (
          <>
            <div className="w-1.5 h-1.5 rounded-full bg-destructive"></div>
            <span>{displayName} (error)</span>
          </>
        )}
      </div>
    </Transition>
  )
}

