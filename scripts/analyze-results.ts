/**
 * Analysis Module for Conversation Test Results
 * 
 * Analyzes test metrics, identifies patterns and issues,
 * and generates improvement suggestions.
 * Uses LLM for sophisticated conversation review and analysis.
 */

import { openai } from '@ai-sdk/openai'
import { generateText } from 'ai'

interface TestMetrics {
  scenario: string
  turns: Array<{
    userMessage?: string
    responseTime: number
    timeToFirstToken: number
    toolCalls: Array<{ name: string; error?: string }>
    assistantResponse: string
  }>
  totalTime: number
  averageResponseTime: number
  toolUsage: Map<string, number>
  mustFieldsCollected: Set<string>
  errors: string[]
}

interface Scenario {
  name: string
  expectedTools?: string[]
  expectedMustFields?: string[]
}

interface Issue {
  severity: 'HIGH' | 'MEDIUM' | 'LOW'
  category: string
  description: string
  suggestion: string
  evidence?: string
}

interface LLMInsights {
  conversationQuality: {
    naturalness: number
    helpfulness: number
    clarity: number
    engagement: number
  }
  strengths: string[]
  weaknesses: string[]
  specificSuggestions: Array<{
    scenario: string
    issue: string
    suggestion: string
    priority: 'HIGH' | 'MEDIUM' | 'LOW'
  }>
  promptImprovements: string[]
}

interface AnalysisReport {
  summary: {
    totalScenarios: number
    totalTurns: number
    averageResponseTime: number
    toolUsageRate: number
    mustFieldsCollectionRate: number
    errorRate: number
    overallScore: number
  }
  issues: Issue[]
  recommendations: string[]
  toolUsageStats: Record<string, { count: number; scenarios: string[] }>
  performanceMetrics: {
    fastestScenario: string
    slowestScenario: string
    averageResponseTimeByScenario: Record<string, number>
  }
  llmInsights?: LLMInsights
}

/**
 * Analyze test results and generate improvement suggestions
 * Uses LLM for sophisticated conversation review
 */
export async function analyzeResults(
  metrics: TestMetrics[],
  scenarios: Scenario[],
  useLLMReview: boolean = true
): Promise<string> {
  const report = performAnalysis(metrics, scenarios)
  
  // Use LLM to review conversations and provide deeper insights
  if (useLLMReview) {
    const llmInsights = await reviewConversationsWithLLM(metrics, scenarios)
    report.llmInsights = llmInsights
  }
  
  return formatReport(report)
}

/**
 * Perform detailed analysis
 */
function performAnalysis(
  metrics: TestMetrics[],
  scenarios: Scenario[]
): AnalysisReport {
  const issues: Issue[] = []
  const totalTurns = metrics.reduce((sum, m) => sum + m.turns.length, 0)
  const totalTime = metrics.reduce((sum, m) => sum + m.totalTime, 0)
  const averageResponseTime = totalTurns > 0 ? totalTime / totalTurns : 0

  // Calculate tool usage rate
  const scenariosWithTools = metrics.filter(
    (m) => m.toolUsage.size > 0
  ).length
  const toolUsageRate =
    metrics.length > 0 ? scenariosWithTools / metrics.length : 0

  // Calculate Must fields collection rate
  const totalExpectedFields = scenarios.reduce(
    (sum, s) => sum + (s.expectedMustFields?.length || 0),
    0
  )
  const totalCollectedFields = metrics.reduce(
    (sum, m) => sum + m.mustFieldsCollected.size,
    0
  )
  const mustFieldsCollectionRate =
    totalExpectedFields > 0 ? totalCollectedFields / totalExpectedFields : 0

  // Calculate error rate
  const totalErrors = metrics.reduce((sum, m) => sum + m.errors.length, 0)
  const errorRate = totalTurns > 0 ? totalErrors / totalTurns : 0

  // Tool usage statistics
  const toolUsageStats: Record<
    string,
    { count: number; scenarios: string[] }
  > = {}
  for (const metric of metrics) {
    for (const [toolName, count] of metric.toolUsage.entries()) {
      if (!toolUsageStats[toolName]) {
        toolUsageStats[toolName] = { count: 0, scenarios: [] }
      }
      toolUsageStats[toolName].count += count
      if (!toolUsageStats[toolName].scenarios.includes(metric.scenario)) {
        toolUsageStats[toolName].scenarios.push(metric.scenario)
      }
    }
  }

  // Performance metrics
  const averageResponseTimeByScenario: Record<string, number> = {}
  let fastestScenario = ''
  let slowestScenario = ''
  let fastestTime = Infinity
  let slowestTime = 0

  for (const metric of metrics) {
    averageResponseTimeByScenario[metric.scenario] =
      metric.averageResponseTime
    if (metric.averageResponseTime < fastestTime) {
      fastestTime = metric.averageResponseTime
      fastestScenario = metric.scenario
    }
    if (metric.averageResponseTime > slowestTime) {
      slowestTime = metric.averageResponseTime
      slowestScenario = metric.scenario
    }
  }

  // Identify issues
  identifyIssues(metrics, scenarios, issues)

  // Generate recommendations
  const recommendations = generateRecommendations(metrics, issues)

  // Calculate overall score (0-5)
  const overallScore = calculateOverallScore({
    averageResponseTime,
    toolUsageRate,
    mustFieldsCollectionRate,
    errorRate,
    issues: issues.length,
  })

  return {
    summary: {
      totalScenarios: metrics.length,
      totalTurns,
      averageResponseTime,
      toolUsageRate,
      mustFieldsCollectionRate,
      errorRate,
      overallScore,
    },
    issues,
    recommendations,
    toolUsageStats,
    performanceMetrics: {
      fastestScenario,
      slowestScenario,
      averageResponseTimeByScenario,
    },
  }
}

