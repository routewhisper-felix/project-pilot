/**
 * Markdown rendering utilities
 * 
 * Provides shared functions for configuring and rendering markdown content
 * in module components.
 */

import { marked } from 'marked'

/**
 * Configure marked options for consistent markdown rendering
 * 
 * Sets up marked with GitHub Flavored Markdown support and appropriate options
 * for rendering module content.
 */
export function configureMarked(): void {
  marked.setOptions({
    gfm: true, // GitHub Flavored Markdown
    breaks: true, // Convert line breaks to <br>
    headerIds: false, // Don't generate header IDs
    pedantic: false, // Don't be pedantic about markdown syntax
  })
}

/**
 * Render markdown content to HTML
 * 
 * Converts markdown string to HTML using configured marked options.
 * Handles errors gracefully by returning empty string.
 * 
 * @param markdown - The markdown content to render
 * @returns HTML string, or empty string if rendering fails
 */
export function renderMarkdown(markdown: string): string {
  if (!markdown || typeof markdown !== 'string') {
    return ''
  }

  try {
    // Ensure marked is configured
    configureMarked()
    const html = marked.parse(markdown) as string
    return html
  } catch (error) {
    console.error('Error parsing markdown:', error)
    return ''
  }
}

