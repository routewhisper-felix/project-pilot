/**
 * Web Scraper Tool
 * 
 * Fetches and extracts structured information from company/competitor websites
 */

import { z } from 'zod'
import { registerTool } from './index'
import type { RegisteredTool } from './types'
// Import cheerio at the top - Next.js will handle this for server-side code
// Use dynamic require to avoid bundling issues if cheerio isn't installed
let cheerioModule: typeof import('cheerio') | null = null

function getCheerio(): typeof import('cheerio') {
  if (cheerioModule) {
    return cheerioModule
  }
  
  try {
    // Try require first (works in Node.js/Next.js server)
    if (typeof require !== 'undefined') {
      cheerioModule = require('cheerio')
      return cheerioModule
    }
  } catch {
    // require failed, continue to import
  }
  
  // This will be caught by the execute function
  throw new Error('Cheerio is not available. Please install it: pnpm add cheerio')
}

/**
 * Web Scraper Tool Schema
 */
const webScraperSchema = z.object({
  url: z
    .string()
    .url()
    .describe('The URL to scrape (must be a valid HTTP/HTTPS URL)'),
  focus: z
    .enum(['overview', 'offerings', 'pricing', 'messaging', 'all'])
    .default('all')
    .describe('What information to focus on extracting'),
  includeMetadata: z
    .boolean()
    .default(true)
    .describe('Whether to include metadata like title, description, etc.'),
})

/**
 * Validate and normalize URL
 */
function normalizeUrl(url: string): string {
  try {
    const urlObj = new URL(url)
    // Ensure protocol is http or https
    if (!['http:', 'https:'].includes(urlObj.protocol)) {
      throw new Error('URL must use HTTP or HTTPS protocol')
    }
    return urlObj.toString()
  } catch (error) {
    throw new Error(`Invalid URL: ${url}`)
  }
}

type CheerioAPI = ReturnType<typeof import('cheerio').load>

/**
 * Extract all text from multiple elements
 */
function extractTexts($: CheerioAPI, selector: string): string[] {
  const texts: string[] = []
  $(selector).each((_, el) => {
    const text = $(el).text().trim().replace(/\s+/g, ' ')
    if (text) texts.push(text)
  })
  return texts.filter((text) => text.length > 0)
}

/**
 * Extract company name from various sources
 */
function extractCompanyName($: CheerioAPI): string {
  // Try meta tags first
  const ogSiteName = $('meta[property="og:site_name"]').attr('content')
  if (ogSiteName) return ogSiteName.trim()

  const title = $('title').text().trim()
  if (title) {
    // Remove common suffixes
    const cleaned = title.replace(/\s*[-|]\s*(Home|Welcome|Official).*$/i, '')
    if (cleaned.length > 0) return cleaned.trim()
  }

      // Try h1
      const h1Text = $('h1').first().text().trim()
      if (h1Text && h1Text.length < 100) return h1Text

      // Fallback to domain name
      const url = $('meta[property="og:url"]').attr('content') || ''
      try {
        if (url) {
          const domain = new URL(url).hostname
          return domain.replace(/^www\./, '').split('.')[0]
        }
      } catch {
        // Invalid URL, continue
      }
      return 'Unknown Company'
}

/**
 * Extract value proposition from hero section and headings
 */
function extractValueProposition($: CheerioAPI): string {
  const valueProps: string[] = []

      // Hero section (usually has class containing "hero", "banner", "headline")
      const heroSelectors = [
        '[class*="hero"]',
        '[class*="banner"]',
        '[class*="headline"]',
        'section:first-of-type',
      ]

      for (const selector of heroSelectors) {
        const hero = $(selector).first()
        if (hero.length) {
          const text = hero.find('h1, h2, p').first().text().trim().replace(/\s+/g, ' ')
          if (text && text.length > 20 && text.length < 200) {
            valueProps.push(text)
            break
          }
        }
      }

      // Main h1
      const h1 = $('h1').first().text().trim().replace(/\s+/g, ' ')
      if (h1 && h1.length > 20 && h1.length < 200 && !valueProps.includes(h1)) {
        valueProps.push(h1)
      }

  // Meta description
  const metaDesc = $('meta[name="description"]').attr('content')
  if (metaDesc && metaDesc.length > 20) {
    valueProps.push(metaDesc.trim())
  }

  return valueProps.join(' | ') || 'Not clearly stated'
}