/**
 * Identify issues and problems
 */
function identifyIssues(
  metrics: TestMetrics[],
  scenarios: Scenario[],
  issues: Issue[]
): void {
  // Check for slow responses
  const slowThreshold = 3000 // 3 seconds
  for (const metric of metrics) {
    if (metric.averageResponseTime > slowThreshold) {
      issues.push({
        severity: 'MEDIUM',
        category: 'Performance',
        description: `Slow average response time in "${metric.scenario}"`,
        suggestion:
          'Optimize prompt or reduce tool usage. Consider caching or parallel processing.',
        evidence: `Average response time: ${(metric.averageResponseTime / 1000).toFixed(2)}s`,
      })
    }

    // Check for very slow individual responses
    const slowTurns = metric.turns.filter(
      (t) => t.responseTime > slowThreshold * 1.5
    )
    if (slowTurns.length > 0) {
      issues.push({
        severity: 'HIGH',
        category: 'Performance',
        description: `Very slow responses detected in "${metric.scenario}"`,
        suggestion:
          'Investigate specific turns with slow responses. May indicate tool execution bottlenecks.',
        evidence: `${slowTurns.length} turn(s) exceeded ${(slowThreshold * 1.5 / 1000).toFixed(1)}s`,
      })
    }
  }

  // Check for missing expected tools
  for (let i = 0; i < metrics.length; i++) {
    const metric = metrics[i]
    const scenario = scenarios[i]
    if (scenario?.expectedTools) {
      const usedTools = Array.from(metric.toolUsage.keys())
      const missingTools = scenario.expectedTools.filter(
        (tool) => !usedTools.includes(tool)
      )
      if (missingTools.length > 0) {
        issues.push({
          severity: 'MEDIUM',
          category: 'Tool Usage',
          description: `Expected tools not used in "${metric.scenario}"`,
          suggestion:
            'Review prompt to ensure tools are called when appropriate. Check tool descriptions and conditions.',
          evidence: `Missing: ${missingTools.join(', ')}`,
        })
      }
    }
  }

  // Check for tool failures
  for (const metric of metrics) {
    const failedTools = metric.turns
      .flatMap((t) => t.toolCalls)
      .filter((tc) => tc.error)
    if (failedTools.length > 0) {
      issues.push({
        severity: 'HIGH',
        category: 'Tool Execution',
        description: `Tool execution failures in "${metric.scenario}"`,
        suggestion:
          'Fix tool implementations or improve error handling. Check tool parameter validation.',
        evidence: `${failedTools.length} tool failure(s)`,
      })
    }
  }

  // Check for incomplete Must fields collection
  for (let i = 0; i < metrics.length; i++) {
    const metric = metrics[i]
    const scenario = scenarios[i]
    if (scenario?.expectedMustFields) {
      const collectedFields = Array.from(metric.mustFieldsCollected)
      const missingFields = scenario.expectedMustFields.filter(
        (field) => !collectedFields.includes(field)
      )
      if (missingFields.length > 0) {
        issues.push({
          severity: 'HIGH',
          category: 'Information Extraction',
          description: `Incomplete Must fields collection in "${metric.scenario}"`,
          suggestion:
            'Improve information extraction prompts. Add more explicit field collection logic.',
          evidence: `Missing fields: ${missingFields.join(', ')}`,
        })
      }
    }
  }

  // Check for errors
  for (const metric of metrics) {
    if (metric.errors.length > 0) {
      issues.push({
        severity: 'HIGH',
        category: 'Error Handling',
        description: `Errors encountered in "${metric.scenario}"`,
        suggestion:
          'Improve error handling and user feedback. Add retry logic for transient failures.',
        evidence: `${metric.errors.length} error(s): ${metric.errors.join('; ')}`,
      })
    }
  }

  // Check for tool usage patterns
  for (const metric of metrics) {
    // Check if gap_detector is called too early
    const firstTurn = metric.turns[0]
    if (
      firstTurn &&
      firstTurn.toolCalls.some((tc) => tc.name === 'gap_detector')
    ) {
      issues.push({
        severity: 'LOW',
        category: 'Tool Usage',
        description: `gap_detector called too early in "${metric.scenario}"`,
        suggestion:
          'Delay gap_detector until at least one Must field has been collected.',
        evidence: 'Called in first turn before any information collected',
      })
    }

    // Check for overuse of tools
    const toolCallCount = metric.turns.reduce(
      (sum, t) => sum + t.toolCalls.length,
      0
    )
    if (toolCallCount > metric.turns.length * 2) {
      issues.push({
        severity: 'LOW',
        category: 'Tool Usage',
        description: `High tool usage rate in "${metric.scenario}"`,
        suggestion:
          'Review tool usage strategy. Some tools may be called unnecessarily.',
        evidence: `${toolCallCount} tool calls in ${metric.turns.length} turns`,
      })
    }
  }

  // Check for poor response quality (very short responses)
  for (const metric of metrics) {
    const shortResponses = metric.turns.filter(
      (t) => t.assistantResponse.length < 50
    )
    if (shortResponses.length > metric.turns.length * 0.3) {
      issues.push({
        severity: 'MEDIUM',
        category: 'Response Quality',
        description: `Many short responses in "${metric.scenario}"`,
        suggestion:
          'Improve prompt to encourage more detailed, helpful responses.',
        evidence: `${shortResponses.length} response(s) shorter than 50 characters`,
      })
    }
  }
}

