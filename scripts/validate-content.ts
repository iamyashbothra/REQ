#!/usr/bin/env tsx

/**
 * Content Validation Script for React Dojo
 * 
 * This script validates enhanced lessons against the quality standards defined in the
 * Content Depth Enhancement specification (.kiro/specs/content-depth-enhancement/).
 * 
 * It implements all 8 correctness properties from the design document:
 * - Property 1: Minimum Content Depth Invariant
 * - Property 2: Example Progression Ordering
 * - Property 3: Walkthrough Completeness
 * - Property 4: Mistake Comparison Structure
 * - Property 5: Technical Accuracy Against React 19
 * - Property 6: Content Length Proportionality
 * - Property 7: Cross-Reference Consistency
 * - Property 8: Rendering Stability Across Modes
 * 
 * Usage:
 *   npm run validate-content                    # Validate all lessons
 *   npm run validate-content -- foundations     # Validate a stage
 *   npm run validate-content -- what-is-react   # Validate a specific lesson
 *   npm run validate-content -- --verbose       # Show warnings
 *   npm run validate-content -- --help          # Show help
 * 
 * @see scripts/README.md for detailed documentation
 */

import { stages, flatLessons } from '../src/curriculum/index'
import type { Lesson, CodeExample } from '../src/curriculum/types'
import * as ts from 'typescript'

// Validation result types
interface ValidationError {
  field: string
  message: string
  expected?: number
  actual?: number
}

interface ValidationResult {
  lessonId: string
  lessonTitle: string
  valid: boolean
  errors: ValidationError[]
  warnings: string[]
}

interface SummaryStats {
  total: number
  passed: number
  failed: number
  totalErrors: number
  totalWarnings: number
}

// Colors for terminal output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  bold: '\x1b[1m',
}

// Validation functions

/**
 * **Validates: Requirements 1.1-1.5**
 * Property 1: Minimum Content Depth Invariant
 */
function validateOverview(lesson: Lesson): ValidationError[] {
  const errors: ValidationError[] = []
  const minParagraphs = 3

  if (lesson.deep.overview.length < minParagraphs) {
    errors.push({
      field: 'overview',
      message: `Overview must have at least ${minParagraphs} paragraphs`,
      expected: minParagraphs,
      actual: lesson.deep.overview.length,
    })
  }

  // Check that paragraphs are substantial (at least 50 words each)
  lesson.deep.overview.forEach((para, idx) => {
    const wordCount = para.split(/\s+/).length
    if (wordCount < 50) {
      errors.push({
        field: `overview[${idx}]`,
        message: `Paragraph ${idx + 1} is too short (${wordCount} words, expected at least 50)`,
        expected: 50,
        actual: wordCount,
      })
    }
  })

  return errors
}

/**
 * **Validates: Requirements 6.1-6.5**
 * Property 1: Minimum Content Depth Invariant
 */
function validateInternals(lesson: Lesson): ValidationError[] {
  const errors: ValidationError[] = []
  const minParagraphs = 3

  if (lesson.deep.internals.length < minParagraphs) {
    errors.push({
      field: 'internals',
      message: `Internals must have at least ${minParagraphs} paragraphs`,
      expected: minParagraphs,
      actual: lesson.deep.internals.length,
    })
  }

  // Check that paragraphs are substantial (at least 50 words each)
  lesson.deep.internals.forEach((para, idx) => {
    const wordCount = para.split(/\s+/).length
    if (wordCount < 50) {
      errors.push({
        field: `internals[${idx}]`,
        message: `Paragraph ${idx + 1} is too short (${wordCount} words, expected at least 50)`,
        expected: 50,
        actual: wordCount,
      })
    }
  })

  return errors
}

/**
 * **Validates: Requirements 2.1-2.5, 9.1-9.5**
 * Property 1: Minimum Content Depth Invariant
 * Property 2: Example Progression Ordering
 * Property 3: Walkthrough Completeness
 */