/**
 * Extract offerings/products/services
 */
function extractOfferings($: CheerioAPI): string[] {
  const offerings: string[] = []

  // Common selectors for product/service listings
  const productSelectors = [
    '[class*="product"]',
    '[class*="service"]',
    '[class*="feature"]',
    '[class*="offering"]',
    '[data-product]',
    '[data-service]',
  ]

  for (const selector of productSelectors) {
    $(selector).each((_, el) => {
      const text = extractText($(el).find('h2, h3, .title, .name').first())
      if (text && text.length > 3 && text.length < 100) {
        offerings.push(text)
      }
    })
  }

      // Look for lists with product names
      $('ul li, ol li').each((_, el) => {
        const text = $(el).text().trim().replace(/\s+/g, ' ')
        if (
          text &&
          text.length > 5 &&
          text.length < 150 &&
          !text.match(/^(click|learn|read|see|view)/i)
        ) {
          offerings.push(text)
        }
      })

  // Limit to top 10 to avoid noise
  return [...new Set(offerings)].slice(0, 10)
}

/**
 * Extract target audience indicators
 */
function extractTargetAudience($: CheerioAPI): string[] {
  const indicators: string[] = []

  // Look for "For" statements
  const text = $('body').text()
  const forPattern = /for\s+([^.!?\n]{5,80})/gi
  let match
  while ((match = forPattern.exec(text)) !== null && indicators.length < 5) {
    const indicator = match[1].trim()
    if (indicator.length > 5) {
      indicators.push(indicator)
    }
  }

      // Look in headings
      $('h1, h2, h3').each((_, el) => {
        const text = $(el).text().trim().replace(/\s+/g, ' ')
        if (text.match(/for\s+/i)) {
          indicators.push(text)
        }
      })

  return [...new Set(indicators)].slice(0, 5)
}

/**
 * Extract pricing information
 */
function extractPricing($: CheerioAPI): string[] {
  const pricing: string[] = []

  // Look for price-related elements
  const priceSelectors = [
    '[class*="price"]',
    '[class*="pricing"]',
    '[data-price]',
    '[itemprop="price"]',
  ]

      for (const selector of priceSelectors) {
        $(selector).each((_, el) => {
          const text = $(el).text().trim().replace(/\s+/g, ' ')
          if (text.match(/[$€£¥]|free|trial|month|year/i)) {
            pricing.push(text)
          }
        })
      }

  return [...new Set(pricing)].slice(0, 5)
}

/**
 * Extract contact information
 */
