# Fix Git Issues

## Overview

Help resolve Git problems and conflicts with step-by-step commands and explanations. Provide safe, tested solutions for common Git operations.

## Context

- Use Git best practices aligned with ProjectPilot's workflow
- Follow Conventional Commits specification (see `git-conventional.mdc`)
- Ensure solutions preserve work and maintain repository integrity
- Provide explanations for each command

## Steps

1. **Merge Conflicts**
   - Analyze conflicting changes and their context
   - Identify which changes should be kept
   - Provide resolution strategies for different conflict types
   - Suggest the best approach to preserve important changes
   - Generate resolved code maintaining functionality

2. **Branch Management**
   - Help with branch cleanup and organization
   - Suggest rebasing vs merging strategies
   - Assist with cherry-picking specific commits
   - Guide through complex branch operations
   - Ensure proper branch naming conventions

3. **Commit History**
   - Help with commit message improvements (Conventional Commits)
   - Assist with squashing and organizing commits
   - Guide through interactive rebase operations
   - Fix commit authorship and metadata
   - Ensure commit history is clean and meaningful

4. **Repository Issues**
   - Help recover from detached HEAD state
   - Assist with undoing commits and changes
   - Guide through stash management
   - Resolve submodule and remote issues
   - Fix corrupted repository state

## Common Git Operations

### Resolving Merge Conflicts
```bash
# 1. Identify conflicts
git status

# 2. Open conflicted files and resolve manually
# Look for <<<<<<< HEAD markers

# 3. After resolving, stage the files
git add <resolved-file>

# 4. Complete the merge
git commit
```

### Interactive Rebase
```bash
# Rebase last 3 commits
git rebase -i HEAD~3

# Options:
# - pick: use commit as-is
# - reword: change commit message
# - squash: combine with previous commit
# - fixup: like squash but discard message
```

### Undoing Changes
```bash
# Undo uncommitted changes in working directory
git restore <file>

# Undo staged changes
git restore --staged <file>

# Undo last commit (keep changes)
git reset --soft HEAD~1

# Undo last commit (discard changes)
git reset --hard HEAD~1
```

### Stash Management
```bash
# Save current changes
git stash

# List stashes
git stash list

# Apply most recent stash
git stash apply

# Apply and remove stash
git stash pop

# Drop a stash
git stash drop stash@{0}
```

## Fix Git Issues Checklist

- [ ] Problem identified and analyzed
- [ ] Git commands provided with explanations
- [ ] Resolution strategy validated
- [ ] Safety measures explained (backup, branch creation)
- [ ] Changes tested and verified
- [ ] Repository state clean and functional
- [ ] Commit messages follow Conventional Commits
- [ ] Branch names follow project conventions

## Output

Provide:
1. **Problem Analysis**: What the issue is and why it occurred
2. **Solution Steps**: Step-by-step commands with explanations
3. **Safety Notes**: Warnings about destructive operations
4. **Verification**: How to verify the fix worked
5. **Prevention**: How to avoid similar issues in the future