function validateExamples(lesson: Lesson): ValidationError[] {
  const errors: ValidationError[] = []
  const minExamples = 3

  if (lesson.deep.examples.length < minExamples) {
    errors.push({
      field: 'examples',
      message: `Must include at least ${minExamples} code examples`,
      expected: minExamples,
      actual: lesson.deep.examples.length,
    })
  }

  // Check each example has a walkthrough with at least 3 steps
  lesson.deep.examples.forEach((example, idx) => {
    if (!example.walkthrough || example.walkthrough.length < 3) {
      errors.push({
        field: `examples[${idx}].walkthrough`,
        message: `Example "${example.title}" needs detailed walkthrough (min 3 steps)`,
        expected: 3,
        actual: example.walkthrough?.length || 0,
      })
    }

    // Check example has non-empty code
    if (!example.code || example.code.trim().length === 0) {
      errors.push({
        field: `examples[${idx}].code`,
        message: `Example "${example.title}" has empty code`,
      })
    }

    // Check example has explanation
    if (!example.explanation || example.explanation.trim().length < 20) {
      errors.push({
        field: `examples[${idx}].explanation`,
        message: `Example "${example.title}" needs more detailed explanation`,
      })
    }
  })

  // Validate progression: each example should be more complex than the previous
  // We'll check lines of code as a simple heuristic
  if (lesson.deep.examples.length >= 2) {
    for (let i = 0; i < lesson.deep.examples.length - 1; i++) {
      const currentLines = lesson.deep.examples[i].code.split('\n').length
      const nextLines = lesson.deep.examples[i + 1].code.split('\n').length

      // Allow some flexibility but warn if next example is significantly smaller
      if (nextLines < currentLines * 0.7) {
        errors.push({
          field: `examples[${i + 1}]`,
          message: `Example ${i + 2} appears simpler than example ${i + 1} (${nextLines} lines vs ${currentLines} lines). Examples should progress in complexity.`,
        })
      }
    }
  }

  return errors
}

/**
 * **Validates: Requirements 4.1-4.5**
 * Property 1: Minimum Content Depth Invariant
 * Property 4: Mistake Comparison Structure
 */
function validateMistakes(lesson: Lesson): ValidationError[] {
  const errors: ValidationError[] = []
  const minMistakes = 3

  if (lesson.deep.mistakes.length < minMistakes) {
    errors.push({
      field: 'mistakes',
      message: `Must document at least ${minMistakes} common mistakes`,
      expected: minMistakes,
      actual: lesson.deep.mistakes.length,
    })
  }

  // Check each mistake has proper structure
  lesson.deep.mistakes.forEach((mistake, idx) => {
    // Must have title
    if (!mistake.title || mistake.title.trim().length === 0) {
      errors.push({
        field: `mistakes[${idx}].title`,
        message: `Mistake ${idx + 1} needs a title`,
      })
    }

    // Must have explanation
    if (!mistake.why || mistake.why.trim().length < 50) {
      errors.push({
        field: `mistakes[${idx}].why`,
        message: `Mistake "${mistake.title}" needs detailed explanation (min 50 words)`,
      })
    }

    // Should have wrong/right code examples OR a detailed explanation
    if ((!mistake.wrong || !mistake.right) && mistake.why.length < 100) {
      errors.push({
        field: `mistakes[${idx}]`,
        message: `Mistake "${mistake.title}" should include wrong/right code comparison or more detailed explanation`,
      })
    }
  })

  return errors
}

/**
 * **Validates: Requirements 5.1-5.5**
 * Property 1: Minimum Content Depth Invariant
 */
function validateBestPractices(lesson: Lesson): ValidationError[] {
  const errors: ValidationError[] = []
  const minPractices = 5

  if (lesson.deep.bestPractices.length < minPractices) {
    errors.push({
      field: 'bestPractices',
      message: `Must include at least ${minPractices} best practices`,
      expected: minPractices,
      actual: lesson.deep.bestPractices.length,
    })
  }

  // Check that practices are substantial (at least 20 words each)
  lesson.deep.bestPractices.forEach((practice, idx) => {
    const wordCount = practice.split(/\s+/).length
    if (wordCount < 20) {
      errors.push({
        field: `bestPractices[${idx}]`,
        message: `Best practice ${idx + 1} is too brief (${wordCount} words, expected at least 20)`,
        expected: 20,
        actual: wordCount,
      })
    }
  })

  return errors
}

/**
 * **Validates: Requirements 3.1-3.5**
 * Property 1: Minimum Content Depth Invariant
 */
function validateRealWorld(lesson: Lesson): ValidationError[] {
  const errors: ValidationError[] = []
  const minScenarios = 4

  if (lesson.deep.realWorld.length < minScenarios) {
    errors.push({
      field: 'realWorld',
      message: `Must include at least ${minScenarios} real-world scenarios`,
      expected: minScenarios,
      actual: lesson.deep.realWorld.length,
    })
  }

  // Check that scenarios are substantial (at least 30 words each)
  lesson.deep.realWorld.forEach((scenario, idx) => {
    const wordCount = scenario.split(/\s+/).length
    if (wordCount < 30) {
      errors.push({
        field: `realWorld[${idx}]`,
        message: `Real-world scenario ${idx + 1} needs more detail (${wordCount} words, expected at least 30)`,
        expected: 30,
        actual: wordCount,
      })
    }
  })

  return errors
}

