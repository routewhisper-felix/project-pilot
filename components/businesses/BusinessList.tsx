'use client'

import type { Business } from '@/lib/storage/types'
import BusinessCard from './BusinessCard'

interface BusinessListProps {
  businesses: Business[]
  onEdit: (business: Business) => void
  onDelete: (business: Business) => void
}

/**
 * Business list component
 * 
 * Displays a grid of business cards.
 */
export default function BusinessList({ businesses, onEdit, onDelete }: BusinessListProps) {
  if (businesses.length === 0) {
    return null
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {businesses.map((business) => (
        <BusinessCard
          key={business.id}
          business={business}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  )
}

