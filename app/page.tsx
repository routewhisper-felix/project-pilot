import Link from "next/link";
import { 
  BoltIcon, 
  SparklesIcon, 
  CpuChipIcon,
  ChatBubbleBottomCenterTextIcon,
  DocumentTextIcon 
} from '@heroicons/react/24/outline';

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 bg-gradient-to-b from-white to-gray-50 dark:from-gray-950 dark:to-gray-900">
      <main className="max-w-4xl w-full space-y-8">
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 mb-4">
            <SparklesIcon className="w-12 h-12 text-white" />
          </div>
          <h1 className="text-6xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            ProjectPilot
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-400">
            Your AI-powered project companion
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
          <div className="group p-6 rounded-2xl border border-gray-200 dark:border-gray-800 hover:border-blue-500 dark:hover:border-blue-500 hover:shadow-lg transition-all bg-white dark:bg-gray-950">
            <BoltIcon className="w-8 h-8 text-blue-600 mb-3 group-hover:scale-110 transition-transform" />
            <h2 className="text-2xl font-semibold mb-2">Fast</h2>
            <p className="text-gray-600 dark:text-gray-400">
              Built with Next.js 15 for optimal performance
            </p>
          </div>

          <div className="group p-6 rounded-2xl border border-gray-200 dark:border-gray-800 hover:border-purple-500 dark:hover:border-purple-500 hover:shadow-lg transition-all bg-white dark:bg-gray-950">
            <SparklesIcon className="w-8 h-8 text-purple-600 mb-3 group-hover:scale-110 transition-transform" />
            <h2 className="text-2xl font-semibold mb-2">Modern</h2>
            <p className="text-gray-600 dark:text-gray-400">
              Styled with Tailwind CSS for a beautiful UI
            </p>
          </div>

          <div className="group p-6 rounded-2xl border border-gray-200 dark:border-gray-800 hover:border-pink-500 dark:hover:border-pink-500 hover:shadow-lg transition-all bg-white dark:bg-gray-950">
            <CpuChipIcon className="w-8 h-8 text-pink-600 mb-3 group-hover:scale-110 transition-transform" />
            <h2 className="text-2xl font-semibold mb-2">AI-Powered</h2>
            <p className="text-gray-600 dark:text-gray-400">
              Integrated with Vercel AI SDK
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row justify-center gap-4 mt-12">
          <Link
            href="/chat"
            className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-medium hover:from-blue-700 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl text-lg"
          >
            <ChatBubbleBottomCenterTextIcon className="w-6 h-6" />
            Start Chatting
          </Link>
          <a
            href="https://sdk.vercel.ai/docs"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-8 py-4 border-2 border-gray-300 dark:border-gray-700 rounded-xl font-medium hover:border-gray-400 dark:hover:border-gray-600 hover:shadow-md transition-all text-lg bg-white dark:bg-gray-950"
          >
            <DocumentTextIcon className="w-6 h-6" />
            View Docs
          </a>
        </div>
      </main>

      <footer className="mt-16 text-center text-sm text-gray-500">
        <p>Built with Next.js, Tailwind CSS, and Vercel AI SDK</p>
      </footer>
    </div>
  );
}
