/**
 * HTML template for PDF export
 * 
 * Provides the HTML structure and styles for converting markdown to PDF.
 */

/**
 * Generate full HTML document from markdown HTML content
 * 
 * @param htmlContent - The HTML content generated from markdown
 * @returns Complete HTML document string
 */
export function generateHtmlDocument(htmlContent: string): string {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    * {
      box-sizing: border-box;
    }
    
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.7;
      color: #1f2937;
      max-width: 800px;
      margin: 0 auto;
      padding: 40px 30px;
      background: #ffffff;
    }
    
    /* Document Title */
    h1:first-of-type {
      font-size: 32px;
      font-weight: 800;
      margin-top: 0;
      margin-bottom: 10px;
      color: #111827;
      border-bottom: 4px solid #4f46e5;
      padding-bottom: 15px;
      page-break-after: avoid;
    }
    
    /* Main Section Headers */
    h1 {
      font-size: 28px;
      font-weight: 700;
      margin-top: 40px;
      margin-bottom: 20px;
      color: #111827;
      border-bottom: 3px solid #4f46e5;
      padding-bottom: 12px;
      page-break-after: avoid;
      page-break-inside: avoid;
    }
    
    /* Subsection Headers */
    h2 {
      font-size: 22px;
      font-weight: 600;
      margin-top: 30px;
      margin-bottom: 15px;
      color: #1f2937;
      border-bottom: 2px solid #e5e7eb;
      padding-bottom: 10px;
      page-break-after: avoid;
    }
    
    /* Sub-subsection Headers */
    h3 {
      font-size: 18px;
      font-weight: 600;
      margin-top: 24px;
      margin-bottom: 12px;
      color: #374151;
      page-break-after: avoid;
    }
    
    h4 {
      font-size: 16px;
      font-weight: 600;
      margin-top: 20px;
      margin-bottom: 10px;
      color: #4b5563;
    }
    
    /* Paragraphs */
    p {
      margin-bottom: 16px;
      text-align: left;
      line-height: 1.8;
    }
    
    /* Strong emphasis */
    strong {
      font-weight: 600;
      color: #111827;
    }
    
    /* Lists - Enhanced formatting */
    ul, ol {
      margin: 20px 0;
      padding-left: 30px;
      line-height: 1.8;
    }
    
    ul {
      list-style-type: disc;
    }
    
    ol {
      list-style-type: decimal;
    }
    
    li {
      margin-bottom: 12px;
      padding-left: 8px;
    }
    
    /* Nested lists */
    ul ul, ol ol, ul ol, ol ul {
      margin-top: 8px;
      margin-bottom: 8px;
      padding-left: 25px;
    }
    
    ul ul {
      list-style-type: circle;
    }
    
    ul ul ul {
      list-style-type: square;
    }
    
    /* Tables - Professional styling */
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 24px 0;
      page-break-inside: avoid;
      font-size: 14px;
    }
    
    th {
      background-color: #4f46e5;
      color: #ffffff;
      font-weight: 600;
      padding: 12px 15px;
      text-align: left;
      border: 1px solid #4338ca;
    }
    
    td {
      border: 1px solid #e5e7eb;
      padding: 12px 15px;
      text-align: left;
      background-color: #ffffff;
    }
    
    tr:nth-child(even) td {
      background-color: #f9fafb;
    }
    
    tr:hover td {
      background-color: #f3f4f6;
    }
    
    /* Code blocks */
    code {
      background-color: #f3f4f6;
      padding: 3px 8px;
      border-radius: 4px;
      font-family: 'Monaco', 'Menlo', 'Courier New', monospace;
      font-size: 0.9em;
      color: #dc2626;
      border: 1px solid #e5e7eb;
    }
    
    pre {
      background-color: #1f2937;
      color: #f9fafb;
      padding: 16px;
      border-radius: 6px;
      overflow-x: auto;
      margin: 20px 0;
      page-break-inside: avoid;
    }
    
    pre code {
      background-color: transparent;
      color: inherit;
      padding: 0;
      border: none;
    }
    
    /* Blockquotes */
    blockquote {
      border-left: 4px solid #4f46e5;
      padding: 16px 20px;
      margin: 24px 0;
      background-color: #f9fafb;
      color: #4b5563;
      font-style: italic;
      border-radius: 0 6px 6px 0;
    }
    
    blockquote p {
      margin-bottom: 0;
    }
    
    /* Horizontal rules */
    hr {
      border: none;
      border-top: 2px solid #e5e7eb;
      margin: 32px 0;
    }
    
    /* Links */
    a {
      color: #4f46e5;
      text-decoration: none;
    }
    
    a:hover {
      text-decoration: underline;
    }
    
    /* Page breaks */
    .page-break {
      page-break-before: always;
    }
    
    /* Section spacing */
    section {
      margin-bottom: 32px;
    }
    
    /* Metadata section styling */
    .metadata {
      background-color: #f9fafb;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 30px;
      border: 1px solid #e5e7eb;
    }
    
    .metadata p {
      margin-bottom: 8px;
    }
    
    .metadata strong {
      display: inline-block;
      min-width: 150px;
      color: #374151;
    }
    
    /* Print optimizations */
    @media print {
      body {
        padding: 20px;
      }
      
      h1, h2, h3 {
        page-break-after: avoid;
      }
      
      table {
        page-break-inside: avoid;
      }
    }
  </style>
</head>
<body>
  ${htmlContent}
</body>
</html>`
}

