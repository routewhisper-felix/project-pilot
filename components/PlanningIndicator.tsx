'use client'

import { Transition } from '@headlessui/react'

interface PlanningIndicatorProps {
  isVisible: boolean
}

export default function PlanningIndicator({ isVisible }: PlanningIndicatorProps) {
  return (
    <Transition
      show={isVisible}
      enter="transition-opacity duration-300"
      enterFrom="opacity-0"
      enterTo="opacity-100"
      leave="transition-opacity duration-200"
      leaveFrom="opacity-100"
      leaveTo="opacity-0"
    >
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
        <div className="flex items-center gap-1.5">
          <div className="flex gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground/40 animate-pulse [animation-delay:0ms]"></div>
            <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground/40 animate-pulse [animation-delay:150ms]"></div>
            <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground/40 animate-pulse [animation-delay:300ms]"></div>
          </div>
          <span>Planning next steps</span>
        </div>
      </div>
    </Transition>
  )
}