/**
 * Generate recommendations based on analysis
 */
function generateRecommendations(
  metrics: TestMetrics[],
  issues: Issue[]
): string[] {
  const recommendations: string[] = []

  // Group issues by category
  const issuesByCategory = new Map<string, Issue[]>()
  for (const issue of issues) {
    if (!issuesByCategory.has(issue.category)) {
      issuesByCategory.set(issue.category, [])
    }
    issuesByCategory.get(issue.category)!.push(issue)
  }

  // Performance recommendations
  if (issuesByCategory.has('Performance')) {
    const perfIssues = issuesByCategory.get('Performance')!
    const highSeverity = perfIssues.filter((i) => i.severity === 'HIGH')
    if (highSeverity.length > 0) {
      recommendations.push(
        'HIGH PRIORITY: Optimize response times. Consider reducing tool usage, implementing caching, or parallelizing tool execution.'
      )
    } else {
      recommendations.push(
        'Monitor response times and optimize slow scenarios. Consider implementing response time budgets.'
      )
    }
  }

  // Tool usage recommendations
  if (issuesByCategory.has('Tool Usage')) {
    recommendations.push(
      'Review tool usage strategy in prompt. Ensure tools are called at appropriate times and not overused.'
    )
  }

  // Information extraction recommendations
  if (issuesByCategory.has('Information Extraction')) {
    recommendations.push(
      'HIGH PRIORITY: Improve Must fields collection. Add more explicit extraction prompts and validation logic.'
    )
  }

  // Error handling recommendations
  if (issuesByCategory.has('Error Handling')) {
    recommendations.push(
      'HIGH PRIORITY: Improve error handling. Add retry logic, better error messages, and graceful degradation.'
    )
  }

  // Response quality recommendations
  if (issuesByCategory.has('Response Quality')) {
    recommendations.push(
      'Enhance response quality by improving prompt to encourage more detailed, helpful responses.'
    )
  }

  // General recommendations
  const avgResponseTime =
    metrics.reduce((sum, m) => sum + m.averageResponseTime, 0) /
    metrics.length
  if (avgResponseTime > 2000) {
    recommendations.push(
      'Consider optimizing overall response time. Average is above 2 seconds, which may impact user experience.'
    )
  }

  const overallToolUsage = metrics.reduce(
    (sum, m) => sum + m.toolUsage.size,
    0
  )
  if (overallToolUsage / metrics.length < 0.5) {
    recommendations.push(
      'Consider increasing tool usage. Tools are underutilized and could improve information gathering.'
    )
  }

  return recommendations
}

