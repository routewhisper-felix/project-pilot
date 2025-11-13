/**
 * PDF generation for business summary export
 * 
 * Converts markdown to PDF using pdfmake for proper formatting.
 */

import { marked } from 'marked'
import type { TDocumentDefinitions } from 'pdfmake/interfaces'

// Import pdfmake and fonts
let pdfMake: any = null

let pdfFonts: any = null

async function initializePdfMake() {
  if (!pdfMake || !pdfFonts) {
    // Dynamic import to avoid SSR issues
    const pdfMakeModule = await import('pdfmake/build/pdfmake')
    const pdfFontsModule = await import('pdfmake/build/vfs_fonts')
    
    pdfMake = pdfMakeModule.default
    pdfFonts = pdfFontsModule.default || pdfFontsModule
    
    // Set virtual file system for fonts
    // The pdfFonts object IS the VFS - it contains font files as keys
    // Check if pdfFonts has font files directly (not nested in vfs)
    let vfs: any = null
    
    if (pdfFonts) {
      // Check if it's already a VFS (has font file keys like 'Roboto-Regular.ttf')
      const hasFontFiles = Object.keys(pdfFonts).some((key) => key.endsWith('.ttf'))
      
      if (hasFontFiles) {
        // pdfFonts IS the VFS
        vfs = pdfFonts
      } else {
        // Try nested structures
        vfs = (pdfFonts as any).pdfMake?.vfs || (pdfFonts as any).vfs
      }
    }
    
    // Try accessing from module directly if still not found
    if (!vfs) {
      const moduleExports = pdfFontsModule as any
      const moduleHasFontFiles = Object.keys(moduleExports).some((key) => key.endsWith('.ttf'))
      
      if (moduleHasFontFiles) {
        // Module exports are the VFS
        vfs = moduleExports
      } else {
        vfs = moduleExports.pdfMake?.vfs || moduleExports.vfs || moduleExports.default?.pdfMake?.vfs || moduleExports.default?.vfs
      }
    }
    
    if (vfs) {
      pdfMake.vfs = vfs
      // Debug: log available font files
      const fontFiles = Object.keys(vfs).filter((key) => key.toLowerCase().includes('roboto') || key.toLowerCase().endsWith('.ttf'))
      if (fontFiles.length > 0) {
        console.log(`Loaded ${fontFiles.length} font files in VFS:`, fontFiles)
        // Verify the exact keys match what we'll use
        const requiredFonts = ['Roboto-Regular.ttf', 'Roboto-Medium.ttf', 'Roboto-Italic.ttf', 'Roboto-MediumItalic.ttf']
        const missingFonts = requiredFonts.filter(font => !fontFiles.includes(font))
        if (missingFonts.length > 0) {
          console.warn('Missing required fonts:', missingFonts)
          console.log('Available font keys:', fontFiles)
        }
      } else {
        console.warn('VFS loaded but no Roboto fonts found. Available keys:', Object.keys(vfs).slice(0, 20))
      }
    } else {
      console.error('Failed to load VFS. pdfFonts structure:', {
        hasDefault: !!pdfFonts,
        pdfFontsKeys: pdfFonts ? Object.keys(pdfFonts) : [],
        moduleKeys: Object.keys(pdfFontsModule),
      })
    }
  }
  return { pdfMake, pdfFonts }
}

/**
 * PDF document styles
 */
