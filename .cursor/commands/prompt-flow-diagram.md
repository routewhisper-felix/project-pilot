# Cursor 2.0 Multi-Agent/Composer Architecture Flow

## ASCII Flowchart: Complex Code Modification Task

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           [USER REQUEST]                                     │
│  "Add error handling to the chat API endpoint"                              │
│  + Open files context                                                        │
│  + Git status                                                                │
│  + Recent edits                                                              │
└────────────────────────────────┬────────────────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                    [INITIAL PROMPT/SYSTEM CONTEXT]                           │
│                                                                               │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │ System Instructions                                                  │   │
│  │ - Agent behavior guidelines                                          │   │
│  │ - Code quality principles                                            │   │
│  │ - Communication style rules                                          │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                               │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │ Workspace Rules                                                      │   │
│  │ - Git conventional commits                                           │   │
│  │ - Next.js 16 best practices                                         │   │
│  │ - TypeScript style guide                                            │   │
│  │ - Tailwind CSS styling guide                                        │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                               │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │ Memories & Context                                                   │   │
│  │ - Project architecture preferences                                   │   │
│  │ - Previous decisions & patterns                                      │   │
│  │ - Codebase structure knowledge                                       │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                               │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │ Codebase Context                                                     │   │
│  │ - Project layout                                                     │   │
│  │ - Open files                                                          │   │
│  │ - Git status                                                          │   │
│  │ - Recent file changes                                                 │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
└────────────────────────────────┬────────────────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         [COMPOSER MODEL]                                    │
│                    (Planning & Reasoning Phase)                              │
│                                                                               │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │ Task Analysis                                                        │   │
│  │ • Parse user intent                                                  │   │
│  │ • Identify required components                                       │   │
│  │ • Determine complexity level                                         │   │
│  │ • Check for implicit requirements                                    │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                 │                                             │
│                                 ▼                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │ Solution Planning                                                    │   │
│  │ • Break down into logical steps                                      │   │
│  │ • Identify files to read/modify                                      │   │
│  │ • Determine tool sequence needed                                     │   │
│  │ • Plan error handling strategy                                       │   │
│  │ • Consider edge cases                                                │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                 │                                             │
│                                 ▼                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │ Implementation Strategy                                               │   │
│  │ • Choose design patterns                                             │   │
│  │ • Plan performance considerations                                    │   │
│  │ • Ensure accessibility                                               │   │
│  │ • Verify best practices alignment                                    │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
└────────────────────────────────┬────────────────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                      [AGENT ORCHESTRATION]                                   │
│                                                                               │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │ PLANNER AGENT                                                        │   │
│  │                                                                       │   │
│  │  • Create initial task list (todo_write)                            │   │
│  │    - Break complex tasks into steps                                 │   │
│  │    - Mark first task as in_progress                                 │   │
│  │                                                                       │   │
│  │  • Determine execution sequence                                      │   │
│  │    - Search codebase first (codebase_search)                        │   │
│  │    - Read relevant files (read_file)                                │   │
│  │    - Apply changes (search_replace/write)                          │   │
│  │    - Verify changes (read_lints)                                    │   │
│  │                                                                       │   │
│  │  • Coordinate specialized agents                                    │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                 │                                             │
│                                 ├─────────────────┐                           │
│                                 │                 │                           │
│                                 ▼                 ▼                           │
│  ┌──────────────────────┐  ┌──────────────────────────────────────────┐   │
│  │ IMPLEMENTATION       │  │ SEARCH & DISCOVERY AGENT                 │   │
│  │ AGENT                │  │                                          │   │
│  │                      │  │ • codebase_search (semantic)            │   │
│  │ • Execute edits      │  │ • grep (exact matches)                  │   │
│  │ • File operations    │  │ • glob_file_search (file patterns)     │   │
│  │ • Apply changes      │  │ • list_dir (directory structure)       │   │
│  │                      │  │                                          │   │
│  │ Tools:               │  │ • Discover patterns & relationships      │   │
│  │ - search_replace     │  │ • Find relevant code locations          │   │
│  │ - write              │  │ • Identify dependencies                 │   │
│  │ - delete_file        │  │                                          │   │
│  │ - edit_notebook      │  └──────────────────────────────────────────┘   │
│  └──────────────────────┘                                                 │
│                                 │                                             │
│                                 ├─────────────────┐                           │
│                                 │                 │                           │
│                                 ▼                 ▼                           │
│  ┌──────────────────────┐  ┌──────────────────────────────────────────┐   │
│  │ VALIDATION AGENT     │  │ TERMINAL/EXECUTION AGENT                 │   │
│  │                      │  │                                          │   │
│  │ • read_lints         │  │ • run_terminal_cmd                       │   │
│  │ • Check syntax       │  │   - Build commands                       │   │
│  │ • Verify types       │  │   - Test commands                        │   │
│  │ • Validate patterns  │  │   - Git operations                       │   │
│  │                      │  │                                          │   │
│  │ • Error detection    │  │ • Execute background tasks               │   │
│  │ • Fix issues         │  │ • Monitor long-running processes         │   │
│  └──────────────────────┘  └──────────────────────────────────────────┘   │
└────────────────────────────────┬────────────────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                    [TOOL CALLS/CODEBASE ACCESS]                              │
│                                                                               │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │ EXPLORATION PHASE                                                    │   │
│  │                                                                       │   │
│  │  codebase_search("How does error handling work?")                    │   │
│  │    └─> Semantic search for error handling patterns                   │   │
│  │                                                                       │   │
│  │  grep("try.*catch|Error|throw")                                      │   │
│  │    └─> Find existing error handling code                            │   │
│  │                                                                       │   │
│  │  read_file("app/api/chat/route.ts")                                  │   │
│  │    └─> Read target file to understand current implementation         │   │
│  │                                                                       │   │
│  │  list_dir("lib/")                                                    │   │
│  │    └─> Discover utility functions                                   │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                 │                                             │
│                                 ▼                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │ IMPLEMENTATION PHASE                                                  │   │
│  │                                                                       │   │
│  │  todo_write({ id: "1", status: "in_progress", ... })                  │   │
│  │    └─> Track task: "Add error handling to chat API"                  │   │
│  │                                                                       │   │
│  │  search_replace("app/api/chat/route.ts", ...)                        │   │
│  │    └─> Add try-catch blocks, error responses                        │   │
│  │                                                                       │   │
│  │  read_file("app/api/chat/route.ts")                                  │   │
│  │    └─> Verify changes applied correctly                              │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                 │                                             │
│                                 ▼                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │ VALIDATION PHASE                                                      │   │
│  │                                                                       │   │
│  │  read_lints(["app/api/chat/route.ts"])                               │   │
│  │    └─> Check for TypeScript/linting errors                           │   │
│  │                                                                       │   │
│  │  run_terminal_cmd("npm run build")                                   │   │
│  │    └─> Verify code compiles successfully                             │   │
│  │                                                                       │   │
│  │  todo_write({ id: "1", status: "completed", ... })                   │   │
│  │    └─> Mark task as complete                                         │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
└────────────────────────────────┬────────────────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                            [RESPONSE]                                        │
│                                                                               │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │ Response Generation                                                   │   │
│  │                                                                       │   │
│  │  • Code references (for existing code)                                │   │
│  │    Format: ```startLine:endLine:filepath                             │   │
│  │                                                                       │   │
│  │  • Markdown code blocks (for new code)                                │   │
│  │    Format: ```typescript                                              │   │
│  │                                                                       │   │
│  │  • Clear explanations of changes                                      │   │
│  │  • No unnecessary summaries or apologies                              │   │
│  │  • Direct, actionable communication                                   │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                 │                                             │
│                                 ▼                                             │
│                         [USER RECEIVES RESPONSE]                             │
│                                                                               │
│  • Modified code with error handling                                         │
│  • Explanation of changes made                                               │
│  • References to relevant code sections                                      │
│  • Next steps or follow-up if needed                                         │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Key Architecture Components