/**
 * Calculate overall performance score
 */
function calculateOverallScore(params: {
  averageResponseTime: number
  toolUsageRate: number
  mustFieldsCollectionRate: number
  errorRate: number
  issues: number
}): number {
  let score = 5.0

  // Deduct for slow responses (penalty for >2s average)
  if (params.averageResponseTime > 2000) {
    score -= Math.min(1.0, (params.averageResponseTime - 2000) / 2000)
  }

  // Deduct for low tool usage
  if (params.toolUsageRate < 0.5) {
    score -= 0.5 * (0.5 - params.toolUsageRate)
  }

  // Deduct for incomplete Must fields collection
  if (params.mustFieldsCollectionRate < 0.8) {
    score -= (0.8 - params.mustFieldsCollectionRate) * 2
  }

  // Deduct for errors
  score -= Math.min(1.0, params.errorRate * 2)

  // Deduct for issues
  score -= Math.min(1.0, params.issues * 0.2)

  return Math.max(0, Math.min(5, score))
}

/**
 * Review conversations using LLM for deeper insights
 */
async function reviewConversationsWithLLM(
  metrics: TestMetrics[],
  scenarios: Scenario[]
): Promise<LLMInsights> {
  try {
    // Build conversation summaries for LLM review
    const conversationSummaries = metrics.map((metric, index) => {
      const scenario = scenarios[index]
      const conversationText = metric.turns
        .map((turn, i) => {
          const turnText = `Turn ${i + 1}:\nUser: ${turn.userMessage || 'N/A'}\nAssistant: ${turn.assistantResponse.slice(0, 200)}...`
          const tools = turn.toolCalls.map(tc => tc.name).join(', ')
          return `${turnText}\nTools used: ${tools || 'none'}\nResponse time: ${(turn.responseTime / 1000).toFixed(2)}s`
        })
        .join('\n\n')

      return `Scenario: ${scenario?.name || metric.scenario}\n${conversationText}`
    }).join('\n\n' + '='.repeat(60) + '\n\n')

    const { text } = await generateText({
      model: openai('gpt-4o-mini'),
      prompt: `You are an expert AI conversation analyst. Review these simulated conversations with a Product Research Expert chatbot and provide detailed insights.

Conversations:
${conversationSummaries}

Provide a comprehensive analysis in JSON format with the following structure:
{
  "conversationQuality": {
    "naturalness": <0-10 score>,
    "helpfulness": <0-10 score>,
    "clarity": <0-10 score>,
    "engagement": <0-10 score>
  },
  "strengths": ["strength1", "strength2", ...],
  "weaknesses": ["weakness1", "weakness2", ...],
  "specificSuggestions": [
    {
      "scenario": "scenario name",
      "issue": "specific issue observed",
      "suggestion": "detailed suggestion",
      "priority": "HIGH|MEDIUM|LOW"
    }
  ],
  "promptImprovements": ["improvement1", "improvement2", ...]
}

Focus on:
- How natural and conversational the interactions are
- Whether the agent is helpful and forward
- Tool usage appropriateness
- Information extraction effectiveness
- Response quality and clarity
- Areas where the prompt could be improved

Return only valid JSON, no additional text:`,
      temperature: 0.3,
      maxTokens: 2000,
    })

    // Parse LLM response
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0])
      return {
        conversationQuality: parsed.conversationQuality || {
          naturalness: 0,
          helpfulness: 0,
          clarity: 0,
          engagement: 0,
        },
        strengths: parsed.strengths || [],
        weaknesses: parsed.weaknesses || [],
        specificSuggestions: parsed.specificSuggestions || [],
        promptImprovements: parsed.promptImprovements || [],
      }
    }
  } catch (error) {
    console.error('Error in LLM review:', error)
  }

  // Return default if LLM review fails
  return {
    conversationQuality: {
      naturalness: 0,
      helpfulness: 0,
      clarity: 0,
      engagement: 0,
    },
    strengths: [],
    weaknesses: [],
    specificSuggestions: [],
    promptImprovements: [],
  }
}

/**
 * Format analysis report as string
 */