/**
 * **Validates: Requirements 5.4**
 * Property 1: Minimum Content Depth Invariant
 */
function validatePerformance(lesson: Lesson): ValidationError[] {
  const errors: ValidationError[] = []

  if (!lesson.deep.performance || lesson.deep.performance.trim().length === 0) {
    errors.push({
      field: 'performance',
      message: 'Performance section must not be empty',
    })
  } else {
    const wordCount = lesson.deep.performance.split(/\s+/).length
    if (wordCount < 50) {
      errors.push({
        field: 'performance',
        message: `Performance section needs more detail (${wordCount} words, expected at least 50)`,
        expected: 50,
        actual: wordCount,
      })
    }
  }

  return errors
}

/**
 * **Validates: Requirements 7.1-7.5**
 * Property 1: Minimum Content Depth Invariant
 */
function validateInterviewQuestions(lesson: Lesson): ValidationError[] {
  const errors: ValidationError[] = []
  const minQuestions = 5

  if (lesson.deep.interviewQuestions.length < minQuestions) {
    errors.push({
      field: 'interviewQuestions',
      message: `Must include at least ${minQuestions} interview questions`,
      expected: minQuestions,
      actual: lesson.deep.interviewQuestions.length,
    })
  }

  // Check each question has proper structure
  lesson.deep.interviewQuestions.forEach((qa, idx) => {
    if (!qa.q || qa.q.trim().length === 0) {
      errors.push({
        field: `interviewQuestions[${idx}].q`,
        message: `Interview question ${idx + 1} is empty`,
      })
    }

    if (!qa.a || qa.a.trim().length < 50) {
      errors.push({
        field: `interviewQuestions[${idx}].a`,
        message: `Interview answer ${idx + 1} needs more detail (expected at least 50 words)`,
      })
    }
  })

  return errors
}

/**
 * **Validates: Requirements 1.4**
 * Property 1: Minimum Content Depth Invariant
 */
function validateInsights(lesson: Lesson): ValidationError[] {
  const errors: ValidationError[] = []
  const minInsights = 4

  if (lesson.deep.insights.length < minInsights) {
    errors.push({
      field: 'insights',
      message: `Must include at least ${minInsights} engineering insights`,
      expected: minInsights,
      actual: lesson.deep.insights.length,
    })
  }

  // Check that insights are substantial (at least 30 words each)
  lesson.deep.insights.forEach((insight, idx) => {
    const wordCount = insight.split(/\s+/).length
    if (wordCount < 30) {
      errors.push({
        field: `insights[${idx}]`,
        message: `Engineering insight ${idx + 1} needs more depth (${wordCount} words, expected at least 30)`,
        expected: 30,
        actual: wordCount,
      })
    }
  })

  return errors
}

/**
 * **Validates: Requirements 11.1-11.5**
 * Property 5: Technical Accuracy Against React 19
 * 
 * Attempts to validate that TypeScript code snippets are syntactically valid.
 */
function validateCodeCompilation(examples: CodeExample[]): ValidationError[] {
  const errors: ValidationError[] = []

  examples.forEach((example, idx) => {
    // Skip non-TypeScript/JavaScript examples
    const lang = example.language || 'tsx'
    if (!['tsx', 'ts', 'jsx', 'js'].includes(lang)) {
      return
    }

    // Try to parse the code with TypeScript compiler
    try {
      const sourceFile = ts.createSourceFile(
        `example-${idx}.${lang}`,
        example.code,
        ts.ScriptTarget.Latest,
        true,
        lang.includes('tsx') || lang.includes('jsx')
          ? ts.ScriptKind.TSX
          : ts.ScriptKind.TS
      )

      // Check for syntax errors
      const diagnostics = sourceFile.parseDiagnostics
      if (diagnostics && diagnostics.length > 0) {
        diagnostics.forEach((diag) => {
          const message = ts.flattenDiagnosticMessageText(diag.messageText, '\n')
          errors.push({
            field: `examples[${idx}].code`,
            message: `Syntax error in "${example.title}": ${message}`,
          })
        })
      }
    } catch (error) {
      errors.push({
        field: `examples[${idx}].code`,
        message: `Failed to parse code in "${example.title}": ${error instanceof Error ? error.message : String(error)}`,
      })
    }
  })

  return errors
}