const pdfStyles = {
  title: {
    fontSize: 32,
    bold: true,
    color: '#111827',
    marginBottom: 10,
  },
  h1: {
    fontSize: 28,
    bold: true,
    color: '#111827',
    marginTop: 24,
    marginBottom: 12,
  },
  h2: {
    fontSize: 22,
    bold: true,
    color: '#1f2937',
    marginTop: 20,
    marginBottom: 10,
  },
  h3: {
    fontSize: 18,
    bold: true,
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  h4: {
    fontSize: 16,
    bold: true,
    color: '#4b5563',
    marginTop: 12,
    marginBottom: 6,
  },
  paragraph: {
    fontSize: 12,
    color: '#1f2937',
    lineHeight: 1.6,
    marginBottom: 8,
  },
  listItem: {
    fontSize: 12,
    color: '#1f2937',
    lineHeight: 1.6,
    marginBottom: 4,
  },
  bold: {
    bold: true,
    color: '#111827',
  },
  italic: {
    italics: true,
  },
  metadata: {
    fontSize: 11,
    color: '#4b5563',
    marginBottom: 4,
  },
  code: {
    fontSize: 11,
    color: '#dc2626',
    background: '#f3f4f6',
    marginBottom: 8,
  },
}

/**
 * Parse markdown and convert to pdfmake document structure
 */
function markdownToPdfMake(markdown: string): TDocumentDefinitions['content'] {
  const content: TDocumentDefinitions['content'] = []
  
  // Decode HTML entities (e.g., &amp; -> &)
  // Use a simple approach: create a temporary DOM element to decode
  const decodeHtmlEntities = (text: string): string => {
    const textarea = { innerHTML: text } as any
    // Use a simple regex-based approach for common entities
    return text
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, ' ')
  }
  
  // Decode HTML entities in markdown before parsing
  markdown = decodeHtmlEntities(markdown)
  
  // Configure marked to parse markdown
  marked.setOptions({
    gfm: true,
    breaks: true, // Convert line breaks to <br>
    headerIds: false,
    // Enable HTML parsing for underline support
    pedantic: false,
    sanitize: false,
  })

  // Parse markdown into tokens
  const tokens = marked.lexer(markdown)
  
  // Debug: log token types for first few tokens
  if (tokens.length > 0) {
    console.log('Parsed markdown tokens:', tokens.slice(0, 5).map(t => ({ type: t.type, text: 'text' in t ? (t as any).text?.substring(0, 50) : 'N/A' })))
  } else {
    console.warn('No tokens parsed from markdown. Markdown length:', markdown.length)
    console.warn('Markdown sample:', markdown.substring(0, 200))
    // Fallback: treat entire markdown as paragraph
    return [{ text: markdown, style: 'paragraph' }]
  }
  
  let i = 0
  while (i < tokens.length) {
    const token = tokens[i]
    
    switch (token.type) {
      case 'heading': {
        const headingToken = token as marked.Tokens.Heading
        const level = headingToken.depth
        
        // Parse heading text with inline formatting
        let headingText: TDocumentDefinitions['content']
        if (headingToken.tokens && headingToken.tokens.length > 0) {
          headingText = parseInlineTokens(headingToken.tokens)
        } else {
          headingText = parseInlineText(headingToken.text)
        }
        
        // Determine style based on level
        let style: string
        if (level === 1) {
          style = 'title'
        } else if (level === 2) {
          style = 'h2'
        } else if (level === 3) {
          style = 'h3'
        } else {
          style = 'h4'
        }
        
        // Ensure heading text is in correct format for pdfmake
        // If it's an array, wrap it properly; if it's a string, use directly
        const headingContent: any = {
          text: headingText,
          style: style,
        }
        content.push(headingContent)
        content.push({ text: '', marginBottom: 8 })
        break
      }
      
      case 'paragraph': {
        const paragraphToken = token as marked.Tokens.Paragraph
        // Parse paragraph with inline formatting
        let paragraphContent: TDocumentDefinitions['content']
        if (paragraphToken.tokens && paragraphToken.tokens.length > 0) {
          paragraphContent = parseInlineTokens(paragraphToken.tokens)
        } else {
          paragraphContent = parseInlineText(paragraphToken.text)
        }
        
        // Only add if content is not empty
        if (paragraphContent && (typeof paragraphContent === 'string' ? paragraphContent.trim().length > 0 : true)) {
          content.push({
            text: paragraphContent,
            style: 'paragraph',
          })
        }
        break
      }
      
      case 'list': {
        const listToken = token as marked.Tokens.List
        const listItems: (string | TDocumentDefinitions['content'])[] = []
        
        // Helper function to parse nested lists
        const parseListItem = (item: marked.Tokens.ListItem): TDocumentDefinitions['content'] => {
          let itemText: TDocumentDefinitions['content']
          
          // Check if this item contains nested lists
          const nestedLists: marked.Tokens.List[] = []
          const otherTokens: marked.Tokens.Generic[] = []
          
          if (item.tokens && item.tokens.length > 0) {
            for (const token of item.tokens) {
              if (token.type === 'list') {
                nestedLists.push(token as marked.Tokens.List)
              } else {
                otherTokens.push(token)
              }
            }
            
            // Parse non-list tokens
            if (otherTokens.length > 0) {
              itemText = parseInlineTokens(otherTokens)
            } else if (item.text) {
              itemText = parseInlineText(item.text)
            } else {
              itemText = ''
            }
            
            // If there are nested lists, create a nested structure
            if (nestedLists.length > 0) {
              const nestedContent: TDocumentDefinitions['content'] = []
              
              // Add main item text
              if (itemText && (typeof itemText === 'string' ? itemText.trim().length > 0 : true)) {
                nestedContent.push(itemText)
              } else if (Array.isArray(itemText) && itemText.length > 0) {
                nestedContent.push(...(Array.isArray(itemText) ? itemText : [itemText]))
              }
              
              // Add nested lists
              for (const nestedList of nestedLists) {
                const nestedItems: (string | TDocumentDefinitions['content'])[] = []
                for (const nestedItem of nestedList.items) {
                  const nestedItemText = parseListItem(nestedItem)
                  if (nestedItemText && (typeof nestedItemText === 'string' ? nestedItemText.trim().length > 0 : true)) {
                    nestedItems.push(nestedItemText)
                  } else if (Array.isArray(nestedItemText) && nestedItemText.length > 0) {
                    nestedItems.push(nestedItemText)
                  }
                }
                
                if (nestedItems.length > 0) {
                  if (nestedList.ordered) {
                    nestedContent.push({
                      ol: nestedItems,
                      marginLeft: 20,
                      marginTop: 4,
                      marginBottom: 4,
                    })
                  } else {
                    nestedContent.push({
                      ul: nestedItems,
                      marginLeft: 20,
                      marginTop: 4,
                      marginBottom: 4,
                    })
                  }
                }
              }
              
              return nestedContent.length === 1 ? nestedContent[0] : nestedContent
            }
          } else if (item.text) {
            itemText = parseInlineText(item.text)
          } else {
            itemText = ''
          }
          
          return itemText
        }
        
        for (const item of listToken.items) {
          const itemText = parseListItem(item)
          
          // Ensure we have valid content
          if (itemText && (typeof itemText === 'string' ? itemText.trim().length > 0 : true)) {
            listItems.push(itemText)
          } else if (Array.isArray(itemText) && itemText.length > 0) {
            listItems.push(itemText)
          }
        }
        
        if (listItems.length > 0) {
          if (listToken.ordered) {
            content.push({
              ol: listItems,
              marginBottom: 12,
            })
          } else {
            content.push({
              ul: listItems,
              marginBottom: 12,
            })
          }
        }
        break
      }
      
      case 'table': {
        const tableBody: unknown[][] = []
        
        // Helper to recursively extract text from nested structures
        const extractText = (value: unknown): string => {
          if (typeof value === 'string') {
            return value
          }
          if (Array.isArray(value)) {
            return value.map(extractText).join('')
          }
          if (typeof value === 'object' && value !== null) {
            // Try to find 'text' property
            if ('text' in value) {
              return extractText((value as { text: unknown }).text)
            }
            // Try to find any string property
            const stringValue = Object.values(value).find(v => typeof v === 'string')
            if (stringValue) {
              return String(stringValue)
            }
            // Try to recursively extract from all properties
            const allTexts = Object.values(value)
              .map(extractText)
              .filter(t => t.length > 0)
            if (allTexts.length > 0) {
              return allTexts.join(' ')
            }
          }
          return String(value)
        }
        
        // Helper to convert cell content to string or properly formatted array for pdfmake
        const formatCellContent = (content: TDocumentDefinitions['content']): string | TDocumentDefinitions['content'] => {
          if (typeof content === 'string') {
            return content
          }
          if (Array.isArray(content)) {
            // Normalize array - ensure all items are either strings or proper text objects
            const normalized: Array<string | { text: string | TDocumentDefinitions['content']; [key: string]: unknown }> = []
            
            for (const item of content) {
              if (typeof item === 'string') {
                normalized.push(item)
              } else if (typeof item === 'object' && item !== null) {
                // Check if it's a styled text object with 'text' property
                if ('text' in item) {
                  const textValue = (item as { text: unknown }).text
                  // Ensure text is properly formatted
                  if (typeof textValue === 'string') {
                    normalized.push(item as { text: string; [key: string]: unknown })
                  } else if (Array.isArray(textValue)) {
                    // Recursively format nested arrays
                    const formattedText = formatCellContent(textValue)
                    normalized.push({
                      ...item,
                      text: formattedText,
                    })
                  } else {
                    // Text is an object or other type - extract text
                    const extracted = extractText(textValue)
                    normalized.push({
                      ...item,
                      text: extracted,
                    })
                  }
                } else {
                  // Object without 'text' property - extract all text content
                  const extracted = extractText(item)
                  if (extracted) {
                    normalized.push(extracted)
                  }
                }
              } else {
                // Other types - convert to string
                normalized.push(String(item))
              }
            }
            
            // If all items are strings, join them
            if (normalized.every(item => typeof item === 'string')) {
              return (normalized as string[]).join('')
            }
            
            // Return normalized array for pdfmake
            return normalized
          }
          // Handle object case - extract text if it's a text object
          if (typeof content === 'object' && content !== null) {
            if ('text' in content) {
              const textValue = (content as { text: unknown }).text
              if (typeof textValue === 'string') {
                return textValue
              }
              // Recursively format nested content
              const formattedText = formatCellContent(textValue)
              return {
                ...content,
                text: formattedText,
              }
            }
            // Object without 'text' property - extract all text content
            return extractText(content)
          }
          // Convert to string
          return String(content)
        }
        
        // Header row
        if (token.header && token.header.length > 0) {
          const headerRow = token.header.map(cell => {
            // Table cells from marked are strings, parse for inline formatting
            const cellText = typeof cell === 'string' ? cell : String(cell)
            const cellContent = parseInlineText(cellText)
            const formattedContent = formatCellContent(cellContent)
            
            // Ensure the text property is always a string or properly formatted array
            let finalText: string | Array<string | { text: string; [key: string]: unknown }>
            
            if (typeof formattedContent === 'string') {
              finalText = formattedContent
            } else if (Array.isArray(formattedContent)) {
              // Ensure all items in array are strings or proper text objects
              finalText = formattedContent.map(item => {
                if (typeof item === 'string') {
                  return item
                }
                if (typeof item === 'object' && item !== null && 'text' in item) {
                  // Ensure text property is a string
                  const textValue = (item as { text: unknown }).text
                  if (typeof textValue === 'string') {
                    return item as { text: string; [key: string]: unknown }
                  }
                  // Extract text from nested structures
                  return {
                    ...item,
                    text: extractText(textValue),
                  }
                }
                // Convert unknown objects to strings
                return extractText(item)
              })
            } else if (typeof formattedContent === 'object' && formattedContent !== null) {
              // Single object - extract text
              finalText = extractText(formattedContent)
            } else {
              finalText = String(formattedContent)
            }
            
            return {
              text: finalText,
              bold: true,
              fillColor: '#4f46e5',
              color: '#ffffff',
            }
          })
          tableBody.push(headerRow)
        }
        
        // Data rows
        for (const row of token.rows) {
          const dataRow = row.map(cell => {
            // Table cells from marked are strings, parse for inline formatting
            const cellText = typeof cell === 'string' ? cell : String(cell)
            const cellContent = parseInlineText(cellText)
            const formattedContent = formatCellContent(cellContent)
            
            // Ensure the text property is always a string or properly formatted array
            // pdfmake table cells need text to be string or array of text objects
            let finalText: string | Array<string | { text: string; [key: string]: unknown }>
            
            if (typeof formattedContent === 'string') {
              finalText = formattedContent
            } else if (Array.isArray(formattedContent)) {
              // Ensure all items in array are strings or proper text objects
              finalText = formattedContent.map(item => {
                if (typeof item === 'string') {
                  return item
                }
                if (typeof item === 'object' && item !== null && 'text' in item) {
                  // Ensure text property is a string
                  const textValue = (item as { text: unknown }).text
                  if (typeof textValue === 'string') {
                    return item as { text: string; [key: string]: unknown }
                  }
                  // Extract text from nested structures
                  return {
                    ...item,
                    text: extractText(textValue),
                  }
                }
                // Convert unknown objects to strings
                return extractText(item)
              })
            } else if (typeof formattedContent === 'object' && formattedContent !== null) {
              // Single object - extract text
              finalText = extractText(formattedContent)
            } else {
              finalText = String(formattedContent)
            }
            
            return { text: finalText }
          })
          tableBody.push(dataRow)
        }
        
        // Calculate column widths
        const colCount = token.header?.length || (token.rows[0]?.length || 1)
        const widths = token.align 
          ? token.align.map(() => 'auto')
          : Array(colCount).fill('*')
        
        content.push({
          table: {
            headerRows: token.header && token.header.length > 0 ? 1 : 0,
            widths: widths,
            body: tableBody,
          },
          marginBottom: 16,
        })
        break
      }
      
      case 'code': {
        // Code blocks - preserve formatting
        content.push({
          text: token.text,
          style: 'code',
          marginBottom: 8,
          preserveTrailingSpaces: true,
        })
        break
      }
      
      case 'blockquote': {
        const blockquoteToken = token as marked.Tokens.Blockquote
        let quoteText: TDocumentDefinitions['content']
        
        // Parse blockquote with inline formatting
        if (blockquoteToken.tokens && blockquoteToken.tokens.length > 0) {
          quoteText = parseInlineTokens(blockquoteToken.tokens)
        } else {
          // Ensure text is a string before parsing
          const text = blockquoteToken.text || ''
          quoteText = parseInlineText(typeof text === 'string' ? text : String(text))
        }
        
        // Ensure quoteText is valid
        if (!quoteText || (typeof quoteText === 'string' && quoteText.trim().length === 0)) {
          break
        }
        
        content.push({
          text: quoteText,
          italics: true,
          marginLeft: 20,
          marginTop: 12,
          marginBottom: 12,
          border: [true, false, false, false],
          borderColor: '#4f46e5',
          borderWidth: 3,
          background: '#f9fafb',
          padding: [8, 12],
        })
        break
      }
      
      case 'hr': {
        content.push({
          canvas: [
            {
              type: 'line',
              x1: 0,
              y1: 0,
              x2: 515,
              y2: 0,
              lineWidth: 1,
              lineColor: '#e5e7eb',
            },
          ],
          marginTop: 16,
          marginBottom: 16,
        })
        break
      }
      
      case 'space':
        // Skip space tokens - they're just whitespace
        break
        
      default:
        // For unknown tokens, try to extract text
        if ('text' in token && typeof token.text === 'string') {
          const text = parseInlineText(token.text)
          if (text && (typeof text === 'string' ? text.trim().length > 0 : true)) {
            content.push({
              text: text,
              style: 'paragraph',
            })
          }
        } else {
          // Skip unknown token types silently (space, etc.)
          // Only log if it's something unexpected
          if (token.type !== 'space' && token.type !== 'html') {
            console.warn('Unhandled token type:', token.type)
          }
        }
    }
    
    i++
  }
  
  // Ensure we have content
  if (content.length === 0) {
    console.warn('No content generated from markdown. Returning raw markdown as paragraph.')
    return [{ text: markdown, style: 'paragraph' }]
  }
  
  return content
}

