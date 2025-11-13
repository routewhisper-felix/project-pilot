'use client'

import type { LayoutSpec } from '@/lib/overview/types'
import { cn } from '@/lib/utils'

interface LayoutGridProps {
  layout: LayoutSpec
  children: (item: LayoutSpec['items'][0], index: number) => React.ReactNode
  className?: string
}

export default function LayoutGrid({ layout, children, className }: LayoutGridProps) {
  const { grid, items } = layout

  // Sort items by order
  const sortedItems = [...items].sort((a, b) => a.order - b.order)

  return (
    <div
      className={cn(
        'grid w-full',
        `grid-cols-${grid.columns}`,
        `gap-${grid.gap.replace('rem', '').replace('.', '-')}`,
        className
      )}
      style={{
        gridTemplateColumns: `repeat(${grid.columns}, minmax(0, 1fr))`,
        gap: grid.gap,
      }}
    >
      {sortedItems.map((item, index) => {
        const minHeightStyle = item.minHeight ? { minHeight: item.minHeight } : {}

        // Calculate grid column span (using CSS custom properties for dynamic values)
        const gridColumnSpan = `span ${item.colSpan} / span ${item.colSpan}`
        const gridRowSpan = item.rowSpan ? `span ${item.rowSpan} / span ${item.rowSpan}` : 'auto'

        // Base styles
        const baseStyle: React.CSSProperties = {
          gridColumn: gridColumnSpan,
          gridRow: gridRowSpan,
          order: item.order,
          ...minHeightStyle,
        }

        // Responsive styles (using media queries would require CSS-in-JS or style tag)
        // For now, we'll use Tailwind's responsive utilities where possible
        const responsiveOrderClasses: string[] = []
        if (item.responsive?.sm) {
          responsiveOrderClasses.push(`sm:order-${item.responsive.sm.order}`)
        }
        if (item.responsive?.md) {
          responsiveOrderClasses.push(`md:order-${item.responsive.md.order}`)
        }
        if (item.responsive?.lg) {
          responsiveOrderClasses.push(`lg:order-${item.responsive.lg.order}`)
        }
        if (item.responsive?.xl) {
          responsiveOrderClasses.push(`xl:order-${item.responsive.xl.order}`)
        }

        return (
          <div
            key={item.field}
            className={cn('transition-all duration-300', ...responsiveOrderClasses)}
            style={baseStyle}
          >
            {children(item, index)}
          </div>
        )
      })}
    </div>
  )
}

