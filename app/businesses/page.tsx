'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/Header'
import DeleteConfirmDialog from '@/components/DeleteConfirmDialog'
import BusinessForm from '@/components/BusinessForm'
import BusinessList from '@/components/businesses/BusinessList'
import type { Business } from '@/lib/storage/types'
import { useBusinesses } from '@/lib/business/hooks/use-businesses'

export default function BusinessesPage() {
  const router = useRouter()
  const {
    businesses,
    isLoading,
    error,
    createBusiness: createBusinessInHook,
    updateBusiness: updateBusinessInHook,
    deleteBusiness: deleteBusinessInHook,
  } = useBusinesses()
  
  const [deleteDialog, setDeleteDialog] = useState<{
    isOpen: boolean
    business: Business | null
    isLoading: boolean
  }>({
    isOpen: false,
    business: null,
    isLoading: false,
  })
  const [businessForm, setBusinessForm] = useState<{
    isOpen: boolean
    business: Business | null
    isLoading: boolean
  }>({
    isOpen: false,
    business: null,
    isLoading: false,
  })

  const handleCreateBusiness = () => {
    setBusinessForm({
      isOpen: true,
      business: null,
      isLoading: false,
    })
  }

  const handleEditBusiness = (business: Business) => {
    setBusinessForm({
      isOpen: true,
      business,
      isLoading: false,
    })
  }

  const handleSaveBusiness = async (name: string, description: string | null) => {
    setBusinessForm((prev) => ({ ...prev, isLoading: true }))

    try {
      if (businessForm.business) {
        // Update existing business
        await updateBusinessInHook(businessForm.business.id, name, description)
      } else {
        // Create new business
        const business = await createBusinessInHook(name, description)
        if (business) {
          // Close form
          setBusinessForm({
            isOpen: false,
            business: null,
            isLoading: false,
          })

          // Navigate to wizard with business ID (wizard is required for new businesses)
          router.push(`/wizard?businessId=${business.id}`)
          return
        }
      }

      // Close form
      setBusinessForm({
        isOpen: false,
        business: null,
        isLoading: false,
      })
    } catch (err) {
      setBusinessForm((prev) => ({ ...prev, isLoading: false }))
    }
  }

  const handleCloseBusinessForm = () => {
    if (!businessForm.isLoading) {
      setBusinessForm({
        isOpen: false,
        business: null,
        isLoading: false,
      })
    }
  }

  const handleDeleteClick = (business: Business) => {
    setDeleteDialog({
      isOpen: true,
      business,
      isLoading: false,
    })
  }

  const handleDeleteConfirm = async () => {
    if (!deleteDialog.business) return

    setDeleteDialog((prev) => ({ ...prev, isLoading: true }))

    try {
      // Delete business (cascade will delete all modules)
      await deleteBusinessInHook(deleteDialog.business.id)

      // Close dialog
      setDeleteDialog({
        isOpen: false,
        business: null,
        isLoading: false,
      })
    } catch (err) {
      setDeleteDialog((prev) => ({ ...prev, isLoading: false }))
    }
  }

  const handleDeleteCancel = () => {
    if (!deleteDialog.isLoading) {
      setDeleteDialog({
        isOpen: false,
        business: null,
        isLoading: false,
      })
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-screen flex-col bg-background">
        <Header />
        <div className="flex flex-1 items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-border border-t-primary" />
            <div className="text-muted-foreground">Loading businesses...</div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="relative flex h-screen flex-col bg-background">
      <Header />
      <div className="relative z-10 flex flex-1 overflow-y-auto">
        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 py-8 lg:py-12">
          {/* Page Header */}
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="font-heading text-3xl font-bold text-gradient-brand">
                My Businesses
              </h1>
              <p className="mt-2 text-muted-foreground">
                Manage your businesses and complete the wizard to get started
              </p>
            </div>
            <button
              onClick={handleCreateBusiness}
              className="group relative overflow-hidden rounded-full border-2 border-primary bg-gradient-brand px-6 py-3 font-medium text-primary-foreground shadow-glow transition-all duration-200 hover:scale-105 hover:shadow-glow-lg"
            >
              <span className="relative z-10 flex items-center gap-2">
                <svg
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                New Business
              </span>
            </button>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 animate-slide-in rounded-xl border-2 border-destructive bg-destructive/10 px-4 py-3 backdrop-blur-sm">
              <div className="flex items-center gap-2 text-sm text-destructive">
                <svg
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span>{error}</span>
              </div>
            </div>
          )}

          {/* Breadcrumb */}
          <div className="mb-6 flex items-center gap-2 text-sm text-muted-foreground">
            <span className="font-medium text-foreground">Businesses</span>
          </div>

          {/* Stats */}
          {businesses.length > 0 && (
            <div className="mb-6 flex flex-wrap items-center gap-4">
              <div className="rounded-xl border border-border bg-card/50 px-4 py-2 backdrop-blur-sm">
                <div className="text-xs text-muted-foreground">Total Businesses</div>
                <div className="text-lg font-semibold text-foreground">{businesses.length}</div>
              </div>
              <div className="rounded-xl border border-border bg-card/50 px-4 py-2 backdrop-blur-sm">
                <div className="text-xs text-muted-foreground">Wizard Completed</div>
                <div className="text-lg font-semibold text-foreground">
                  {businesses.filter((b) => b.wizardCompleted).length}
                </div>
              </div>
            </div>
          )}

          {/* Businesses List */}
          {businesses.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border bg-gradient-brand-subtle p-12 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-brand shadow-glow text-3xl">
                🏢
              </div>
              <h3 className="mb-2 font-heading text-xl font-semibold text-foreground">
                No businesses yet
              </h3>
              <p className="mb-6 text-muted-foreground">
                Create your first business to get started
              </p>
              <button
                onClick={handleCreateBusiness}
                className="group relative overflow-hidden rounded-full border-2 border-primary bg-gradient-brand px-6 py-3 font-medium text-primary-foreground shadow-glow transition-all duration-200 hover:scale-105 hover:shadow-glow-lg"
              >
                <span className="relative z-10 flex items-center gap-2">
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 4v16m8-8H4"
                    />
                  </svg>
                  Create Business
                </span>
              </button>
            </div>
          ) : (
            <BusinessList
              businesses={businesses}
              onEdit={handleEditBusiness}
              onDelete={handleDeleteClick}
            />
          )}

        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmDialog
        isOpen={deleteDialog.isOpen}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        title="Delete Business"
        message={
          deleteDialog.business
            ? `Are you sure you want to delete "${deleteDialog.business.name}"? This will also delete all associated modules. This action cannot be undone.`
            : ''
        }
        isLoading={deleteDialog.isLoading}
        confirmLabel="Delete Business"
        cancelLabel="Cancel"
      />

      {/* Business Form Dialog */}
      <BusinessForm
        isOpen={businessForm.isOpen}
        onClose={handleCloseBusinessForm}
        onSave={handleSaveBusiness}
        initialName={businessForm.business?.name || ''}
        initialDescription={businessForm.business?.description || null}
        isLoading={businessForm.isLoading}
        title={businessForm.business ? 'Edit Business' : 'Create Business'}
      />
    </div>
  )
}