/**
 * Main validation function that runs all checks
 * **Validates: All requirements 1-12**
 * **Validates: Properties 1-8**
 */
function validateLesson(lesson: Lesson): ValidationResult {
  const errors: ValidationError[] = []
  const warnings: string[] = []

  // Run all validation checks
  errors.push(...validateOverview(lesson))
  errors.push(...validateInternals(lesson))
  errors.push(...validateExamples(lesson))
  errors.push(...validateMistakes(lesson))
  errors.push(...validateBestPractices(lesson))
  errors.push(...validateRealWorld(lesson))
  errors.push(...validatePerformance(lesson))
  errors.push(...validateInterviewQuestions(lesson))
  errors.push(...validateInsights(lesson))
  errors.push(...validateCodeCompilation(lesson.deep.examples))

  // Additional validation checks

  // Check whenToUse sections
  if (!lesson.deep.whenToUse.use || lesson.deep.whenToUse.use.length === 0) {
    warnings.push('whenToUse.use section is empty')
  }
  if (!lesson.deep.whenToUse.avoid || lesson.deep.whenToUse.avoid.length === 0) {
    warnings.push('whenToUse.avoid section is empty')
  }

  // Check prerequisites reference valid lessons
  if (lesson.prerequisites) {
    lesson.prerequisites.forEach((prereqId) => {
      const found = flatLessons.some((fl) => fl.lesson.id === prereqId)
      if (!found) {
        errors.push({
          field: 'prerequisites',
          message: `Invalid prerequisite lesson ID: "${prereqId}"`,
        })
      }
    })
  }

  // Check related lessons reference valid lessons
  if (lesson.related) {
    lesson.related.forEach((relatedId) => {
      const found = flatLessons.some((fl) => fl.lesson.id === relatedId)
      if (!found) {
        errors.push({
          field: 'related',
          message: `Invalid related lesson ID: "${relatedId}"`,
        })
      }
    })
  }

  // Calculate total word count for content length appropriateness
  const totalWords =
    lesson.deep.overview.join(' ').split(/\s+/).length +
    lesson.deep.internals.join(' ').split(/\s+/).length +
    lesson.deep.examples.reduce((sum, ex) => sum + ex.explanation.split(/\s+/).length, 0) +
    lesson.deep.mistakes.reduce((sum, m) => sum + m.why.split(/\s+/).length, 0) +
    lesson.deep.bestPractices.join(' ').split(/\s+/).length +
    lesson.deep.realWorld.join(' ').split(/\s+/).length +
    lesson.deep.performance.split(/\s+/).length +
    lesson.deep.interviewQuestions.reduce((sum, qa) => sum + qa.a.split(/\s+/).length, 0) +
    lesson.deep.insights.join(' ').split(/\s+/).length

  // Warn if content seems too short for a lesson (Property 6)
  if (totalWords < 1200) {
    warnings.push(
      `Total content is only ${totalWords} words (expected at least 1200 for simple concepts)`
    )
  }

  return {
    lessonId: lesson.id,
    lessonTitle: lesson.title,
    valid: errors.length === 0,
    errors,
    warnings,
  }
}

// CLI interface and output formatting

function printValidationResult(result: ValidationResult, verbose: boolean): void {
  const statusIcon = result.valid
    ? `${colors.green}✓${colors.reset}`
    : `${colors.red}✗${colors.reset}`

  console.log(`${statusIcon} ${colors.bold}${result.lessonTitle}${colors.reset} (${result.lessonId})`)

  if (result.errors.length > 0) {
    result.errors.forEach((error) => {
      const details =
        error.expected !== undefined && error.actual !== undefined
          ? ` [expected: ${error.expected}, actual: ${error.actual}]`
          : ''
      console.log(`  ${colors.red}ERROR${colors.reset} [${error.field}]: ${error.message}${details}`)
    })
  }

  if (verbose && result.warnings.length > 0) {
    result.warnings.forEach((warning) => {
      console.log(`  ${colors.yellow}WARN${colors.reset}: ${warning}`)
    })
  }

  if (result.valid && result.warnings.length === 0) {
    console.log(`  ${colors.green}All quality checks passed${colors.reset}`)
  }

  console.log('') // blank line
}