/**
 * Parse inline markdown text (bold, italic, links) into pdfmake text array
 * Uses marked's inline lexer for proper parsing
 */
function parseInlineText(text: string | unknown): TDocumentDefinitions['content'] {
  // Ensure text is a string
  if (typeof text !== 'string') {
    if (text === null || text === undefined) {
      return ''
    }
    // Try to convert to string
    text = String(text)
  }
  
  if (!text || text.trim().length === 0) {
    return ''
  }
  
  try {
    // Use marked's inline lexer to parse inline markdown
    // Create a temporary paragraph to force inline parsing
    const tempMarkdown = `${text}\n`
    const tokens = marked.lexer(tempMarkdown)
    
    // Look for paragraph token with inline tokens
    for (const token of tokens) {
      if (token.type === 'paragraph') {
        const paragraph = token as marked.Tokens.Paragraph
        if (paragraph.tokens && paragraph.tokens.length > 0) {
          const parsed = parseInlineTokens(paragraph.tokens)
          if (parsed && (typeof parsed === 'string' ? parsed.trim().length > 0 : true)) {
            return parsed
          }
        }
      }
    }
    
    // If no paragraph found, try using marked's inline tokenizer directly
    // marked doesn't expose inline tokenizer directly, so we'll parse as paragraph
    const singleLineMarkdown = text.includes('\n') ? text.split('\n')[0] : text
    const singleLineTokens = marked.lexer(singleLineMarkdown + '\n')
    if (singleLineTokens.length > 0 && singleLineTokens[0].type === 'paragraph') {
      const paragraph = singleLineTokens[0] as marked.Tokens.Paragraph
      if (paragraph.tokens && paragraph.tokens.length > 0) {
        return parseInlineTokens(paragraph.tokens)
      }
    }
    
    // Last resort: manually parse common patterns if marked didn't catch them
    // This handles cases where markdown syntax might not be properly parsed
    if (text.includes('**') || text.includes('*') || text.includes('`')) {
      // Try one more time with a wrapper and ensure it's treated as a paragraph
      const wrappedMarkdown = `\n\n${text}\n\n`
      const wrappedTokens = marked.lexer(wrappedMarkdown)
      for (const token of wrappedTokens) {
        if (token.type === 'paragraph') {
          const paragraph = token as marked.Tokens.Paragraph
          if (paragraph.tokens && paragraph.tokens.length > 0) {
            const parsed = parseInlineTokens(paragraph.tokens)
            if (parsed && (typeof parsed === 'string' ? parsed.trim().length > 0 : true)) {
              return parsed
            }
          }
        }
      }
      
      // If still not parsed and contains markdown, try a simple regex-based parser as last resort
      // This is a fallback for cases where marked doesn't parse correctly
      if (text.includes('**') || text.includes('*')) {
        const parts: TDocumentDefinitions['content'] = []
        let remaining = text
        let lastIndex = 0
        
        // Find all markdown patterns (bold **text**, italic *text*, underline <u>text</u>)
        // Process bold first (double asterisks), then italic (single asterisks not part of bold), then underline
        const allMatches: Array<{ index: number; length: number; type: 'bold' | 'italic' | 'underline'; text: string }> = []
        
        // Find bold text (**text**)
        const boldRegex = /\*\*(.+?)\*\*/g
        let match
        while ((match = boldRegex.exec(remaining)) !== null) {
          allMatches.push({
            index: match.index,
            length: match[0].length,
            type: 'bold',
            text: match[1],
          })
        }
        
        // Find italic text (*text*) but not **text**
        // Use a simpler approach: find single * that aren't part of **
        const italicRegex = /\*([^*\n]+?)\*/g
        while ((match = italicRegex.exec(remaining)) !== null) {
          // Check if this is actually part of a bold match (check if previous/next char is *)
          const prevChar = match.index > 0 ? remaining[match.index - 1] : ''
          const nextCharAfterMatch = match.index + match[0].length < remaining.length 
            ? remaining[match.index + match[0].length] 
            : ''
          
          // Skip if it's part of ** (bold)
          if (prevChar === '*' || nextCharAfterMatch === '*') {
            continue
          }
          
          // Check if this match overlaps with any bold match
          const overlapsBold = allMatches.some(
            (bm) => match.index >= bm.index && match.index < bm.index + bm.length
          )
          if (!overlapsBold) {
            allMatches.push({
              index: match.index,
              length: match[0].length,
              type: 'italic',
              text: match[1],
            })
          }
        }
        
        // Find underline text (<u>text</u>)
        const underlineRegex = /<u>(.*?)<\/u>/g
        while ((match = underlineRegex.exec(remaining)) !== null) {
          // Check if this match overlaps with any existing match
          const overlaps = allMatches.some(
            (bm) => (match.index >= bm.index && match.index < bm.index + bm.length) ||
                    (bm.index >= match.index && bm.index < match.index + match[0].length)
          )
          if (!overlaps) {
            allMatches.push({
              index: match.index,
              length: match[0].length,
              type: 'underline',
              text: match[1],
            })
          }
        }
        
        // Sort matches by index
        allMatches.sort((a, b) => a.index - b.index)
        
        // Build parts array
        for (const match of allMatches) {
          // Add text before match
          if (match.index > lastIndex) {
            const beforeText = remaining.substring(lastIndex, match.index)
            if (beforeText) {
              parts.push(beforeText)
            }
          }
          
          // Add styled text
          if (match.type === 'bold') {
            parts.push({
              text: match.text,
              bold: true,
              color: '#111827',
            })
          } else if (match.type === 'underline') {
            parts.push({
              text: match.text,
              decoration: 'underline',
            })
          } else {
            parts.push({
              text: match.text,
              italics: true,
            })
          }
          
          lastIndex = match.index + match.length
        }
        
        // Add remaining text
        if (lastIndex < remaining.length) {
          const afterText = remaining.substring(lastIndex)
          if (afterText) {
            parts.push(afterText)
          }
        }
        
        if (parts.length > 0) {
          return parts.length === 1 ? parts[0] : parts
        }
      }
    }
    
    // If all else fails, return plain text (but check if it still has markdown syntax)
    // If it does, at least remove the syntax
    if (text.includes('**') || text.includes('*')) {
      console.warn('Failed to parse inline markdown, returning text with syntax removed:', text.substring(0, 50))
      // Remove markdown syntax as last resort
      return text.replace(/\*\*/g, '').replace(/\*(?!\*)/g, '')
    }
    
    return text
  } catch (error) {
    // Fallback to simple text if parsing fails
    console.warn('Failed to parse inline markdown, using plain text:', error)
    return text
  }
}

