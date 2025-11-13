'use client'

import PlanningIndicator from './PlanningIndicator'
import ToolExecutionIndicator from './ToolExecutionIndicator'

interface ToolExecution {
  id: string
  name: string
  status: 'executing' | 'completed' | 'error'
  startTime?: number
  endTime?: number
}

interface MessageStatesProps {
  isPlanning?: boolean
  toolExecutions?: ToolExecution[]
}

export default function MessageStates({
  isPlanning = false,
  toolExecutions = [],
}: MessageStatesProps) {
  const hasTools = toolExecutions.length > 0


  if (!isPlanning && !hasTools) {
    return null
  }

  return (
    <div className="mb-3 space-y-2">
      <PlanningIndicator isVisible={isPlanning} />
      
      {hasTools && (
        <div className="space-y-1.5 pl-4 border-l-2 border-muted-foreground/20">
          {toolExecutions.map((tool) => (
            <ToolExecutionIndicator
              key={tool.id}
              toolName={tool.name}
              status={tool.status}
              isCollapsible={false}
            />
          ))}
        </div>
      )}
    </div>
  )
}