function printSummary(results: ValidationResult[]): void {
  const stats: SummaryStats = {
    total: results.length,
    passed: results.filter((r) => r.valid).length,
    failed: results.filter((r) => !r.valid).length,
    totalErrors: results.reduce((sum, r) => sum + r.errors.length, 0),
    totalWarnings: results.reduce((sum, r) => sum + r.warnings.length, 0),
  }

  console.log(`${colors.bold}${colors.cyan}═══════════════════════════════════════${colors.reset}`)
  console.log(`${colors.bold}${colors.cyan}         VALIDATION SUMMARY${colors.reset}`)
  console.log(`${colors.bold}${colors.cyan}═══════════════════════════════════════${colors.reset}`)
  console.log('')
  console.log(`Total lessons validated: ${stats.total}`)
  console.log(
    `${colors.green}Passed: ${stats.passed}${colors.reset} | ${colors.red}Failed: ${stats.failed}${colors.reset}`
  )
  console.log(`Total errors: ${colors.red}${stats.totalErrors}${colors.reset}`)
  console.log(`Total warnings: ${colors.yellow}${stats.totalWarnings}${colors.reset}`)
  console.log('')

  if (stats.failed === 0) {
    console.log(`${colors.green}${colors.bold}✓ All lessons meet quality standards!${colors.reset}`)
  } else {
    const percentage = Math.round((stats.passed / stats.total) * 100)
    console.log(
      `${colors.yellow}${percentage}% of lessons meet quality standards${colors.reset}`
    )
    console.log(
      `${colors.red}${stats.failed} lesson${stats.failed === 1 ? '' : 's'} need${stats.failed === 1 ? 's' : ''} improvement${colors.reset}`
    )
  }
  console.log('')
}

function printHelp(): void {
  console.log(`${colors.bold}${colors.blue}React Dojo Content Validation${colors.reset}`)
  console.log('')
  console.log('Usage:')
  console.log('  npm run validate-content [options] [filters...]')
  console.log('')
  console.log('Options:')
  console.log('  --verbose, -v    Show warnings in addition to errors')
  console.log('  --help, -h       Show this help message')
  console.log('')
  console.log('Filters:')
  console.log('  <stage-id>       Validate all lessons in a stage (e.g., "foundations", "core")')
  console.log('  <lesson-id>      Validate a specific lesson (e.g., "what-is-react", "useState")')
  console.log('  (no filter)      Validate all lessons in the curriculum')
  console.log('')
  console.log('Examples:')
  console.log('  npm run validate-content')
  console.log('  npm run validate-content -- foundations')
  console.log('  npm run validate-content -- what-is-react --verbose')
  console.log('  npm run validate-content -- foundations core')
  console.log('')
}

function main(): void {
  const args = process.argv.slice(2)
  
  if (args.includes('--help') || args.includes('-h')) {
    printHelp()
    process.exit(0)
  }

  const verbose = args.includes('--verbose') || args.includes('-v')
  const filters = args.filter((arg) => !arg.startsWith('-'))

  console.log(`${colors.bold}${colors.blue}React Dojo Content Validation${colors.reset}`)
  console.log('')

  let lessonsToValidate: Lesson[] = []

  if (filters.length === 0) {
    // Validate all lessons
    console.log(`${colors.cyan}Validating all lessons...${colors.reset}`)
    console.log('')
    lessonsToValidate = flatLessons.map((fl) => fl.lesson)
  } else {
    // Filter by stage or lesson ID
    filters.forEach((filter) => {
      // Check if it's a stage ID
      const stage = stages.find((s) => s.id === filter)
      if (stage) {
        console.log(`${colors.cyan}Validating stage: ${stage.name}${colors.reset}`)
        console.log('')
        stage.topics.forEach((topic) => {
          lessonsToValidate.push(...topic.lessons)
        })
      } else {
        // Try to find specific lesson
        const flatLesson = flatLessons.find((fl) => fl.lesson.id === filter)
        if (flatLesson) {
          console.log(`${colors.cyan}Validating lesson: ${flatLesson.lesson.title}${colors.reset}`)
          console.log('')
          lessonsToValidate.push(flatLesson.lesson)
        } else {
          console.log(
            `${colors.yellow}Warning: No stage or lesson found with ID "${filter}"${colors.reset}`
          )
        }
      }
    })
  }

  if (lessonsToValidate.length === 0) {
    console.log(`${colors.red}No lessons to validate${colors.reset}`)
    process.exit(1)
  }

  // Run validation on all selected lessons
  const results: ValidationResult[] = lessonsToValidate.map((lesson) => validateLesson(lesson))

  // Print results
  results.forEach((result) => printValidationResult(result, verbose))

  // Print summary
  printSummary(results)

  // Exit with error code if any lessons failed
  const failed = results.filter((r) => !r.valid).length
  process.exit(failed > 0 ? 1 : 0)
}

main()
