# Content Validation Scripts

This directory contains scripts for validating and maintaining the React Dojo curriculum content.

## validate-content.ts

A comprehensive content validation script that checks enhanced lessons against quality standards defined in the [Content Depth Enhancement spec](../.kiro/specs/content-depth-enhancement/).

### Usage

**Validate all lessons:**
```bash
npm run validate-content
```

**Validate a specific stage:**
```bash
npm run validate-content -- foundations
npm run validate-content -- core
npm run validate-content -- intermediate
```

**Validate a specific lesson:**
```bash
npm run validate-content -- what-is-react
npm run validate-content -- useState
```

**Verbose mode (show warnings):**
```bash
npm run validate-content -- what-is-react --verbose
npm run validate-content -- -v
```

**Multiple filters:**
```bash
npm run validate-content -- foundations core
npm run validate-content -- what-is-react why-react
```

### What It Validates

The script implements all 8 correctness properties from the design document:

#### Property 1: Minimum Content Depth Invariant
- Overview: ≥3 paragraphs, ≥50 words each
- Internals: ≥3 paragraphs, ≥50 words each
- Examples: ≥3 code examples
- Mistakes: ≥3 common mistakes documented
- Best Practices: ≥5 practices, ≥20 words each
- Real World: ≥4 scenarios, ≥30 words each
- Performance: Non-empty, ≥50 words
- Interview Questions: ≥5 questions with ≥50 word answers
- Insights: ≥4 insights, ≥30 words each

#### Property 2: Example Progression Ordering
- Verifies code examples increase in complexity (measured by lines of code)

#### Property 3: Walkthrough Completeness
- Ensures each code example has a walkthrough with ≥3 steps

#### Property 4: Mistake Comparison Structure
- Verifies mistakes include wrong/right code or detailed explanation (≥100 words)

#### Property 5: Technical Accuracy
- Attempts to parse and validate TypeScript/JavaScript code snippets

#### Property 6: Content Length Proportionality
- Warns if total content is <1200 words for simple concepts

#### Property 7: Cross-Reference Consistency
- Validates prerequisite and related lesson IDs reference valid lessons

#### Property 8: Rendering Stability
- Checks for required fields and proper structure

### Output Format

The script produces colored terminal output with:
- ✓ Green checkmark for passing lessons
- ✗ Red X for failing lessons
- Detailed error messages with field names and expected/actual values
- Warning messages in verbose mode
- Summary statistics at the end

### Exit Codes

- `0`: All lessons passed validation
- `1`: One or more lessons failed validation

### Example Output

```
React Dojo Content Validation

Validating lesson: What Is React?

✗ What Is React? (what-is-react)
  ERROR [overview[0]]: Paragraph 1 is too short (41 words, expected at least 50) [expected: 50, actual: 41]
  ERROR [examples]: Must include at least 3 code examples [expected: 3, actual: 2]
  ERROR [mistakes]: Must document at least 3 common mistakes [expected: 3, actual: 2]
  
═══════════════════════════════════════
         VALIDATION SUMMARY
═══════════════════════════════════════

Total lessons validated: 1
Passed: 0 | Failed: 1
Total errors: 23
Total warnings: 1

0% of lessons meet quality standards
1 lesson needs improvement
```

### Integration with CI/CD

This script can be integrated into pre-commit hooks or CI pipelines to enforce content quality standards:

```bash
# In .git/hooks/pre-commit or CI config
npm run validate-content
if [ $? -ne 0 ]; then
  echo "Content validation failed. Please fix errors before committing."
  exit 1
fi
```

### Requirements Mapping

This script validates:
- **Requirements 1.1-1.5**: Comprehensive Conceptual Explanation
- **Requirements 2.1-2.5**: Multiple Practical Code Examples
- **Requirements 3.1-3.5**: Real-World Application Context
- **Requirements 4.1-4.5**: Common Mistakes and Misconceptions
- **Requirements 5.1-5.5**: Best Practices and Industry Standards
- **Requirements 6.1-6.5**: Under-the-Hood Technical Explanation
- **Requirements 7.1-7.5**: Interview Preparation Quality
- **Requirements 8.1-8.5**: Content Length Appropriateness
- **Requirements 9.1-9.5**: Progressive Complexity Across Examples
- **Requirements 11.1-11.5**: Technical Accuracy and Precision
- **Requirements 12.1-12.5**: Consistent Quality Across All Lessons

### Development

The script is written in TypeScript and runs via `tsx`. It imports curriculum data directly from `src/curriculum/` and validates the in-memory lesson structures.

To modify validation rules, edit the validation functions in `validate-content.ts`:
- `validateOverview()`
- `validateInternals()`
- `validateExamples()`
- `validateMistakes()`
- `validateBestPractices()`
- `validateRealWorld()`
- `validatePerformance()`
- `validateInterviewQuestions()`
- `validateInsights()`
- `validateCodeCompilation()`
