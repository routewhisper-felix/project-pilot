# Next.js 16 Chatbot

A simple chatbot interface built with Next.js 16, React 19.2, Vercel AI SDK, Tailwind CSS, and Headless UI.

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

Create a `.env.local` file in the root directory:

```bash
cp .env.example .env.local
```

Then edit `.env.local` and add your OpenAI API key:

```
OPENAI_API_KEY=your_openai_api_key_here
```

### 3. Run the Development Server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to see the chatbot.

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
│   │   └── chat/
│   │       └── route.ts      # Chat API endpoint
│   ├── chat/
│   │   └── page.tsx          # Chat page
│   ├── globals.css           # Global styles
│   ├── layout.tsx            # Root layout
│   └── page.tsx              # Home page (redirects to /chat)
├── components/
│   ├── ChatInput.tsx         # Chat input component
│   ├── ChatMessage.tsx       # Message display component
│   └── Header.tsx            # Header component
├── lib/
│   └── utils.ts              # Utility functions
└── package.json
```

## Features

- **Streaming Responses**: Real-time streaming of AI responses using Vercel AI SDK
- **Modern UI**: Clean, responsive interface built with Tailwind CSS
- **Accessible**: Components built with Headless UI for keyboard navigation and screen readers
- **Type-Safe**: Full TypeScript coverage with strict mode
- **Performance**: Built with Next.js 16 and Turbopack for fast builds and hot reloading

## Tech Stack

- **Next.js 16**: React framework with App Router
- **React 19.2**: Latest React with automatic memoization
- **TypeScript 5.1+**: Type safety and modern JavaScript features
- **Vercel AI SDK**: AI integration and streaming
- **OpenAI**: GPT-3.5-turbo model
- **Tailwind CSS**: Utility-first CSS framework
- **Headless UI**: Accessible UI components
- **pnpm**: Fast, disk space efficient package manager

## Usage

1. Start the development server with `pnpm dev`
2. Navigate to the chat page (automatically redirected from home)
3. Type a message and press Enter or click Send
4. The AI will respond with streaming text

## Notes

- Chat history is stored in memory and will be lost on page refresh
- Make sure to keep your OpenAI API key secure and never commit it to version control
- The app uses GPT-3.5-turbo by default. You can change the model in `app/api/chat/route.ts`

## License

MIT
