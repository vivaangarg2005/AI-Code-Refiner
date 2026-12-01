/**
 * Client-side Zero-Token Static Pre-Analyzer & Language Detector.
 * Runs in O(n) time before LLM inference to provide instant telemetry.
 */

export function detectLanguage(code) {
  const src = (code || '').trim();
  if (!src) return 'auto';

  if (/\b#include\s*<|std::|cout\s*<<|cin\s*>>|int\s+main\s*\(/.test(src)) return 'cpp';
  if (/\bfn\s+\w+\s*\(|println!\s*\(|let\s+mut\s+|impl\s+\w+/.test(src)) return 'rust';
  if (/\bpackage\s+main\b|\bfunc\s+\w+\s*\(|fmt\.Print|:=/.test(src)) return 'go';
  if (/\bpublic\s+class\b|System\.out\.print|\bpublic\s+static\s+void\s+main\b/.test(src)) return 'java';
  if (/\b(interface|type)\s+\w+\s*[={]|:\s*(string|number|boolean|void|Promise<)\b/.test(src)) return 'typescript';
  if (/\bdef\s+\w+\s*\(.*\)\s*:|\belif\b|\bimport\s+\w+|print\s*\(/.test(src) && !/[;{}]/.test(src.split('\n')[0])) return 'python';
  if (/\b(SELECT|INSERT\s+INTO|UPDATE|DELETE\s+FROM|CREATE\s+TABLE)\b/i.test(src)) return 'sql';
  if (/\b(const|let|var|function|async|await|=>|console\.log|document\.)\b/.test(src)) return 'javascript';
  if (/<\/?[a-z][\s\S]*>/i.test(src)) return 'html';
  if (/\bdef\s+\w+\s*\(/.test(src)) return 'python';

  return 'javascript';
}

export function analyzeCodeLocally(code) {
  const src = code || '';
  if (!src.trim()) {
    return {
      language: 'auto',
      totalLines: 0,
      loc: 0,
      cyclomaticComplexity: 0,
      maxNesting: 0,
      healthScore: 100,
      warnings: [],
    };
  }

  const language = detectLanguage(src);
  const rawLines = src.split('\n');
  const totalLines = rawLines.length;
  const nonEmptyLines = rawLines.filter((l) => l.trim().length > 0);
  const loc = nonEmptyLines.filter((l) => !/^\s*(\/\/|#|\/\*|\*)/.test(l)).length;

  // Cyclomatic complexity estimate: 1 + branching decision points
  const branchMatches = src.match(/\b(if|else\s+if|elif|for|while|case|catch|except)\b|&&|\|\||\?/g);
  const cyclomaticComplexity = 1 + (branchMatches ? branchMatches.length : 0);

  // Nesting depth estimate (brace-based or indentation-based for Python)
  let maxNesting = 0;
  if (language === 'python') {
    for (const line of nonEmptyLines) {
      const indent = line.search(/\S/);
      if (indent > 0) {
        maxNesting = Math.max(maxNesting, Math.floor(indent / 4) || Math.floor(indent / 2));
      }
    }
  } else {
    let depth = 0;
    for (const ch of src) {
      if (ch === '{') {
        depth += 1;
        maxNesting = Math.max(maxNesting, depth);
      } else if (ch === '}') {
        depth = Math.max(0, depth - 1);
      }
    }
  }

  // Static security & anti-pattern rules
  const warnings = [];
  const rules = [
    {
      regex: /(api_key|apikey|secret|password|passwd|access_token)\s*[:=]\s*['"`][^'"`\n]{4,}['"`]/i,
      severity: 'high',
      message: 'Possible hardcoded credential or API secret detected',
    },
    {
      regex: /\b(eval|exec)\s*\(|new\s+Function\s*\(/,
      severity: 'high',
      message: 'Dynamic code execution (eval/exec) poses RCE/injection risk',
    },
    {
      regex: /\.innerHTML\s*=|dangerouslySetInnerHTML|document\.write\s*\(/,
      severity: 'high',
      message: 'Potential DOM XSS sink (innerHTML / document.write)',
    },
    {
      regex: /(SELECT|INSERT|UPDATE|DELETE)\b[^;\n]*(\+|\$\{|f["']|\.format\()/i,
      severity: 'high',
      message: 'Potential SQL injection via string concatenation/interpolation',
    },
    {
      regex: /\b(gets|strcpy|strcat|sprintf)\s*\(/,
      severity: 'high',
      message: 'Unsafe C/C++ buffer function (risk of buffer overflow)',
    },
    {
      regex: /os\.system\s*\(|subprocess\.\w+\([^)]*shell\s*=\s*True/,
      severity: 'high',
      message: 'Unsafe OS shell execution (command injection risk)',
    },
    {
      regex: /catch\s*\([^)]*\)\s*\{\s*\}/,
      severity: 'medium',
      message: 'Empty catch block silently swallows errors',
    },
    {
      regex: /\bvar\s+\w+\s*=/,
      severity: 'low',
      message: 'Legacy "var" declaration detected; prefer const/let',
    },
  ];

  rawLines.forEach((lineText, idx) => {
    for (const rule of rules) {
      if (rule.regex.test(lineText)) {
        warnings.push({
          severity: rule.severity,
          message: rule.message,
          line: idx + 1,
        });
      }
    }
  });

  // Compute health score (0-100)
  let score = 100;
  for (const w of warnings) {
    if (w.severity === 'high') score -= 18;
    else if (w.severity === 'medium') score -= 10;
    else score -= 4;
  }
  if (cyclomaticComplexity > 10) score -= Math.min(20, (cyclomaticComplexity - 10) * 2);
  if (maxNesting > 3) score -= Math.min(15, (maxNesting - 3) * 4);
  const healthScore = Math.max(15, Math.min(100, score));

  return {
    language,
    totalLines,
    loc,
    cyclomaticComplexity,
    maxNesting,
    healthScore,
    warnings,
  };
}

/**
 * Extracts the primary refactored/fixed/converted code block from AI markdown output.
 */
export function extractPrimaryCodeBlock(markdown) {
  if (!markdown) return null;

  // Prefer a code block under a known heading (Refactored / Fixed / Optimized / Converted)
  const headingMatch = markdown.match(
    /###?\s*(?:Refactored Code|Fixed Code|Optimized Code|Converted Code[^\n]*)[\s\S]*?```[\w+-]*\n([\s\S]*?)```/i
  );
  if (headingMatch && headingMatch[1]) {
    return headingMatch[1].trimEnd();
  }

  // Fallback: pick the largest fenced code block in the response
  const blocks = [...markdown.matchAll(/```[\w+-]*\n([\s\S]*?)```/g)];
  if (blocks.length === 0) return null;

  let best = blocks[blocks.length - 1][1];
  for (const b of blocks) {
    if (b[1].length > best.length) {
      best = b[1];
    }
  }
  return best.trimEnd();
}