/**
 * Parse marked inline tokens into pdfmake text array
 */
function parseInlineTokens(tokens: marked.Tokens.Generic[]): TDocumentDefinitions['content'] {
  const result: TDocumentDefinitions['content'] = []
  
  for (const token of tokens) {
    switch (token.type) {
      case 'text':
        // Decode HTML entities in text tokens
        const textContent = (token as marked.Tokens.Text).text
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'")
          .replace(/&nbsp;/g, ' ')
        result.push(textContent)
        break
        
      case 'strong':
        const strongToken = token as marked.Tokens.Strong
        if (strongToken.tokens && strongToken.tokens.length > 0) {
          // Recursively parse nested tokens (e.g., bold italic)
          const nestedText = parseInlineTokens(strongToken.tokens)
          result.push({
            text: nestedText,
            bold: true,
            color: '#111827',
          })
        } else {
          // Fallback: get text directly
          const text = (strongToken as any).text || strongToken.raw || ''
          if (text) {
            result.push({
              text: text,
              bold: true,
              color: '#111827',
            })
          }
        }
        break
        
      case 'em':
        const emToken = token as marked.Tokens.Em
        if (emToken.tokens && emToken.tokens.length > 0) {
          // Recursively parse nested tokens (e.g., italic bold)
          const nestedText = parseInlineTokens(emToken.tokens)
          result.push({
            text: nestedText,
            italics: true,
          })
        } else {
          // Fallback: get text directly
          const text = (emToken as any).text || emToken.raw || ''
          if (text) {
            result.push({
              text: text,
              italics: true,
            })
          }
        }
        break
        
      case 'codespan':
        result.push({
          text: (token as marked.Tokens.Codespan).text,
          fontSize: 11,
          background: '#f3f4f6',
          color: '#dc2626',
        })
        break
        
      case 'link':
        const linkToken = token as marked.Tokens.Link
        const linkText = linkToken.tokens && linkToken.tokens.length > 0
          ? parseInlineTokens(linkToken.tokens)
          : linkToken.text || linkToken.href
        result.push({
          text: linkText,
          link: linkToken.href,
          color: '#4f46e5',
          decoration: 'underline',
        })
        break

      case 'html':
        // Handle HTML tags like <u>underline</u>
        const htmlToken = token as marked.Tokens.HTML
        const htmlText = htmlToken.text || ''
        // Check for underline tags
        if (htmlText.includes('<u>') || htmlText.includes('</u>')) {
          // Extract text between <u> tags
          const underlineRegex = /<u>(.*?)<\/u>/g
          let match
          let lastIndex = 0
          let processed = false
          
          while ((match = underlineRegex.exec(htmlText)) !== null) {
            // Add text before the match
            if (match.index > lastIndex) {
              const beforeText = htmlText.substring(lastIndex, match.index)
              if (beforeText) {
                result.push(beforeText)
              }
            }
            // Add underlined text
            result.push({
              text: match[1],
              decoration: 'underline',
            })
            lastIndex = match.index + match[0].length
            processed = true
          }
          
          // Add remaining text
          if (lastIndex < htmlText.length) {
            const afterText = htmlText.substring(lastIndex).replace(/<u>|<\/u>/g, '')
            if (afterText) {
              result.push(afterText)
            }
          } else if (!processed) {
            // No matches found, just remove tags
            result.push(htmlText.replace(/<u>|<\/u>/g, ''))
          }
        } else {
          // For other HTML, just extract text content
          const textContent = htmlText.replace(/<[^>]*>/g, '')
          if (textContent) {
            result.push(textContent)
          }
        }
        break
        
      default:
        // For unknown tokens, try to get text
        if ('text' in token && typeof token.text === 'string') {
          result.push(token.text)
        } else if ('tokens' in token && Array.isArray((token as any).tokens)) {
          const nestedResult = parseInlineTokens((token as any).tokens)
          if (Array.isArray(nestedResult)) {
            result.push(...nestedResult)
          } else {
            result.push(nestedResult)
          }
        }
    }
  }
  
  // Return format for pdfmake
  // If empty, return empty string
  if (result.length === 0) {
    return ''
  }
  // If single plain text item, return as string (pdfmake will apply styles)
  // If multiple items or styled items, return as array
  if (result.length === 1 && typeof result[0] === 'string') {
    return result[0]
  }
  // Return array for styled/mixed content
  return result
}