function extractContactInfo($: CheerioAPI): {
  email?: string
  phone?: string
  address?: string
} {
  const contact: { email?: string; phone?: string; address?: string } = {}

  const bodyText = $('body').text()

  // Email
  const emailMatch = bodyText.match(
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/i
  )
  if (emailMatch) {
    contact.email = emailMatch[0]
  }

  // Phone (various formats)
  const phoneMatch = bodyText.match(
    /(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/i
  )
  if (phoneMatch) {
    contact.phone = phoneMatch[0]
  }

      // Address (look for address elements)
      const addressElement = $('[itemtype*="PostalAddress"], address').first()
      if (addressElement.length) {
        contact.address = addressElement.text().trim().replace(/\s+/g, ' ')
      }

  return contact
}

/**
 * Extract social media links
 */
function extractSocialLinks($: CheerioAPI): string[] {
  const socialLinks: string[] = []
  const socialDomains = [
    'twitter.com',
    'x.com',
    'facebook.com',
    'linkedin.com',
    'instagram.com',
    'youtube.com',
    'github.com',
  ]

  $('a[href]').each((_, el) => {
    const href = $(el).attr('href')
    if (href) {
      try {
        const url = new URL(href, 'https://example.com')
        for (const domain of socialDomains) {
          if (url.hostname.includes(domain)) {
            socialLinks.push(url.toString())
            break
          }
        }
      } catch {
        // Invalid URL, skip
      }
    }
  })

  return [...new Set(socialLinks)]
}

/**
 * Execute web scraping
 */
async function executeWebScraper(
  args: unknown
): Promise<{ success: boolean; data?: unknown; error?: string }> {
  try {
    const parsed = webScraperSchema.parse(args)
    const url = normalizeUrl(parsed.url)

    // Get cheerio module
    let cheerio: typeof import('cheerio')
    try {
      cheerio = getCheerio()
    } catch (error) {
      return {
        success: false,
        error: `Cheerio library not found. Please install it: pnpm add cheerio. Error: ${error instanceof Error ? error.message : 'unknown'}`,
      }
    }

    // Fetch the webpage with timeout
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 10000) // 10 second timeout

    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (compatible; ProjectPilot/1.0; +https://projectpilot.ai/bot)',
        },
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        return {
          success: false,
          error: `HTTP ${response.status}: ${response.statusText}`,
        }
      }

      const contentType = response.headers.get('content-type') || ''
      if (!contentType.includes('text/html')) {
        return {
          success: false,
          error: `Expected HTML content, got ${contentType}`,
        }
      }

      const html = await response.text()

      // Limit HTML size to prevent memory issues (5MB max)
      if (html.length > 5 * 1024 * 1024) {
        return {
          success: false,
          error: 'Page content too large (exceeds 5MB limit)',
        }
      }

      // Parse HTML with cheerio
      const $ = cheerio.load(html)

      // Extract information based on focus
      const extractedData: Record<string, unknown> = {
        url,
        scrapedAt: new Date().toISOString(),
      }

      if (parsed.includeMetadata) {
        extractedData.title = $('title').text().trim() || null
        extractedData.metaDescription = $('meta[name="description"]').attr('content') || null
        extractedData.companyName = extractCompanyName($)
      }

      if (parsed.focus === 'all' || parsed.focus === 'overview') {
        extractedData.valueProposition = extractValueProposition($)
        extractedData.targetAudience = extractTargetAudience($)
      }

      if (parsed.focus === 'all' || parsed.focus === 'offerings') {
        extractedData.offerings = extractOfferings($)
      }

      if (parsed.focus === 'all' || parsed.focus === 'pricing') {
        extractedData.pricing = extractPricing($)
      }

      if (parsed.focus === 'all' || parsed.focus === 'messaging') {
        extractedData.valueProposition = extractValueProposition($)
        // Extract key messaging points from headings
        const headings = extractTexts($, 'h1, h2, h3').slice(0, 10)
        extractedData.keyMessaging = headings
      }

      if (parsed.focus === 'all') {
        extractedData.contactInfo = extractContactInfo($)
        extractedData.socialLinks = extractSocialLinks($)
      }

      return {
        success: true,
        data: extractedData,
      }
    } catch (fetchError) {
      clearTimeout(timeoutId)
      if (fetchError instanceof Error) {
        if (fetchError.name === 'AbortError') {
          return {
            success: false,
            error: 'Request timeout: Page took too long to load',
          }
        }
        return {
          success: false,
          error: `Failed to fetch page: ${fetchError.message}`,
        }
      }
      return {
        success: false,
        error: 'Unknown error occurred while fetching page',
      }
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: `Validation error: ${error.errors.map((e) => e.message).join(', ')}`,
      }
    }
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Unknown error occurred',
    }
  }
}

export const webScraperTool: RegisteredTool = {
  name: 'web_scraper',
  description:
    'Fetch and extract structured information from company or competitor websites. Use this when users provide URLs to their own company or competitor websites, or when you need to analyze a company website to gather context about their business, offerings, value proposition, messaging, pricing, or target audience.',
  parameters: webScraperSchema,
  category: 'research',
  execute: executeWebScraper,
  metadata: {
    // Web scraper makes external HTTP requests - should require approval for security
    requiresApproval: true,
  },
}

