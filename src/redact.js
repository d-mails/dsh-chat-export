/**
 * Local redaction for exported transcripts.
 *
 * Runs on the host before rendering, so Markdown, HTML and PDF all get the
 * same treatment. Replacement is type-labelled (`[API_KEY]`, `[PATH]`, ...);
 * the conversation on disk is never modified.
 */

const RULES = [
  {
    type: 'PRIVATE_KEY',
    re: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/gu,
  },
  {
    type: 'API_KEY',
    re: /\b(?:sk-[A-Za-z0-9_-]{12,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|xox[baprs]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16})\b/gu,
  },
  {
    type: 'API_KEY',
    re: /\bBearer\s+[A-Za-z0-9._~+/-]{8,}=*/gu,
  },
  {
    type: 'API_KEY',
    re: /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/gu,
  },
  {
    type: 'PASSWORD',
    re: /(["']?(?:password|passwd|pwd|secret|api[_-]?key|access[_-]?token)["']?\s*[:=]\s*["']?)([^\s"',;}]{3,})/giu,
    replacer: (_match, prefix) => `${prefix}[PASSWORD]`,
  },
  {
    type: 'PATH',
    re: /(^|[\s("'`])([A-Za-z]:\\[^\s"'<>|]+)/gu,
    replacer: (_match, prefix) => `${prefix}[PATH]`,
  },
  {
    type: 'PATH',
    re: /(^|[\s("'`])(\/(?:home|Users|root|mnt|var|opt|etc|tmp)\/[^\s"'<>|]+)/gu,
    replacer: (_match, prefix) => `${prefix}[PATH]`,
  },
  {
    type: 'EMAIL',
    re: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/gu,
  },
  {
    type: 'PHONE',
    re: /\b1[3-9]\d{9}\b/gu,
  },
  {
    type: 'PHONE',
    re: /(^|[^\d])(\+\d{1,3}[\s-]?\d{6,14})(?!\d)/gu,
    replacer: (_match, prefix) => `${prefix}[PHONE]`,
  },
  {
    type: 'IP',
    re: /\b(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\b/gu,
  },
];

/**
 * Replace sensitive substrings with type labels.
 * @param {string} value
 * @param {Record<string, number>|null} [counts] optional per-type counters
 * @returns {string}
 */
export function redactText(value, counts = null) {
  if (typeof value !== 'string' || value === '') return value;
  let text = value;
  for (const rule of RULES) {
    text = text.replace(rule.re, (...args) => {
      if (counts !== null) counts[rule.type] = (counts[rule.type] ?? 0) + 1;
      const match = args[0];
      return typeof rule.replacer === 'function' ? rule.replacer(...args) : `[${rule.type}]`;
    });
  }
  return text;
}

/**
 * Redact every user-visible string of the extracted entries.
 * @param {object[]} entries
 * @param {Record<string, number>|null} [counts]
 * @returns {object[]}
 */
export function redactEntries(entries, counts = null) {
  if (!Array.isArray(entries)) return entries;
  return entries.map((entry) => {
    const next = { ...entry };
    if (Array.isArray(entry.humans)) next.humans = entry.humans.map((text) => redactText(text, counts));
    if (typeof entry.assistant === 'string') next.assistant = redactText(entry.assistant, counts);
    if (Array.isArray(entry.assistantSteps)) next.assistantSteps = entry.assistantSteps.map((text) => redactText(text, counts));
    if (typeof entry.reasoning === 'string') next.reasoning = redactText(entry.reasoning, counts);
    if (Array.isArray(entry.tools)) {
      next.tools = entry.tools.map((tool) => ({
        ...tool,
        arguments: typeof tool.arguments === 'string' ? redactText(tool.arguments, counts) : tool.arguments,
        result: typeof tool.result === 'string' ? redactText(tool.result, counts) : tool.result,
      }));
    }
    return next;
  });
}