### 1. System Context Layers
- **System Instructions**: Core behavior guidelines
- **Workspace Rules**: Project-specific conventions
- **Memories**: Persistent context from previous interactions
- **Codebase Context**: Current state (files, git, edits)

### 2. Composer Model
- **Highest-level reasoning model** (Claude Sonnet 4.5 / GPT-4)
- Performs task analysis and planning
- Creates execution strategy
- Coordinates agent orchestration

### 3. Agent Types
- **Planner Agent**: Creates task lists, determines sequence
- **Implementation Agent**: Executes code changes
- **Search & Discovery Agent**: Finds relevant code
- **Validation Agent**: Checks for errors, validates changes
- **Terminal/Execution Agent**: Runs commands, tests

### 4. Tool Categories
- **Exploration**: `codebase_search`, `grep`, `read_file`, `list_dir`
- **Modification**: `search_replace`, `write`, `delete_file`
- **Validation**: `read_lints`, `run_terminal_cmd`
- **Management**: `todo_write`, `update_memory`

### 5. Response Format
- **Code References**: For existing code (```startLine:endLine:filepath)
- **Code Blocks**: For new/proposed code (```language)
- **Direct Communication**: No apologies, summaries only when needed

## Flow Characteristics

1. **Sequential Processing**: Each phase builds on the previous
2. **Parallel Execution**: Multiple agents can work simultaneously
3. **Iterative Refinement**: Validation leads to corrections if needed
4. **Context Preservation**: System context flows through all phases
5. **Tool Orchestration**: Planner coordinates tool calls based on plan

## Debugging Insights

- **Task tracking**: `todo_write` shows task breakdown
- **Tool calls**: Each tool call is logged and traceable
- **Error handling**: Validation agent catches issues early
- **Context flow**: System context influences all decisions
- **Agent coordination**: Planner manages parallel agent execution





