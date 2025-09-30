# ProjectPilot

A modern AI chat application built with Next.js, TypeScript, Tailwind CSS, and Vercel AI SDK. Features a ChatGPT-style interface with streaming responses, built following best practices with Tailwind UI patterns, Headless UI components, and HeroIcons.

## Features

- **AI Chat Interface** - ChatGPT-style conversational UI
- **Real-time Streaming** - Responses stream in real-time using Vercel AI SDK
- **Markdown Support** - Full markdown rendering with syntax highlighting
- **Dark Mode** - Automatic dark mode support
- **Modern UI** - Beautiful, responsive interface built with Tailwind CSS and Tailwind UI patterns
- **HeroIcons** - Consistent iconography throughout the app
- **Headless UI** - Accessible interactive components (menus, dialogs, etc.)
- **Type Safe** - Full TypeScript support

## Tech Stack

### Core Framework
- **Next.js 15** - React framework with App Router
- **React 19** - Latest React with Server Components
- **TypeScript** - Type-safe JavaScript

### AI Integration
- **Vercel AI SDK** - AI SDK for streaming chat responses
- **OpenAI GPT-4** - Large language model

### UI & Styling
- **Tailwind CSS 4** - Utility-first CSS framework
- **Headless UI** - Unstyled, accessible UI components
- **HeroIcons** - Beautiful hand-crafted SVG icons
- **React Markdown** - Markdown rendering
- **Syntax Highlighter** - Code syntax highlighting

## Getting Started

### Prerequisites

- Node.js 18+ installed
- An OpenAI API key (get one at https://platform.openai.com/api-keys)

### Installation

1. Install dependencies:

```bash
npm install
```

2. Create a `.env.local` file in the root directory:

```bash
OPENAI_API_KEY=your_openai_api_key_here
```

3. Run the development server:

```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) to see the landing page, then click "Start Chatting" to access the AI chat interface.

## Project Structure

```
ProjectPilot/
├── app/
│   ├── api/
│   │   └── chat/
│   │       └── route.ts       # AI chat API endpoint (Vercel AI SDK)
│   ├── chat/
│   │   └── page.tsx           # Chat interface page
│   ├── layout.tsx             # Root layout
│   ├── page.tsx               # Landing page
│   └── globals.css            # Global styles with Tailwind
├── components/
│   ├── Header.tsx             # Header with Headless UI menu
│   ├── ChatMessage.tsx        # Individual message component
│   └── ChatInput.tsx          # Chat input with HeroIcons
├── public/                    # Static assets
├── next.config.ts             # Next.js configuration
├── tailwind.config.ts         # Tailwind configuration
├── tsconfig.json              # TypeScript configuration
└── package.json               # Dependencies
```

## Key Components

### Header Component
- Uses Headless UI Menu component for dropdown actions
- Includes options for duplicating, sharing, and deleting chats
- Built with Tailwind UI patterns

### Chat Message
- Renders user and AI messages with distinct styling
- Uses HeroIcons for avatars (UserCircle for user, Sparkles for AI)
- Full markdown support with syntax-highlighted code blocks

### Chat Input
- Auto-resizing textarea
- HeroIcons for send (PaperAirplane) and stop (Stop) buttons
- Keyboard shortcuts (Enter to send, Shift+Enter for new line)

### Landing Page
- Modern gradient design
- Feature cards with hover effects
- HeroIcons throughout (Bolt, Sparkles, CpuChip, etc.)

## Available Scripts

- `npm run dev` - Start the development server
- `npm run build` - Build the application for production
- `npm run start` - Start the production server
- `npm run lint` - Run ESLint to check code quality

## Environment Variables

Create a `.env.local` file with the following variables:

```bash
# Required
OPENAI_API_KEY=your_openai_api_key_here
```

## Design Philosophy

This project follows these principles:

1. **Vercel-First** - Uses Vercel AI SDK and is optimized for Vercel deployment
2. **Tailwind Everything** - All styling done with Tailwind CSS using Tailwind UI patterns
3. **Headless UI** - Interactive components built with Headless UI for accessibility
4. **HeroIcons Only** - Consistent iconography using HeroIcons throughout

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new).

1. Push your code to a Git repository (GitHub, GitLab, or Bitbucket)
2. Import the repository into Vercel
3. Add your `OPENAI_API_KEY` environment variable in the Vercel dashboard
4. Deploy!

The platform will automatically detect Next.js and configure the build settings.

Alternatively, deploy using the Vercel CLI:

```bash
npm install -g vercel
vercel
```

**Important**: Don't forget to add your environment variables in the Vercel dashboard under Settings → Environment Variables.

## Features Explained

### Chat Interface

The chat interface (`/chat`) provides:
- Real-time streaming responses from GPT-4
- Message history
- Code syntax highlighting
- Markdown rendering
- Responsive design
- Loading states and animations
- Accessible menu with chat actions

### API Route

The `/api/chat` endpoint uses Vercel AI SDK's `streamText` function to:
- Accept chat messages
- Stream responses from OpenAI
- Handle errors gracefully
- Support up to 30-second response times

### Suggested Prompts

Empty state includes interactive suggested prompts with icons:
- LightBulb - Explanations
- CodeBracket - Code generation
- Beaker - Best practices
- BugAnt - Debugging help

## Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [Vercel AI SDK Documentation](https://sdk.vercel.ai/docs)
- [OpenAI API Documentation](https://platform.openai.com/docs)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [Tailwind UI](https://tailwindui.com)
- [Headless UI Documentation](https://headlessui.com)
- [HeroIcons](https://heroicons.com)
- [TypeScript Documentation](https://www.typescriptlang.org/docs)

## License

MIT
