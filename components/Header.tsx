'use client';

import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import { 
  ArrowPathIcon, 
  EllipsisVerticalIcon,
  TrashIcon,
  DocumentDuplicateIcon,
  ShareIcon 
} from '@heroicons/react/24/outline';

export default function Header() {
  return (
    <header className="border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 sticky top-0 z-10">
      <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center">
            <span className="text-white text-sm font-bold">PP</span>
          </div>
          <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
            ProjectPilot AI
          </h1>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors"
          >
            <ArrowPathIcon className="w-4 h-4" />
            New Chat
          </button>
          
          <Menu as="div" className="relative">
            <MenuButton className="inline-flex items-center justify-center p-2 rounded-lg border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors">
              <EllipsisVerticalIcon className="w-5 h-5" />
            </MenuButton>
            
            <MenuItems
              anchor="bottom end"
              className="mt-2 w-56 origin-top-right rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none divide-y divide-gray-100 dark:divide-gray-800"
            >
              <div className="p-1">
                <MenuItem>
                  {({ focus }) => (
                    <button
                      className={`${
                        focus ? 'bg-gray-100 dark:bg-gray-900' : ''
                      } group flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm`}
                    >
                      <DocumentDuplicateIcon className="w-4 h-4" />
                      Duplicate Chat
                    </button>
                  )}
                </MenuItem>
                <MenuItem>
                  {({ focus }) => (
                    <button
                      className={`${
                        focus ? 'bg-gray-100 dark:bg-gray-900' : ''
                      } group flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm`}
                    >
                      <ShareIcon className="w-4 h-4" />
                      Share Chat
                    </button>
                  )}
                </MenuItem>
              </div>
              <div className="p-1">
                <MenuItem>
                  {({ focus }) => (
                    <button
                      className={`${
                        focus ? 'bg-red-50 dark:bg-red-950/20 text-red-600' : ''
                      } group flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-red-600`}
                    >
                      <TrashIcon className="w-4 h-4" />
                      Delete Chat
                    </button>
                  )}
                </MenuItem>
              </div>
            </MenuItems>
          </Menu>
        </div>
      </div>
    </header>
  );
}

