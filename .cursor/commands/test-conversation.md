# Test Conversation Simulation

## Overview

Run comprehensive conversation simulation tests with the Product Research Expert agent to evaluate performance, identify issues, and get improvement suggestions. This command executes the test script that simulates realistic multi-turn conversations and generates detailed analysis reports.

## Usage

Run the conversation simulation test script with the following command:

```bash
pnpm test:conversation [options]
```

Or directly with tsx:

```bash
tsx scripts/test-conversation.ts [options]
```

## Parameters

### Agent Selection

- `--agent=<agent>` - Specify which agent to test (default: `researcher`)
  - Options: `researcher`, `validator`, `gap-filler`
  - Example: `--agent=researcher`

### Prompt Version

- `--version=<version>` - Specify prompt version to test (default: `1.0.0`)
  - Example: `--version=1.0.0`

### Scenario Filter

- `--scenario=<name>` - Run only scenarios matching the name (default: all scenarios)
  - Example: `--scenario=New Business` (runs scenarios containing "New Business")

### LLM Generation

- `--no-llm-generation` - Disable LLM-based user message generation (uses predefined messages if available)
  - By default, the script uses LLM to generate realistic, dynamic user messages
  - When disabled, falls back to predefined messages or simple prompts

### Environment Variables

- `API_BASE_URL` - Base URL for the API (default: `http://localhost:3000`)
  - Example: `API_BASE_URL=http://localhost:3001 pnpm test:conversation`
- `OPENAI_API_KEY` - Required for LLM-based message generation and conversation review
  - Must be set in environment or `.env.local` file

## Test Scenarios

The script includes 5 predefined scenarios:

1. **New Business Startup Flow**
   - User starts with vague idea
   - Agent guides through Must fields collection
   - Tests information extraction and prompting

2. **Existing Business Analysis**
   - User provides company URL
   - Agent uses web_scraper tool
   - Tests tool integration and data extraction

3. **Competitor Research Flow**
   - User mentions competitors
   - Agent uses competitive analysis and web scraper
   - Tests tool chaining and research capabilities

4. **Struggling User Flow**
   - User provides unclear answers
   - Agent provides guidance and frameworks
   - Tests helpfulness and guidance quality

5. **Complete Information Flow**
   - User provides all Must fields
   - Agent validates and suggests improvements
   - Tests validation and refinement tools

## Output

The script provides:

1. **Real-time Progress**
   - Step-by-step conversation flow
   - Response times and metrics per turn
   - Tool usage indicators
   - Must fields collection progress

2. **Analysis Report**
   - Executive summary with overall score
   - Performance metrics breakdown
   - Tool usage statistics
   - Identified issues (HIGH/MEDIUM/LOW priority)
   - Improvement recommendations

3. **Results File**
   - JSON file saved to `test-results.json`
   - Contains detailed metrics for further analysis

## Example Output

```
🧪 Conversation Simulation Test
============================================================
Agent: researcher
Prompt Version: 1.0.0
API Base URL: http://localhost:3000
============================================================

📋 Scenario: New Business Startup Flow
   User starts with vague idea, agent guides through Must fields collection
────────────────────────────────────────────────────────────

Turn 1: User → "I want to start a business"
⏱️  Response time: 1.2s
⚡ Time to first token: 0.3s
✅ Tool calls: gap_detector
💬 Response length: 245 chars
   Preview: "That's exciting! I'd love to help you think through your business idea..."

📊 Summary:
   Total turns: 5
   Total time: 6.5s
   Avg response time: 1.3s
   Tools used: gap_detector, refinement_suggester
   Must fields collected: 4/5

============================================================
📊 Analysis Report
============================================================
Executive Summary
────────────────────────────────────────────────────────────
Overall Score: ⭐⭐⭐⭐ (4.2/5)

Total Scenarios: 5
Total Turns: 15
Average Response Time: 1.3s
Tool Usage Rate: 80.0%
Must Fields Collection: 85.0%
Error Rate: 0.0%

Issues Found:
⚠️  HIGH: Information Extraction - Incomplete Must fields collection...
⚠️  MEDIUM: Performance - Slow average response time...

Improvement Recommendations:
1. HIGH PRIORITY: Improve Must fields collection...
2. Monitor response times and optimize...
```

## Prerequisites

1. **Development Server Running**
   - Ensure the Next.js dev server is running on the configured port
   - Default: `http://localhost:3000`
   - Start with: `pnpm dev`

2. **Environment Setup**
   - OpenAI API key configured in environment (required for LLM features)
   - Set `OPENAI_API_KEY` in `.env.local` or environment
   - Tools initialized (automatically done on server start)

3. **Dependencies**
   - `tsx` installed (for running TypeScript directly)
   - Or configure Node.js to handle TypeScript

## LLM Features

The test script uses LLM in two ways:

1. **Dynamic Message Generation**: Generates realistic, context-aware user messages based on scenario and conversation history
   - Makes conversations more natural and varied
   - Adapts to assistant responses
   - Creates more realistic test scenarios

2. **Conversation Review**: Uses LLM to analyze conversations for deeper insights
   - Evaluates conversation quality (naturalness, helpfulness, clarity, engagement)
   - Identifies strengths and weaknesses
   - Provides specific, actionable suggestions for prompt improvements
   - Analyzes tool usage appropriateness

## Troubleshooting

### API Connection Errors

- Ensure the dev server is running
- Check `API_BASE_URL` environment variable
- Verify the port matches the running server

### Tool Execution Errors

- Check that tools are properly registered
- Verify tool implementations are correct
- Check server logs for detailed error messages

### Slow Response Times

- May indicate network issues or API rate limits
- Check OpenAI API status
- Review server logs for errors

## Integration with Cursor

This command can be invoked from Cursor's command palette:

1. Open Cursor command palette (Cmd/Ctrl + Shift + P)
2. Type "test conversation" or "run conversation test"
3. The AI assistant will execute the test script
4. Review the analysis report in the terminal

## Customization

To add custom scenarios, edit `scripts/test-conversation.ts`:

```typescript
const SCENARIOS: Scenario[] = [
  // Add your custom scenario here
  {
    name: 'Custom Scenario',
    description: 'Description of what this tests',
    messages: ['User message 1', 'User message 2'],
    expectedTools: ['tool_name'],
    expectedMustFields: ['field1', 'field2']
  }
]
```

## Best Practices

1. **Run tests regularly** during development to catch regressions
2. **Review the analysis report** to identify improvement opportunities
3. **Compare results** across different prompt versions
4. **Monitor performance trends** over time
5. **Use scenario filters** to test specific flows quickly

## Next Steps

After reviewing the analysis report:

1. Address HIGH priority issues first
2. Review tool usage patterns and optimize
3. Improve prompts based on recommendations
4. Re-run tests to verify improvements
5. Iterate on improvements