/**
 * Generate PDF from markdown content
 * 
 * @param markdown - Markdown content to convert
 * @param businessName - Business name for filename
 * @returns PDF buffer
 */
export async function generatePdfFromMarkdown(
  markdown: string,
  businessName: string
): Promise<Buffer> {
  try {
    const { pdfMake: pdfMakeInstance } = await initializePdfMake()
    
    // Strip code block wrapper if present (some LLMs wrap markdown in ```markdown blocks)
    let cleanMarkdown = markdown.trim()
    if (cleanMarkdown.startsWith('```')) {
      // Remove opening code block (```markdown or ```)
      const lines = cleanMarkdown.split('\n')
      if (lines[0].startsWith('```')) {
        lines.shift() // Remove first line
      }
      // Remove closing code block
      if (lines.length > 0 && lines[lines.length - 1].trim() === '```') {
        lines.pop() // Remove last line
      }
      cleanMarkdown = lines.join('\n').trim()
    }
    
    // Convert markdown to pdfmake content
    console.log('Converting markdown to PDF. Markdown length:', cleanMarkdown.length)
    console.log('Markdown sample (first 300 chars):', cleanMarkdown.substring(0, 300))
    const content = markdownToPdfMake(cleanMarkdown)
    console.log('Generated content items:', content.length)
    if (content.length > 0) {
      console.log('First content item type:', typeof content[0], 'keys:', typeof content[0] === 'object' ? Object.keys(content[0] as any) : 'N/A')
    }
    
    // Verify vfs is set up correctly
    if (!pdfMakeInstance.vfs) {
      console.warn('VFS not initialized, fonts may not work properly')
    } else {
      // Log available fonts for debugging
      const fontFiles = Object.keys(pdfMakeInstance.vfs).filter((key) =>
        key.includes('Roboto') || key.includes('.ttf')
      )
      if (fontFiles.length === 0) {
        console.warn('No Roboto font files found in VFS')
      }
    }
    
    // Verify VFS is set and contains fonts
    if (!pdfMakeInstance.vfs) {
      throw new Error('VFS not initialized')
    }
    
    // Check if Roboto fonts are available in VFS
    const vfsKeys = Object.keys(pdfMakeInstance.vfs)
    const hasRoboto = vfsKeys.some((key) =>
      key.toLowerCase().includes('roboto-regular') || key.toLowerCase().includes('roboto-italic')
    )
    
    if (!hasRoboto) {
      throw new Error(`Roboto fonts not found in VFS. Available keys: ${vfsKeys.slice(0, 10).join(', ')}`)
    }
    
    // Verify the exact font files exist in VFS
    const requiredFonts = {
      normal: 'Roboto-Regular.ttf',
      bold: 'Roboto-Medium.ttf',
      italics: 'Roboto-Italic.ttf',
      bolditalics: 'Roboto-MediumItalic.ttf',
    }
    
    const missingFonts = Object.entries(requiredFonts).filter(([_, fontFile]) => !vfsKeys.includes(fontFile))
    if (missingFonts.length > 0) {
      console.warn('Some required fonts missing:', missingFonts.map(([_, f]) => f))
      console.log('Available VFS keys:', vfsKeys.filter(k => k.includes('Roboto')))
    }
    
    // Define fonts mapping - pdfmake needs explicit font definitions
    // The font family name maps to VFS file paths
    const fonts = {
      Roboto: requiredFonts,
    }
    
    // Create document definition
    const docDefinition: TDocumentDefinitions = {
      content: content,
      defaultStyle: {
        font: 'Roboto',
        fontSize: 12,
        lineHeight: 1.5,
      },
      styles: pdfStyles,
      pageSize: 'A4',
      pageMargins: [40, 60, 40, 60],
      info: {
        title: `Business Summary - ${businessName}`,
        author: 'ProjectPilot',
        subject: 'Business Summary Document',
      },
    }
    
    // Generate PDF
    return new Promise((resolve, reject) => {
      try {
        // For server-side usage with VFS, we need to use PdfPrinter
        // But first, let's try the standard approach with fonts parameter
        // The fonts object maps font family names to VFS file paths
        const pdfDocGenerator = pdfMakeInstance.createPdf(docDefinition, fonts)
        
        pdfDocGenerator.getBuffer((buffer: Buffer) => {
          if (buffer) {
            resolve(buffer)
          } else {
            reject(new Error('Failed to generate PDF buffer'))
          }
        })
      } catch (pdfError) {
        console.error('PDF creation error:', pdfError)
        // If the error is about fonts, try without fonts parameter (VFS should be enough)
        if (pdfError instanceof Error && pdfError.message.includes('Font')) {
          console.log('Retrying without fonts parameter, using VFS only...')
          try {
            const pdfDocGeneratorRetry = pdfMakeInstance.createPdf(docDefinition)
            pdfDocGeneratorRetry.getBuffer((buffer: Buffer) => {
              if (buffer) {
                resolve(buffer)
              } else {
                reject(new Error('Failed to generate PDF buffer on retry'))
              }
            })
          } catch (retryError) {
            reject(retryError)
          }
        } else {
          reject(pdfError)
        }
      }
    })
  } catch (error) {
    console.error('PDF generation error:', error)
    throw new Error(
      `Failed to generate PDF: ${error instanceof Error ? error.message : 'Unknown error'}`
    )
  }
}

/**
 * Generate PDF filename from business name
 * 
 * @param businessName - Business name
 * @returns Sanitized filename
 */
export function generatePdfFilename(businessName: string): string {
  const sanitizedName = businessName.replace(/[^a-z0-9]/gi, '-').toLowerCase()
  const dateStr = new Date().toISOString().split('T')[0]
  return `${sanitizedName}-summary-${dateStr}.pdf`
}