function formatReport(report: AnalysisReport): string {
  let output = ''

  // Executive Summary
  output += 'Executive Summary\n'
  output += '─'.repeat(60) + '\n'
  output += `Overall Score: ${'⭐'.repeat(Math.round(report.summary.overallScore))} (${report.summary.overallScore.toFixed(1)}/5)\n\n`
  output += `Total Scenarios: ${report.summary.totalScenarios}\n`
  output += `Total Turns: ${report.summary.totalTurns}\n`
  output += `Average Response Time: ${(report.summary.averageResponseTime / 1000).toFixed(2)}s\n`
  output += `Tool Usage Rate: ${(report.summary.toolUsageRate * 100).toFixed(1)}%\n`
  output += `Must Fields Collection: ${(report.summary.mustFieldsCollectionRate * 100).toFixed(1)}%\n`
  output += `Error Rate: ${(report.summary.errorRate * 100).toFixed(1)}%\n\n`

  // Performance Metrics
  output += 'Performance Metrics\n'
  output += '─'.repeat(60) + '\n'
  output += `Fastest Scenario: ${report.performanceMetrics.fastestScenario} (${(report.performanceMetrics.averageResponseTimeByScenario[report.performanceMetrics.fastestScenario] / 1000).toFixed(2)}s)\n`
  output += `Slowest Scenario: ${report.performanceMetrics.slowestScenario} (${(report.performanceMetrics.averageResponseTimeByScenario[report.performanceMetrics.slowestScenario] / 1000).toFixed(2)}s)\n\n`

  // Tool Usage Statistics
  if (Object.keys(report.toolUsageStats).length > 0) {
    output += 'Tool Usage Statistics\n'
    output += '─'.repeat(60) + '\n'
    for (const [tool, stats] of Object.entries(report.toolUsageStats)) {
      output += `${tool}: ${stats.count} call(s) in ${stats.scenarios.length} scenario(s)\n`
    }
    output += '\n'
  }

  // Issues
  if (report.issues.length > 0) {
    output += 'Issues Found\n'
    output += '─'.repeat(60) + '\n'
    const issuesBySeverity = {
      HIGH: report.issues.filter((i) => i.severity === 'HIGH'),
      MEDIUM: report.issues.filter((i) => i.severity === 'MEDIUM'),
      LOW: report.issues.filter((i) => i.severity === 'LOW'),
    }

    for (const severity of ['HIGH', 'MEDIUM', 'LOW'] as const) {
      const issues = issuesBySeverity[severity]
      if (issues.length > 0) {
        output += `\n${severity} Priority:\n`
        for (const issue of issues) {
          output += `  ⚠️  ${issue.category}: ${issue.description}\n`
          output += `     Suggestion: ${issue.suggestion}\n`
          if (issue.evidence) {
            output += `     Evidence: ${issue.evidence}\n`
          }
          output += '\n'
        }
      }
    }
  } else {
    output += 'No issues found! 🎉\n\n'
  }

  // Recommendations
  if (report.recommendations.length > 0) {
    output += 'Improvement Recommendations\n'
    output += '─'.repeat(60) + '\n'
    for (let i = 0; i < report.recommendations.length; i++) {
      output += `${i + 1}. ${report.recommendations[i]}\n`
    }
    output += '\n'
  }

  // LLM Insights
  if (report.llmInsights) {
    output += '🤖 LLM Conversation Review\n'
    output += '─'.repeat(60) + '\n'
    
    const quality = report.llmInsights.conversationQuality
    output += `Conversation Quality Scores:\n`
    output += `  Naturalness: ${quality.naturalness}/10\n`
    output += `  Helpfulness: ${quality.helpfulness}/10\n`
    output += `  Clarity: ${quality.clarity}/10\n`
    output += `  Engagement: ${quality.engagement}/10\n\n`

    if (report.llmInsights.strengths.length > 0) {
      output += `Strengths:\n`
      for (const strength of report.llmInsights.strengths) {
        output += `  ✅ ${strength}\n`
      }
      output += '\n'
    }

    if (report.llmInsights.weaknesses.length > 0) {
      output += `Weaknesses:\n`
      for (const weakness of report.llmInsights.weaknesses) {
        output += `  ⚠️  ${weakness}\n`
      }
      output += '\n'
    }

    if (report.llmInsights.specificSuggestions.length > 0) {
      output += `LLM-Specific Suggestions:\n`
      for (const suggestion of report.llmInsights.specificSuggestions) {
        output += `  [${suggestion.priority}] ${suggestion.scenario}: ${suggestion.issue}\n`
        output += `     → ${suggestion.suggestion}\n\n`
      }
    }

    if (report.llmInsights.promptImprovements.length > 0) {
      output += `Prompt Improvement Suggestions:\n`
      for (let i = 0; i < report.llmInsights.promptImprovements.length; i++) {
        output += `${i + 1}. ${report.llmInsights.promptImprovements[i]}\n`
      }
      output += '\n'
    }
  }

  return output
}

export { performAnalysis, type AnalysisReport, type Issue }

