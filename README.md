# ProjectPilot

A business information wizard and management platform built with Next.js 16, React 19.2, Vercel AI SDK, Tailwind CSS, and TypeScript.

## Overview

ProjectPilot is a comprehensive business management platform that helps users collect and organize business information through an intuitive wizard interface. The application uses AI-powered suggestions and text improvement tools to help users fill out their business information efficiently.

## Architecture

The application follows a clean, modular architecture:

- **User → Business → Modules**: Direct relationship without intermediate layers
- **Storage Abstraction**: Dual-mode storage supporting both localStorage and database (Prisma)
- **Error Handling**: Comprehensive error infrastructure with structured logging
- **Type Safety**: Full TypeScript coverage with type guards and validation

## Features

- **Step-by-Step Wizard**: Collects business information through 5 sequential steps
- **AI-Powered Suggestions**: Contextual preset suggestions for each field
- **Text Improvement**: AI-powered text rewriting and improvement tool
- **LocalStorage Persistence**: Automatically saves progress in clean JSON format
- **Validation**: Real-time validation with helpful error messages
- **Progress Tracking**: Visual progress indicator showing completion status
- **Responsive Design**: Mobile-friendly interface built with Tailwind CSS

## Prerequisites

- **Node.js**: Version 20.9.0 or higher (LTS recommended)
- **pnpm**: Version 9.0.0 or higher
- **OpenAI API Key**: Get your API key from [OpenAI](https://platform.openai.com/api-keys)

## Getting Started

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Set Up Environment Variables

Create a `.env.local` file in the root directory (see `.env.example` for reference):

```bash
# Required
OPENAI_API_KEY=your_openai_api_key_here

# Optional - Database Configuration
DATABASE_URL=postgresql://user:password@localhost:5432/projectpilot

# Optional - Storage Configuration
STORAGE_MODE=localStorage
STORAGE_SYNC_ON_WRITE=false
STORAGE_SYNC_ON_READ=false
```

### 3. Run the Development Server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. You'll be redirected to the wizard page.

### 4. Build for Production

```bash
pnpm build
pnpm start
```

## Project Structure

```
.
├── app/
│   ├── api/
│   │   └── wizard/
│   │       ├── suggestions/
│   │       │   └── route.ts      # AI-powered preset suggestions
│   │       ├── improve/
│   │       │   └── route.ts      # Text improvement endpoint
│   │       └── complete/
│   │           └── route.ts      # Wizard completion endpoint
│   ├── businesses/
│   │   ├── [businessId]/
│   │   ├── error.tsx              # Error boundary
│   │   ├── loading.tsx            # Loading state
│   │   └── page.tsx               # Businesses listing page
│   ├── wizard/
│   │   ├── error.tsx               # Error boundary
│   │   ├── loading.tsx             # Loading state
│   │   └── page.tsx                # Wizard page
│   ├── error.tsx                   # Root error boundary
│   ├── globals.css                 # Global styles
│   ├── layout.tsx                  # Root layout
│   └── page.tsx                    # Home page
├── components/
│   ├── BusinessForm.tsx            # Business form component
│   ├── DeleteConfirmDialog.tsx    # Delete confirmation dialog
│   ├── Header.tsx                  # Header component
│   ├── PresetSuggestions.tsx       # Preset suggestions component
│   ├── TextImprovementTool.tsx    # Text improvement tool
│   ├── ThemeProvider.tsx            # Theme provider
│   ├── ThemeToggle.tsx              # Theme toggle
│   ├── WizardInput.tsx             # Wizard input component
│   ├── WizardProgress.tsx          # Progress indicator
│   └── WizardStep.tsx              # Wizard step component
├── lib/
│   ├── constants/                 # App-wide constants
│   │   ├── index.ts
│   │   ├── storage.ts
│   │   └── wizard.ts
│   ├── errors/                     # Error handling infrastructure
│   │   ├── index.ts                # Error classes
│   │   ├── logger.ts               # Structured logger
│   │   └── types.ts                # Error types
│   ├── hooks/                      # Custom React hooks
│   │   ├── use-storage.ts         # Storage service hook
│   │   └── use-wizard.ts          # Wizard state hook
│   ├── modules/                    # Module system
│   │   ├── registry.ts
│   │   └── types.ts
│   ├── storage/                    # Storage abstraction layer
│   │   ├── adapters/
│   │   │   ├── localstorage.adapter.ts
│   │   │   └── prisma.adapter.ts
│   │   ├── utils/
│   │   │   ├── migration-helpers.ts
│   │   │   └── migration.ts
│   │   ├── storage.config.ts
│   │   ├── storage.factory.ts
│   │   ├── storage.interface.ts
│   │   ├── storage.service.ts
│   │   └── types.ts
│   ├── types/                      # Shared TypeScript types
│   │   ├── api.ts                  # API types
│   │   └── common.ts               # Common utility types
│   ├── utils/                      # General utilities
│   │   ├── api-response.ts        # API response helpers
│   │   └── type-guards.ts         # Type guard utilities
│   ├── wizard/                     # Wizard functionality
│   │   ├── state.ts                # State management
│   │   ├── templates.ts            # Field templates
│   │   ├── types.ts                # Type definitions
│   │   └── validation.ts           # Validation utilities
│   └── theme.ts                    # Theme configuration
├── prisma/
│   └── schema.prisma               # Prisma schema
└── package.json
```

## Wizard Fields

The wizard collects the following business information:

1. **Business or Offering Name**: The unique identifier for the business
2. **Target Market**: Who the offering is aimed at
3. **Core Customer Need or Desire**: The specific problem the offering solves
4. **Value Proposition**: The promise of value and how the offering is distinct
5. **Short-Term Business Goals**: The articulated objectives for the business

## Data Storage

The application supports dual-mode storage:

- **localStorage**: Default mode for client-side persistence
- **Database**: Prisma-based storage for production
- **Dual Mode**: Synchronize between both backends

Wizard data is stored directly on the `Business` model:

```typescript
interface Business {
  id: string
  userId: string
  name: string
  description: string | null
  wizardData: Partial<MustFields> | MustFields | null
  wizardCompleted: boolean
  wizardCompletedAt: Date | null
  createdAt: Date
  updatedAt: Date
}
```

## Tech Stack

- **Next.js 16**: React framework with App Router
- **React 19.2**: Latest React with automatic memoization
- **TypeScript 5.1+**: Type safety and modern JavaScript features
- **Vercel AI SDK**: AI integration and streaming
- **OpenAI**: GPT-4o-mini model for suggestions and text improvement
- **Tailwind CSS**: Utility-first CSS framework
- **pnpm**: Fast, disk space efficient package manager

## Usage

1. Start the development server with `pnpm dev`
2. Navigate to the wizard page (automatically redirected from home)
3. Fill out each step of the wizard
4. Use AI-powered suggestions or the text improvement tool to enhance your input
5. Complete the wizard to save your business information

## API Endpoints

### POST /api/wizard/suggestions

Generate AI-powered preset suggestions for a wizard field.

**Request:**
```json
{
  "field": "businessOrOfferingName",
  "context": {
    "targetMarket": "Young professionals"
  }
}
```

**Response:**
```json
{
  "suggestions": [
    "A fitness app for beginners",
    "A meal planning service",
    "An AI-powered writing assistant"
  ]
}
```

### POST /api/wizard/improve

Improve user input text using AI.

**Request:**
```json
{
  "text": "A fitness app",
  "field": "businessOrOfferingName",
  "context": {
    "targetMarket": "Young professionals"
  }
}
```

**Response:**
```json
{
  "improvedText": "A comprehensive fitness app for young professionals",
  "originalText": "A fitness app"
}
```

### POST /api/wizard/complete

Submit completed wizard data.

**Request:**
```json
{
  "data": {
    "businessOrOfferingName": "...",
    "targetMarket": "...",
    "coreCustomerNeedOrDesire": "...",
    "valueProposition": "...",
    "shortTermBusinessGoals": "..."
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "Wizard data submitted successfully",
  "data": { ... }
}
```

## Key Features

### Error Handling
- Comprehensive error infrastructure with structured logging
- Error boundaries at route and component levels
- Graceful error recovery and user-friendly error messages

### Type Safety
- Full TypeScript coverage with strict mode
- Type guards for runtime validation
- Comprehensive JSDoc documentation

### Storage Architecture
- Dual-mode storage abstraction
- Seamless switching between localStorage and database
- Automatic fallback and error recovery

### Code Quality
- Consistent code style and organization
- Standardized import ordering
- Comprehensive validation and type guards

## Development Guidelines

### Import Organization
1. External dependencies (React, Next.js, etc.)
2. Internal imports (components, lib, etc.)
3. Types
4. Relative imports

### Error Handling
- Use structured logger instead of console statements
- Throw appropriate error types (StorageError, ValidationError, etc.)
- Provide context in error messages

### Type Safety
- Avoid `any` types
- Use type guards for runtime validation
- Leverage TypeScript's type inference where appropriate

## Notes

- Wizard progress is automatically saved to the selected storage backend
- Data persists across page refreshes
- Make sure to keep your OpenAI API key secure and never commit it to version control
- The app uses GPT-4o-mini for cost-effective AI operations
- Error boundaries provide graceful error handling at route and component levels

## License

MIT
