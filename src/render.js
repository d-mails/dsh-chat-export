/**
 * Render extracted conversation entries as Markdown or HTML.
 *
 * Message text is Markdown and preserved verbatim (Markdown output) or
 * converted to sanitized HTML (HTML output). A still-open fenced code block at
 * the end of one message is closed so it cannot swallow later sections.
 */

import { markdownToHtml, normalizeMarkdownMath } from './md-html.js';
import { MATH_STYLE } from './math.js';

const LABELS = {
  en: {
    fallbackTitle: 'DSH Conversation',
    human: 'Human',
    assistant: 'Assistant',
    thinking: 'Thinking',
    toolCall: 'Tool call',
    arguments: 'Arguments',
    result: 'Result',
    resultError: 'Result (error)',
    resultNotCaptured: 'Result: (not captured)',
    incompleteMarkdown: '> Response incomplete.',
    incompleteHtml: 'Response incomplete.',
    empty: 'No conversation content to export.',
    unparsed: '> _[Interactive component: content could not be parsed]_',
    interactiveTitle: (title) => `> _[Interactive component${title ? ': ' + title : ''}]_`,
    keyValue: (key, value) => `- **${key}**: ${value}`,
    stat: (label, value) => `- **${label}**: ${value}`,
    chartLabel: 'Label',
    chartValue: 'Value',
    htmlLang: 'en',
  },
  zh: {
    fallbackTitle: '\u0044\u0053\u0048 \u5bf9\u8bdd',
    human: '用户',
    assistant: '助手',
    thinking: '思考过程',
    toolCall: '工具调用',
    arguments: '参数',
    result: '结果',
    resultError: '结果（错误）',
    resultNotCaptured: '结果：（未捕获）',
    incompleteMarkdown: '> 回复未完成。',
    incompleteHtml: '回复未完成。',
    empty: '没有可导出的对话内容。',
    unparsed: '> _[交互组件：内容无法解析]_',
    interactiveTitle: (title) => `> _[交互组件${title ? '：' + title : ''}]_`,
    keyValue: (key, value) => `- **${key}**：${value}`,
    stat: (label, value) => `- **${label}**：${value}`,
    chartLabel: '\u6807\u7b7e',
    chartValue: '\u6570\u503c',
    htmlLang: 'zh-CN',
  },
};
function labelsFor(lang) {
  return LABELS[lang === 'zh' ? 'zh' : 'en'];
}

function openingFence(line) {
  const match = /^ {0,3}(`{3,}|~{3,})(.*)$/u.exec(line);
  if (match === null) return null;
  const run = match[1];
  if (run[0] === '`' && match[2].includes('`')) return null;
  return { character: run[0], length: run.length };
}

function closesFence(line, open) {
  const match = /^ {0,3}(`+|~+)[ \t]*$/u.exec(line);
  return match !== null && match[1][0] === open.character && match[1].length >= open.length;
}

export function protectMarkdownFences(message) {
  let open = null;
  for (const line of message.split(/\r?\n/u)) {
    if (open === null) open = openingFence(line);
    else if (closesFence(line, open)) open = null;
  }
  if (open === null) return message;
  const newline = message.endsWith('\n') ? '' : '\n';
  return `${message}${newline}${open.character.repeat(open.length)}`;
}

function fenceFor(text, language = '') {
  let longest = 0;
  for (const match of String(text).matchAll(/`+/gu)) longest = Math.max(longest, match[0].length);
  const fence = '`'.repeat(Math.max(3, longest + 1));
  return `${fence}${language}\n${text}\n${fence}`;
}

function escapeWrapperTags(markdown) {
  let open = null;
  return String(markdown).split(/\r?\n/u).map((line) => {
    if (open !== null) {
      if (closesFence(line, open)) open = null;
      return line;
    }
    const fence = openingFence(line);
    if (fence !== null) {
      open = fence;
      return line;
    }
    return line.replace(/<(?=\/?(?:details|summary)(?=[\s/>]))/giu, '&lt;');
  }).join('\n');
}

function roleSection(roleLabel, message, lang) {
  const readable = normalizeMarkdownMath(expandUiFences(message, lang)
    .replace(/!\[([^\]]*)\]\(attachment:[^)\s]+\)/gu, (match, alt) => (alt !== '' ? `[Image: ${alt}]` : '[Image]')));
  return `> **${roleLabel}**\n\n${protectMarkdownFences(readable)}`;
}

function mdCell(value) {
  return String(value === null || value === undefined ? '' : value)
    .replace(/\|/gu, '\\|')
    .replace(/\r?\n/gu, ' ');
}

function uiTable(columns, rows) {
  const head = `| ${columns.map(mdCell).join(' | ')} |`;
  const sep = `| ${columns.map(() => '---').join(' | ')} |`;
  const body = rows.map((row) => `| ${columns.map((_column, index) => mdCell(Array.isArray(row) ? row[index] : '')).join(' | ')} |`).join('\n');
  return body === '' ? `${head}\n${sep}` : `${head}\n${sep}\n${body}`;
}

function uiSpecToMarkdown(spec, lang) {
  if (spec === null || typeof spec !== 'object') return '';
  const L = labelsFor(lang);
  const out = [];
  if (typeof spec.title === 'string' && spec.title.trim() !== '') out.push(`**${spec.title.trim()}**`);
  const walk = (items) => {
    if (!Array.isArray(items)) return;
    for (const item of items) {
      if (item === null || typeof item !== 'object') continue;
      switch (item.type) {
        case 'table':
          if (Array.isArray(item.columns) && Array.isArray(item.rows)) out.push(uiTable(item.columns, item.rows));
          break;
        case 'chart':
          if (Array.isArray(item.data)) {
            out.push(uiTable(
              [L.chartLabel, L.chartValue],
              item.data.map((point) => [
                point?.label ?? point?.name ?? '',
                point?.value ?? '',
              ]),
            ));
          }
          break;
        case 'keyvalue':
          if (Array.isArray(item.pairs)) out.push(item.pairs.map((pair) => L.keyValue(mdCell(pair?.key), mdCell(pair?.value))).join('\n'));
          break;
        case 'list':
          if (Array.isArray(item.items)) out.push(item.items.map((entry) => `- ${mdCell(typeof entry === 'string' ? entry : (entry?.content ?? entry?.label ?? entry?.title ?? ''))}`).join('\n'));
          break;
        case 'steps':
          if (Array.isArray(item.steps)) out.push(item.steps.map((step, index) => `${index + 1}. ${mdCell(step?.title ?? step?.content ?? '')}`).join('\n'));
          break;
        case 'callout':
          if (typeof item.content === 'string' && item.content.trim() !== '') out.push(`> ${item.content.replace(/\r?\n/gu, '\n> ')}`);
          break;
        case 'text':
          if (typeof item.content === 'string' && item.content.trim() !== '') out.push(item.content);
          break;
        case 'divider':
          out.push(typeof item.label === 'string' && item.label.trim() !== '' ? `*${item.label.trim()}*` : '---');
          break;
        case 'stat':
          if (item.label !== undefined) out.push(L.stat(mdCell(item.label), mdCell(item.value)));
          break;
        case 'progress':
          if (item.label !== undefined) out.push(`- **${mdCell(item.label)}**: ${mdCell(item.value)}${typeof item.value === 'number' ? '%' : ''}`);
          break;
        case 'badge':
          if (typeof item.label === 'string' && item.label.trim() !== '') out.push(`\`${item.label.trim()}\``);
          break;
        case 'breadcrumb':
          if (Array.isArray(item.items)) out.push(item.items.map((entry) => mdCell(entry)).join(' / '));
          break;
        case 'timeline':
          if (Array.isArray(item.items)) {
            out.push(item.items.map((entry) => {
              const time = entry?.time ? ` (${mdCell(entry.time)})` : '';
              return `- **${mdCell(entry?.title ?? '')}**${time}${entry?.desc ? `: ${mdCell(entry.desc)}` : ''}`;
            }).join('\n'));
          }
          break;
        case 'diff':
          if (Array.isArray(item.diffs)) {
            out.push(item.diffs.map((diff) => `**${mdCell(diff?.path ?? '')}**\n\n${fenceFor(diff?.oldText ?? '', 'diff')}\n\n${fenceFor(diff?.newText ?? '', 'diff')}`).join('\n\n'));
          }
          break;
        case 'json':
          out.push(fenceFor(JSON.stringify(item.value ?? null, null, 2), 'json'));
          break;
        case 'code':
          if (typeof item.code === 'string') out.push(fenceFor(item.code, typeof item.lang === 'string' ? item.lang : ''));
          break;
        case 'image':
          out.push(`[Image: ${mdCell(item.alt ?? item.src ?? '')}]`);
          break;
        case 'image-group':
          if (Array.isArray(item.items)) out.push(item.items.map((image) => `- [Image: ${mdCell(image?.alt ?? image?.src ?? '')}]`).join('\n'));
          break;
        case 'compare':
          out.push([
            item.title ? `**${mdCell(item.title)}**` : '',
            `- Before: ${mdCell(item.before?.label ?? item.before?.src ?? '')}`,
            `- After: ${mdCell(item.after?.label ?? item.after?.src ?? '')}`,
          ].filter(Boolean).join('\n'));
          break;
        case 'file-tree': {
          const renderTree = (nodes, depth = 0) => (Array.isArray(nodes) ? nodes : []).flatMap((node) => [
            `${'  '.repeat(depth)}- ${mdCell(node?.name ?? '')}`,
            ...renderTree(node?.children, depth + 1),
          ]);
          if (Array.isArray(item.items)) out.push(renderTree(item.items).join('\n'));
          break;
        }
        case 'hero':
          out.push([
            item.title ? `**${mdCell(item.title)}**` : '',
            item.subtitle,
            item.label ? `- **${mdCell(item.label)}**: ${mdCell(item.value)}` : '',
          ].filter(Boolean).join('\n\n'));
          break;
        case 'card':
        case 'row':
        case 'col':
        case 'grid':
        case 'carousel':
          if (typeof item.title === 'string' && item.title.trim() !== '') out.push(`**${item.title.trim()}**`);
          walk(item.items);
          break;
        case 'tabs':
          if (Array.isArray(item.tabs)) {
            for (const tab of item.tabs) {
              if (typeof tab?.label === 'string' && tab.label.trim() !== '') out.push(`**${tab.label.trim()}**`);
              walk(tab?.items);
            }
          }
          break;
        case 'accordion':
          if (Array.isArray(item.items)) {
            for (const section of item.items) {
              if (typeof section?.title === 'string' && section.title.trim() !== '') out.push(`**${section.title.trim()}**`);
              walk(section?.items);
            }
          }
          break;
        case 'input':
        case 'textarea': {
          const label = item.label ?? item.id ?? '';
          const value = item.value ?? '';
          out.push(value === '' ? `- **${mdCell(label)}**` : `- **${mdCell(label)}**: ${mdCell(value)}`);
          break;
        }
        case 'select':
        case 'segmented-control':
        case 'date-picker':
        case 'slider': {
          const label = item.label ?? item.id ?? '';
          const selected = Array.isArray(item.options) && Number.isInteger(item.selected)
            ? item.options[item.selected]
            : (item.value ?? '');
          out.push(`- **${mdCell(label)}**: ${mdCell(selected)}`);
          break;
        }
        case 'checkbox':
        case 'switch':
          out.push(`- [${item.checked === true ? 'x' : ' '}] ${mdCell(item.label ?? '')}`);
          break;
        case 'radio':
        case 'quiz': {
          const title = item.label ?? item.question ?? '';
          const options = Array.isArray(item.options) ? item.options : [];
          out.push(`**${mdCell(title)}**`);
          out.push(options.map((option, index) => {
            const text = typeof option === 'string' ? option : (option?.label ?? '');
            return `- ${mdCell(text)}${Number.isInteger(item.selected) && item.selected === index ? ' (selected)' : ''}`;
          }).join('\n'));
          break;
        }
        case 'choices': {
          if (typeof item.title === 'string' && item.title.trim() !== '') out.push(`**${item.title.trim()}**`);
          if (typeof item.prompt === 'string' && item.prompt.trim() !== '') out.push(item.prompt.trim());
          if (Array.isArray(item.items)) {
            out.push(item.items.map((choice) => {
              const hint = choice?.hint ? ` — ${mdCell(choice.hint)}` : '';
              const meta = choice?.meta ? ` [${mdCell(choice.meta)}]` : '';
              return `- ${mdCell(choice?.label ?? '')}${hint}${meta}`;
            }).join('\n'));
          }
          break;
        }
        case 'submit':
        case 'button':
          if (typeof item.label === 'string' && item.label.trim() !== '') out.push(`- ${item.label.trim()}`);
          break;
        case 'link':
          if (typeof item.label === 'string' && item.label.trim() !== '') {
            out.push(typeof item.href === 'string' && item.href.trim() !== '' ? `[${item.label.trim()}](${item.href.trim()})` : item.label.trim());
          }
          break;
        case 'entity-card':
          out.push([item.name, item.description].filter((value) => typeof value === 'string' && value.trim() !== '').join('\n\n'));
          if (Array.isArray(item.metadata)) out.push(item.metadata.map((entry) => L.keyValue(mdCell(entry?.label), mdCell(entry?.value))).join('\n'));
          break;
        case 'copy':
          out.push([item.label, item.text].filter((value) => typeof value === 'string' && value.trim() !== '').join('\n\n'));
          break;
        case 'popover':
          out.push([item.label, item.content].filter((value) => typeof value === 'string' && value.trim() !== '').join('\n\n'));
          break;
        case 'svg':
        case 'mermaid':
        case 'diagram':
        case 'scene3d':
          out.push(`[${item.type}${item.title ? `: ${item.title}` : ''}]`);
          break;
        default:
          if (typeof item.content === 'string' && item.content.trim() !== '') out.push(item.content);
          break;
      }
      if (Array.isArray(item.children)) walk(item.children);
    }
  };
  walk(spec.items);
  return out.join('\n\n');
}

/* ---- GenUI (dsh-ui) HTML rendering -------------------------------------- */

function uiValue(value) {
  return value === null || value === undefined ? '' : String(value);
}

function uiInline(value, lang) {
  const text = uiValue(value).trim();
  return text === '' ? '' : markdownToHtml(text, lang);
}

function uiImageSource(item, options) {
  const key = typeof item?.attachmentId === 'string'
    ? item.attachmentId
    : (typeof item?.src === 'string' ? item.src : '');
  if (key === '') return null;
  const table = options?.attachments;
  const found = table instanceof Map ? table.get(key) : table?.[key];
  return typeof found === 'string' ? found : null;
}

function uiImage(item, options) {
  const alt = uiValue(item?.alt ?? item?.label ?? item?.name);
  const source = uiImageSource(item, options);
  if (source === null) {
    const fallback = alt !== '' ? alt : uiValue(item?.src);
    return `<span class="dsh-img-note">[Image${fallback !== '' ? ': ' + escapeInline(fallback) : ''}]</span>`;
  }
  return `<img class="dsh-ui-image" src="${escapeInline(source)}" alt="${escapeInline(alt)}">`;
}

function uiChart(item) {
  const data = Array.isArray(item?.data) ? item.data : [];
  const values = data.map((point) => Number(point?.value));
  const max = Math.max(1, ...values.filter((value) => Number.isFinite(value)).map((value) => Math.abs(value)));
  const rows = data.map((point, index) => {
    const label = escapeInline(uiValue(point?.label ?? point?.name));
    const raw = Number.isFinite(values[index]) ? values[index] : 0;
    const width = Math.max(0, Math.min(100, Math.round((Math.abs(raw) / max) * 100)));
    return `<div class="dsh-ui-chart-row"><span class="dsh-ui-chart-label">${label}</span><span class="dsh-ui-chart-track"><span class="dsh-ui-chart-bar" style="width:${width}%"></span></span><span class="dsh-ui-chart-value">${escapeInline(uiValue(raw))}</span></div>`;
  }).join('');
  return `<div class="dsh-ui-chart">${rows}</div>`;
}

function uiTree(nodes, depth = 0) {
  if (!Array.isArray(nodes)) return '';
  const items = nodes.map((node) => {
    const name = escapeInline(uiValue(node?.name));
    const children = uiTree(node?.children, depth + 1);
    return `<li>${name}${children}</li>`;
  }).join('');
  return `<ul class="dsh-ui-file-tree">${items}</ul>`;
}

function uiRawDetails(type, item) {
  const label = uiValue(item?.title ?? type);
  let payload;
  try {
    payload = JSON.stringify(item, null, 2);
  } catch {
    payload = '';
  }
  return `<details class="dsh-ui-raw"><summary>${escapeInline(label || type)}</summary><pre class="dsh-code"><code>${escapeInline(payload)}</code></pre></details>`;
}

function uiSpecToHtml(spec, lang = 'en', options = {}) {
  if (spec === null || typeof spec !== 'object') return '';
  const out = [];
  if (typeof spec.title === 'string' && spec.title.trim() !== '') {
    out.push(`<div class="dsh-ui-title">${escapeInline(spec.title.trim())}</div>`);
  }
  const walk = (items) => {
    if (!Array.isArray(items)) return;
    for (const item of items) {
      if (item === null || typeof item !== 'object') continue;
      switch (item.type) {
        case 'table': {
          if (!Array.isArray(item.columns) || !Array.isArray(item.rows)) break;
          const head = item.columns.map((column) => `<th>${escapeInline(uiValue(column))}</th>`).join('');
          const rows = item.rows.map((row) => {
            const cells = item.columns.map((_column, index) => `<td>${escapeInline(uiValue(Array.isArray(row) ? row[index] : ''))}</td>`).join('');
            return `<tr>${cells}</tr>`;
          }).join('');
          out.push(`<table class="dsh-table"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table>`);
          break;
        }
        case 'chart':
          out.push(uiChart(item));
          break;
        case 'keyvalue': {
          if (!Array.isArray(item.pairs)) break;
          const rows = item.pairs.map((pair) => `<dt>${escapeInline(uiValue(pair?.key))}</dt><dd>${escapeInline(uiValue(pair?.value))}</dd>`).join('');
          out.push(`<dl class="dsh-ui-keyvalue">${rows}</dl>`);
          break;
        }
        case 'list': {
          if (!Array.isArray(item.items)) break;
          const rows = item.items.map((entry) => {
            const text = typeof entry === 'string' ? entry : (entry?.content ?? entry?.label ?? entry?.title ?? '');
            return `<li>${uiInline(text, lang)}</li>`;
          }).join('');
          out.push(`<ul class="dsh-ui-list">${rows}</ul>`);
          break;
        }
        case 'steps': {
          if (!Array.isArray(item.steps)) break;
          const rows = item.steps.map((step) => `<li>${uiInline(step?.title ?? step?.content ?? '', lang)}</li>`).join('');
          out.push(`<ol class="dsh-ui-steps">${rows}</ol>`);
          break;
        }
        case 'callout':
          if (typeof item.content === 'string' && item.content.trim() !== '') {
            const tone = typeof item.tone === 'string' ? item.tone.replace(/[^a-z-]/giu, '') : 'info';
            out.push(`<div class="dsh-ui-callout dsh-ui-callout-${tone}">${uiInline(item.content, lang)}</div>`);
          }
          break;
        case 'text':
          if (typeof item.content === 'string' && item.content.trim() !== '') out.push(uiInline(item.content, lang));
          break;
        case 'divider':
          out.push(typeof item.label === 'string' && item.label.trim() !== ''
            ? `<div class="dsh-ui-divider"><span>${escapeInline(item.label.trim())}</span></div>`
            : '<hr>');
          break;
        case 'stat':
          out.push(`<div class="dsh-ui-stat"><span class="dsh-ui-stat-label">${escapeInline(uiValue(item.label))}</span><span class="dsh-ui-stat-value">${escapeInline(uiValue(item.value))}</span></div>`);
          break;
        case 'progress': {
          const numeric = Number(item.value);
          const width = Number.isFinite(numeric) ? Math.max(0, Math.min(100, numeric)) : 0;
          const text = `${escapeInline(uiValue(item.value))}${Number.isFinite(numeric) ? '%' : ''}`;
          out.push(`<div class="dsh-ui-progress"><span class="dsh-ui-progress-label">${escapeInline(uiValue(item.label))}</span><span class="dsh-ui-progress-track"><span class="dsh-ui-progress-bar" style="width:${width}%"></span></span><span class="dsh-ui-progress-value">${text}</span></div>`);
          break;
        }
        case 'badge':
          if (typeof item.label === 'string' && item.label.trim() !== '') out.push(`<span class="dsh-ui-badge">${escapeInline(item.label.trim())}</span>`);
          break;
        case 'breadcrumb':
          if (Array.isArray(item.items)) out.push(`<div class="dsh-ui-breadcrumb">${item.items.map((entry) => escapeInline(uiValue(entry))).join('<span class="dsh-ui-breadcrumb-sep">/</span>')}</div>`);
          break;
        case 'timeline':
          if (Array.isArray(item.items)) {
            const rows = item.items.map((entry) => `<li><span class="dsh-ui-timeline-title">${escapeInline(uiValue(entry?.title))}</span>${entry?.time ? `<span class="dsh-ui-timeline-time">${escapeInline(uiValue(entry.time))}</span>` : ''}${entry?.desc ? `<div class="dsh-ui-timeline-desc">${uiInline(entry.desc, lang)}</div>` : ''}</li>`).join('');
            out.push(`<ul class="dsh-ui-timeline">${rows}</ul>`);
          }
          break;
        case 'diff':
          if (Array.isArray(item.diffs)) {
            const blocks = item.diffs.map((diff) => `<div class="dsh-ui-diff"><div class="dsh-ui-diff-path">${escapeInline(uiValue(diff?.path))}</div><pre class="dsh-code"><code class="language-diff">${escapeInline(uiValue(diff?.oldText))}</code></pre><pre class="dsh-code"><code class="language-diff">${escapeInline(uiValue(diff?.newText))}</code></pre></div>`).join('');
            out.push(blocks);
          }
          break;
        case 'json':
          out.push(`<pre class="dsh-code"><code class="language-json">${escapeInline(JSON.stringify(item.value ?? null, null, 2))}</code></pre>`);
          break;
        case 'code':
          if (typeof item.code === 'string') out.push(`<pre class="dsh-code"><code class="language-${escapeInline(uiValue(item.lang) || 'text')}">${escapeInline(item.code)}</code></pre>`);
          break;
        case 'image':
          out.push(uiImage(item, options));
          break;
        case 'image-group':
          if (Array.isArray(item.items)) out.push(`<div class="dsh-ui-image-group">${item.items.map((image) => uiImage(image, options)).join('')}</div>`);
          break;
        case 'compare': {
          const cell = (side, label) => `<div class="dsh-ui-compare-cell"><div class="dsh-ui-compare-label">${label}</div>${uiImage(side ?? {}, options)}</div>`;
          out.push(`<div class="dsh-ui-compare">${cell(item.before, 'Before')}${cell(item.after, 'After')}</div>`);
          break;
        }
        case 'file-tree':
          if (Array.isArray(item.items)) out.push(uiTree(item.items));
          break;
        case 'hero':
          out.push(`<div class="dsh-ui-hero">${item.title ? `<div class="dsh-ui-hero-title">${escapeInline(uiValue(item.title))}</div>` : ''}${item.subtitle ? `<div class="dsh-ui-hero-subtitle">${uiInline(item.subtitle, lang)}</div>` : ''}${item.label ? `<div class="dsh-ui-hero-meta">${escapeInline(uiValue(item.label))}: ${escapeInline(uiValue(item.value))}</div>` : ''}</div>`);
          break;
        case 'card':
        case 'row':
        case 'col':
        case 'grid':
        case 'carousel': {
          const cls = `dsh-ui-${item.type}`;
          const title = typeof item.title === 'string' && item.title.trim() !== ''
            ? `<div class="dsh-ui-card-title">${escapeInline(item.title.trim())}</div>`
            : '';
          const before = out.length;
          walk(item.items);
          const body = out.splice(before).join('');
          out.push(`<div class="${cls}">${title}${body}</div>`);
          break;
        }
        case 'tabs':
          if (Array.isArray(item.tabs)) {
            const sections = item.tabs.map((tab) => {
              const before = out.length;
              walk(tab?.items);
              const body = out.splice(before).join('');
              return `<div class="dsh-ui-tab"><div class="dsh-ui-tab-label">${escapeInline(uiValue(tab?.label))}</div>${body}</div>`;
            }).join('');
            out.push(`<div class="dsh-ui-tabs">${sections}</div>`);
          }
          break;
        case 'accordion':
          if (Array.isArray(item.items)) {
            const sections = item.items.map((section) => {
              const before = out.length;
              walk(section?.items);
              const body = out.splice(before).join('');
              return `<details class="dsh-ui-accordion"><summary>${escapeInline(uiValue(section?.title))}</summary>${body}</details>`;
            }).join('');
            out.push(sections);
          }
          break;
        case 'input':
        case 'textarea':
          out.push(`<div class="dsh-ui-field"><span class="dsh-ui-field-label">${escapeInline(uiValue(item.label ?? item.id))}</span><span class="dsh-ui-field-value">${escapeInline(uiValue(item.value))}</span></div>`);
          break;
        case 'select':
        case 'segmented-control':
        case 'date-picker':
        case 'slider': {
          const selected = Array.isArray(item.options) && Number.isInteger(item.selected)
            ? item.options[item.selected]
            : (item.value ?? '');
          out.push(`<div class="dsh-ui-field"><span class="dsh-ui-field-label">${escapeInline(uiValue(item.label ?? item.id))}</span><span class="dsh-ui-field-value">${escapeInline(uiValue(selected))}</span></div>`);
          break;
        }
        case 'checkbox':
        case 'switch':
          out.push(`<div class="dsh-ui-check">${item.checked === true ? '☑' : '☐'} ${escapeInline(uiValue(item.label))}</div>`);
          break;
        case 'radio':
        case 'quiz': {
          const options = Array.isArray(item.options) ? item.options : [];
          const rows = options.map((option, index) => {
            const text = typeof option === 'string' ? option : uiValue(option?.label);
            const selected = Number.isInteger(item.selected) && item.selected === index;
            return `<li>${selected ? '◉' : '○'} ${escapeInline(text)}</li>`;
          }).join('');
          out.push(`<div class="dsh-ui-quiz"><div class="dsh-ui-quiz-title">${escapeInline(uiValue(item.label ?? item.question))}</div><ul>${rows}</ul></div>`);
          break;
        }
        case 'choices': {
          if (typeof item.title === 'string' && item.title.trim() !== '') out.push(`<div class="dsh-ui-title">${escapeInline(item.title.trim())}</div>`);
          if (typeof item.prompt === 'string' && item.prompt.trim() !== '') out.push(`<p>${escapeInline(item.prompt.trim())}</p>`);
          if (Array.isArray(item.items)) {
            const cards = item.items.map((choice) => `<div class="dsh-ui-choice"><div class="dsh-ui-choice-label">${escapeInline(uiValue(choice?.label))}</div>${choice?.hint ? `<div class="dsh-ui-choice-hint">${escapeInline(uiValue(choice.hint))}</div>` : ''}${choice?.meta ? `<div class="dsh-ui-choice-meta">${escapeInline(uiValue(choice.meta))}</div>` : ''}</div>`).join('');
            out.push(`<div class="dsh-ui-choices">${cards}</div>`);
          }
          break;
        }
        case 'submit':
        case 'button':
          if (typeof item.label === 'string' && item.label.trim() !== '') out.push(`<span class="dsh-ui-button">${escapeInline(item.label.trim())}</span>`);
          break;
        case 'link':
          if (typeof item.label === 'string' && item.label.trim() !== '') {
            out.push(typeof item.href === 'string' && item.href.trim() !== ''
              ? markdownToHtml(`[${item.label.trim()}](${item.href.trim()})`, lang)
              : `<span>${escapeInline(item.label.trim())}</span>`);
          }
          break;
        case 'entity-card':
          out.push(`<div class="dsh-ui-entity"><div class="dsh-ui-entity-name">${escapeInline(uiValue(item.name))}</div>${item.description ? `<div class="dsh-ui-entity-desc">${uiInline(item.description, lang)}</div>` : ''}${Array.isArray(item.metadata) ? `<dl class="dsh-ui-keyvalue">${item.metadata.map((entry) => `<dt>${escapeInline(uiValue(entry?.label))}</dt><dd>${escapeInline(uiValue(entry?.value))}</dd>`).join('')}</dl>` : ''}</div>`);
          break;
        case 'copy':
        case 'popover':
          out.push(`<div class="dsh-ui-note"><div class="dsh-ui-note-label">${escapeInline(uiValue(item.label))}</div>${item.text ?? item.content ? `<div class="dsh-ui-note-body">${uiInline(item.text ?? item.content, lang)}</div>` : ''}</div>`);
          break;
        case 'svg':
        case 'mermaid':
        case 'diagram':
        case 'scene3d':
          out.push(uiRawDetails(item.type, item));
          break;
        default:
          if (typeof item.content === 'string' && item.content.trim() !== '') out.push(uiInline(item.content, lang));
          else out.push(uiRawDetails(uiValue(item.type) || 'component', item));
          break;
      }
      if (Array.isArray(item.children)) walk(item.children);
    }
  };
  walk(spec.items);
  return out.join('\n');
}

function uiFenceToHtml(source, lang, options) {
  let spec;
  try {
    spec = JSON.parse(source);
  } catch {
    return `<p class="dsh-ui-unparsed">${escapeInline(labelsFor(lang).interactiveTitle(''))}</p>`;
  }
  const html = uiSpecToHtml(spec, lang, options);
  if (html.trim() !== '') return html;
  const title = spec && typeof spec.title === 'string' ? spec.title.trim() : '';
  return `<p class="dsh-ui-unparsed">${escapeInline(labelsFor(lang).interactiveTitle(title))}</p>`;
}

function stashAttachmentImages(text, options) {
  const images = [];
  const replaced = String(text).replace(/!\[([^\]]*)\]\(attachment:([^)\s]+)\)/gu, (_match, alt, id) => {
    const table = options?.attachments;
    const source = table instanceof Map ? table.get(id) : table?.[id];
    const index = images.length;
    images.push(typeof source === 'string'
      ? `<img class="dsh-ui-image" src="${escapeInline(source)}" alt="${escapeInline(alt)}">`
      : `<span class="dsh-img-note">[Image${alt !== '' ? ': ' + escapeInline(alt) : ''}]</span>`);
    return `\u0001${index}\u0001`;
  });
  return { text: replaced, images };
}

function renderRichHtmlSource(text, lang, options) {
  if (!text.includes('```dsh-ui')) return markdownToHtml(text, lang, null, options);
  const lines = text.split(/\r?\n/u);
  const out = [];
  let buffer = [];
  const flush = () => {
    if (buffer.length === 0) return;
    out.push(markdownToHtml(buffer.join('\n'), lang, null, options));
    buffer = [];
  };
  let outer = null;
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    if (outer !== null) {
      buffer.push(line);
      if (closesFence(line, outer)) outer = null;
      continue;
    }
    const dshFence = /^ {0,3}(`{3,}|~{3,})dsh-ui\b/u.exec(line);
    if (dshFence !== null) {
      const fence = { character: dshFence[1][0], length: dshFence[1].length };
      const body = [];
      let cursor = index + 1;
      while (cursor < lines.length && !closesFence(lines[cursor], fence)) {
        body.push(lines[cursor]);
        cursor++;
      }
      if (cursor < lines.length) {
        flush();
        out.push(uiFenceToHtml(body.join('\n').trim(), lang, options));
        index = cursor;
        continue;
      }
    }
    const fence = openingFence(line);
    if (fence !== null) {
      outer = fence;
      buffer.push(line);
      continue;
    }
    buffer.push(line);
  }
  flush();
  return out.join('\n');
}

/**
 * Convert message Markdown to HTML while rendering ```dsh-ui fences as real
 * document markup and inlining attached images from the attachments map.
 */
export function renderRichHtml(text, lang = 'en', options = {}) {
  if (typeof text !== 'string' || text === '') return '';
  const stashed = stashAttachmentImages(text, options);
  const html = renderRichHtmlSource(stashed.text, lang, options);
  if (stashed.images.length === 0) return html;
  return html.replace(/\u0001(\d+)\u0001/gu, (_match, index) => stashed.images[Number(index)] ?? '');
}

/** Replace GenUI ```dsh-ui fences (rendered as tables/cards in the app) with readable Markdown. */
export function expandUiFences(text, lang = 'en') {
  if (typeof text !== 'string' || !text.includes('```dsh-ui')) return text;
  const L = labelsFor(lang);
  const lines = text.split(/\r?\n/u);
  const out = [];
  let outer = null;
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    if (outer !== null) {
      out.push(line);
      if (closesFence(line, outer)) outer = null;
      continue;
    }
    const dshFence = /^ {0,3}(`{3,}|~{3,})dsh-ui\b/u.exec(line);
    if (dshFence !== null) {
      const fence = { character: dshFence[1][0], length: dshFence[1].length };
      const body = [];
      let cursor = index + 1;
      while (cursor < lines.length && !closesFence(lines[cursor], fence)) {
        body.push(lines[cursor]);
        cursor++;
      }
      if (cursor < lines.length) {
        let spec;
        try {
          spec = JSON.parse(body.join('\n').trim());
        } catch {
          out.push(L.unparsed);
          index = cursor;
          continue;
        }
        const markdown = uiSpecToMarkdown(spec, lang);
        if (markdown.trim() !== '') out.push(markdown);
        else {
          const title = spec && typeof spec.title === 'string' ? spec.title.trim() : '';
          out.push(L.interactiveTitle(title));
        }
        index = cursor;
        continue;
      }
      // No closing fence: leave the source untouched.
      out.push(line);
      continue;
    }
    const fence = openingFence(line);
    if (fence !== null) {
      outer = fence;
      out.push(line);
      continue;
    }
    out.push(line);
  }
  return out.join('\n');
}

function detailsSection(summary, body) {
  return `<details>\n<summary>${summary}</summary>\n\n${protectMarkdownFences(escapeWrapperTags(body))}\n\n</details>`;
}

function toolSection(tool, lang) {
  const L = labelsFor(lang);
  const parts = [`\`${tool.name}\``];
  if (tool.arguments && tool.arguments.trim() !== '') {
    parts.push(`${L.arguments}:\n\n${fenceFor(tool.arguments, 'json')}`);
  }
  if (tool.result && tool.result.trim() !== '') {
    parts.push(`${tool.isError ? L.resultError : L.result}:\n\n${fenceFor(tool.result, 'text')}`);
  } else if (tool.result === null) {
    parts.push(L.resultNotCaptured);
  }
  return detailsSection(`${L.toolCall} · ${escapeInline(tool.name)}`, parts.join('\n\n'));
}

function assistantTexts(entry) {
  if (Array.isArray(entry.assistantSteps) && entry.assistantSteps.length > 0) return entry.assistantSteps;
  return entry.assistant !== null ? [entry.assistant] : [];
}

function escapeInline(value) {
  return String(value).replace(/[<>&]/gu, (character) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[character]));
}

/**
 * @param {object[]} entries
 * @param {string|null} title
 * @returns {string}
 */
export function renderMarkdown(entries, title = null, options = {}) {
  const L = labelsFor(options.lang);
  const sections = [];
  for (const entry of entries) {
    const hasTools = (entry.tools ?? []).length > 0;
    if ((entry.humans?.length ?? 0) === 0 && entry.assistant === null && !entry.reasoning && !hasTools) continue;
    for (const human of entry.humans ?? []) sections.push(roleSection(L.human, human, options.lang));
    if (entry.reasoning) sections.push(detailsSection(L.thinking, normalizeMarkdownMath(entry.reasoning)));
    for (const tool of entry.tools ?? []) sections.push(toolSection(tool, options.lang));
    const answers = assistantTexts(entry);
    if (answers.length > 0) for (const answer of answers) sections.push(roleSection(L.assistant, answer, options.lang));
    else sections.push(L.incompleteMarkdown);
  }
  const documentTitle = title ?? L.fallbackTitle;
  return sections.length > 0
    ? `# ${documentTitle}\n\n---\n\n${sections.join('\n\n---\n\n')}\n`
    : `# ${documentTitle}\n\n${L.empty}\n`;
}

const STYLE = `
:root { color-scheme: light dark; }
* { box-sizing: border-box; }
body.dsh-export {
  margin: 0; padding: 32px 20px; background: #f6f7f9; color: #1b1f24;
  font-family: -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif;
  font-size: 15px; line-height: 1.7;
}
.dsh-export-doc { max-width: 820px; margin: 0 auto; }
.dsh-export-title { font-size: 26px; line-height: 1.3; margin: 0 0 8px; }
.dsh-export-meta { color: #6b7280; font-size: 12px; margin: 0 0 24px; }
.dsh-msg { background: #ffffff; border: 1px solid #e5e7eb; border-radius: 12px; padding: 16px 18px; margin: 0 0 16px; }
.dsh-msg-human { border-left: 3px solid #3b82f6; }
.dsh-msg-assistant { border-left: 3px solid #10b981; }
.dsh-role { font-size: 12px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; color: #6b7280; margin-bottom: 8px; }
.dsh-msg-human .dsh-role { color: #2563eb; }
.dsh-msg-assistant .dsh-role { color: #059669; }
.dsh-empty { color: #9ca3af; font-style: italic; }
.dsh-md > :first-child { margin-top: 0; }
.dsh-md > :last-child { margin-bottom: 0; }
.dsh-md p { margin: 0 0 10px; }
.dsh-md h1, .dsh-md h2, .dsh-md h3, .dsh-md h4 { margin: 18px 0 8px; line-height: 1.3; }
.dsh-md ul, .dsh-md ol { margin: 0 0 10px; padding-left: 24px; }
.dsh-md li { margin: 3px 0; }
.dsh-md blockquote { margin: 0 0 10px; padding: 6px 14px; border-left: 3px solid #d1d5db; color: #4b5563; background: #f9fafb; border-radius: 0 6px 6px 0; }
.dsh-md a { color: #2563eb; }
.dsh-md .katex-display { margin: 12px 0; padding: 2px 0; overflow-x: auto; overflow-y: hidden; max-width: 100%; }
.dsh-math-split { font-size: 0.70em; }
.dsh-math-split .katex-display { margin: 8px 0; }
.dsh-md .katex { font-size: 1.08em; }
.dsh-md code { font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace; font-size: .9em; background: #f1f3f5; padding: 2px 5px; border-radius: 4px; }
.dsh-md pre.dsh-code { background: #0f172a; color: #e2e8f0; padding: 12px 14px; border-radius: 8px; overflow-x: auto; margin: 0 0 10px; }
.dsh-md pre.dsh-code code { background: transparent; color: inherit; padding: 0; font-size: 13px; white-space: pre; }
.dsh-md table.dsh-table { border-collapse: collapse; width: 100%; margin: 0 0 12px; font-size: 14px; }
.dsh-md table.dsh-table th, .dsh-md table.dsh-table td { border: 1px solid #e5e7eb; padding: 6px 10px; }
.dsh-md table.dsh-table th { background: #f3f4f6; }
.dsh-md hr { border: 0; border-top: 1px solid #e5e7eb; margin: 14px 0; }
.dsh-md img, .dsh-img-note { max-width: 100%; }
.dsh-img-note { color: #9ca3af; font-size: 13px; }
details.dsh-details { background: #fbfbfd; border: 1px dashed #d1d5db; border-radius: 10px; padding: 8px 14px; margin: 0 0 14px; }
details.dsh-details > summary { cursor: pointer; color: #6b7280; font-size: 13px; font-weight: 600; }
details.dsh-details[open] > summary { margin-bottom: 8px; }
.dsh-incomplete { color: #b45309; font-style: italic; margin: 0 0 16px; }
.dsh-ui-title { font-weight: 700; font-size: 15px; margin: 14px 0 8px; }
.dsh-ui-card, .dsh-ui-row, .dsh-ui-col, .dsh-ui-grid, .dsh-ui-carousel { border: 1px solid #e5e7eb; border-radius: 10px; padding: 12px 14px; margin: 0 0 12px; background: #fcfcfd; }
.dsh-ui-row, .dsh-ui-grid, .dsh-ui-carousel { border: 0; background: transparent; padding: 0; }
.dsh-ui-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
.dsh-ui-grid > * { margin: 0; }
.dsh-ui-card-title { font-weight: 700; margin: 0 0 8px; }
.dsh-ui-keyvalue { display: grid; grid-template-columns: minmax(96px, max-content) 1fr; gap: 4px 14px; margin: 0 0 12px; }
.dsh-ui-keyvalue dt { color: #6b7280; font-weight: 600; }
.dsh-ui-keyvalue dd { margin: 0; }
.dsh-ui-list, .dsh-ui-steps, .dsh-ui-timeline, .dsh-ui-file-tree { margin: 0 0 12px; padding-left: 22px; }
.dsh-ui-callout { border-left: 3px solid #3b82f6; background: #eff6ff; padding: 10px 14px; border-radius: 0 8px 8px 0; margin: 0 0 12px; }
.dsh-ui-callout-warning { border-color: #f59e0b; background: #fffbeb; }
.dsh-ui-callout-danger, .dsh-ui-callout-error { border-color: #ef4444; background: #fef2f2; }
.dsh-ui-callout-success { border-color: #10b981; background: #ecfdf5; }
.dsh-ui-divider { display: flex; align-items: center; gap: 10px; color: #9ca3af; font-size: 12px; margin: 14px 0; }
.dsh-ui-divider::before, .dsh-ui-divider::after { content: ""; flex: 1; border-top: 1px solid #e5e7eb; }
.dsh-ui-stat { display: inline-flex; flex-direction: column; gap: 2px; border: 1px solid #e5e7eb; border-radius: 10px; padding: 8px 14px; margin: 0 8px 12px 0; }
.dsh-ui-stat-label { color: #6b7280; font-size: 12px; }
.dsh-ui-stat-value { font-size: 20px; font-weight: 700; }
.dsh-ui-progress { display: grid; grid-template-columns: minmax(96px, max-content) 1fr max-content; align-items: center; gap: 10px; margin: 0 0 10px; font-size: 13px; }
.dsh-ui-progress-track { background: #e5e7eb; border-radius: 999px; height: 8px; overflow: hidden; }
.dsh-ui-progress-bar { display: block; height: 100%; background: #2563eb; border-radius: 999px; }
.dsh-ui-badge { display: inline-block; border: 1px solid #d1d5db; border-radius: 999px; padding: 1px 9px; font-size: 12px; color: #4b5563; margin: 0 6px 8px 0; }
.dsh-ui-breadcrumb { color: #6b7280; font-size: 13px; margin: 0 0 12px; }
.dsh-ui-breadcrumb-sep { margin: 0 6px; color: #d1d5db; }
.dsh-ui-timeline { list-style: none; padding-left: 0; }
.dsh-ui-timeline > li { border-left: 2px solid #e5e7eb; padding: 0 0 10px 14px; position: relative; }
.dsh-ui-timeline > li::before { content: ""; position: absolute; left: -6px; top: 4px; width: 10px; height: 10px; border-radius: 50%; background: #2563eb; }
.dsh-ui-timeline-title { font-weight: 600; margin-right: 8px; }
.dsh-ui-timeline-time { color: #9ca3af; font-size: 12px; }
.dsh-ui-timeline-desc { color: #4b5563; }
.dsh-ui-chart { margin: 0 0 12px; }
.dsh-ui-chart-row { display: grid; grid-template-columns: minmax(88px, max-content) 1fr max-content; align-items: center; gap: 10px; font-size: 13px; margin: 0 0 6px; }
.dsh-ui-chart-track { background: #eef2f7; border-radius: 4px; height: 14px; overflow: hidden; }
.dsh-ui-chart-bar { display: block; height: 100%; background: #3b82f6; border-radius: 4px; }
.dsh-ui-chart-label { color: #4b5563; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-ui-image { max-width: 100%; border-radius: 8px; margin: 0 0 10px; }
.dsh-ui-image-group, .dsh-ui-compare { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 0 0 12px; }
.dsh-ui-compare-cell { border: 1px solid #e5e7eb; border-radius: 8px; padding: 8px; }
.dsh-ui-compare-label { font-size: 12px; color: #6b7280; margin-bottom: 4px; }
.dsh-ui-hero { padding: 16px 18px; border-radius: 12px; background: #f3f4f6; margin: 0 0 14px; }
.dsh-ui-hero-title { font-size: 20px; font-weight: 700; }
.dsh-ui-hero-subtitle { color: #4b5563; margin-top: 4px; }
.dsh-ui-hero-meta { color: #6b7280; font-size: 12px; margin-top: 8px; }
.dsh-ui-tabs, .dsh-ui-tab { margin: 0 0 12px; }
.dsh-ui-tab-label { font-weight: 700; color: #2563eb; border-bottom: 1px solid #e5e7eb; padding-bottom: 4px; margin: 10px 0 8px; }
.dsh-ui-accordion { border: 1px solid #e5e7eb; border-radius: 8px; padding: 8px 12px; margin: 0 0 10px; }
.dsh-ui-accordion > summary { cursor: pointer; font-weight: 600; }
.dsh-ui-field { display: grid; grid-template-columns: minmax(96px, max-content) 1fr; gap: 10px; border: 1px solid #e5e7eb; border-radius: 8px; padding: 7px 10px; margin: 0 0 8px; font-size: 13px; }
.dsh-ui-field-label { color: #6b7280; }
.dsh-ui-check { margin: 0 0 6px; }
.dsh-ui-quiz-title { font-weight: 600; margin: 0 0 4px; }
.dsh-ui-quiz ul { margin: 0 0 10px; padding-left: 4px; list-style: none; }
.dsh-ui-choices { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 8px; margin: 0 0 12px; }
.dsh-ui-choice { border: 1px solid #e5e7eb; border-radius: 8px; padding: 8px 12px; }
.dsh-ui-choice-label { font-weight: 600; }
.dsh-ui-choice-hint, .dsh-ui-choice-meta { color: #6b7280; font-size: 12px; }
.dsh-ui-button { display: inline-block; border: 1px solid #2563eb; color: #2563eb; border-radius: 8px; padding: 4px 12px; margin: 0 8px 10px 0; font-size: 13px; }
.dsh-ui-entity, .dsh-ui-note, .dsh-ui-raw { border: 1px solid #e5e7eb; border-radius: 8px; padding: 8px 12px; margin: 0 0 10px; }
.dsh-ui-entity-name, .dsh-ui-note-label { font-weight: 600; }
.dsh-ui-entity-desc, .dsh-ui-note-body { color: #4b5563; }
.dsh-ui-unparsed { color: #9ca3af; font-style: italic; }
.dsh-ui-raw > summary { cursor: pointer; color: #6b7280; font-size: 12px; }
@media print {
  body.dsh-export { background: #ffffff; padding: 0; }
  .dsh-msg, details.dsh-details, .dsh-ui-card, .dsh-ui-hero { break-inside: avoid; }
  details.dsh-details, .dsh-ui-accordion { display: block; }
  .dsh-md pre.dsh-code code { white-space: pre-wrap; overflow-wrap: anywhere; }
}
`.trim();

function styleFor(html) {
  return html.includes('class="katex') ? `${STYLE}\n${MATH_STYLE}` : STYLE;
}

function htmlParts(entries, title, options = {}) {
  const L = labelsFor(options.lang);
  const body = [];
  const detailsOpen = options.detailsOpen === true ? ' open' : '';
  const documentTitle = title ?? L.fallbackTitle;
  for (const entry of entries) {
    const hasTools = (entry.tools ?? []).length > 0;
    if ((entry.humans?.length ?? 0) === 0 && entry.assistant === null && !entry.reasoning && !hasTools) continue;
    for (const human of entry.humans ?? []) {
      body.push(`<article class="dsh-msg dsh-msg-human"><div class="dsh-role">${L.human}</div><div class="dsh-md">${renderRichHtml(human, options.lang, options)}</div></article>`);
    }
    if (entry.reasoning) {
      body.push(`<details class="dsh-details"${detailsOpen}><summary>${L.thinking}</summary><div class="dsh-md">${markdownToHtml(entry.reasoning, options.lang, null, options)}</div></details>`);
    }
    for (const tool of entry.tools ?? []) {
      const argHtml = tool.arguments && tool.arguments.trim() !== ''
        ? `<p><strong>${L.arguments}</strong></p><pre class="dsh-code"><code class="language-json">${escapeInline(tool.arguments)}</code></pre>`
        : '';
      const resultHtml = tool.result && tool.result.trim() !== ''
        ? `<p><strong>${tool.isError ? L.resultError : L.result}</strong></p><pre class="dsh-code"><code>${escapeInline(tool.result)}</code></pre>`
        : '';
      body.push(`<details class="dsh-details"${detailsOpen}><summary>${L.toolCall} · ${escapeInline(tool.name)}</summary>${argHtml}${resultHtml}</details>`);
    }
    const answers = assistantTexts(entry);
    if (answers.length > 0) {
      for (const answer of answers) {
        body.push(`<article class="dsh-msg dsh-msg-assistant"><div class="dsh-role">${L.assistant}</div><div class="dsh-md">${renderRichHtml(answer, options.lang, options)}</div></article>`);
      }
    } else {
      body.push(`<p class="dsh-incomplete">${L.incompleteHtml}</p>`);
    }
  }
  return {
    documentTitle,
    innerHtml: `<div class="dsh-export-doc"><h1 class="dsh-export-title">${escapeInline(documentTitle)}</h1>${body.join('\n')}</div>`,
    emptyHtml: `<div class="dsh-export-doc"><h1 class="dsh-export-title">${escapeInline(documentTitle)}</h1><p class="dsh-empty">${L.empty}</p></div>`,
    hasContent: body.length > 0,
  };
}

/** Inner document markup only, for the client-side PDF rasterizer. */
export function renderHtmlFragment(entries, title, options = {}) {
  const parts = htmlParts(entries, title, { ...options, detailsOpen: true, pdfLayout: true });
  return {
    title: parts.documentTitle,
    bodyHtml: parts.hasContent ? parts.innerHtml : parts.emptyHtml,
    style: styleFor(parts.hasContent ? parts.innerHtml : parts.emptyHtml),
    baseStyle: STYLE,
    mathStyle: MATH_STYLE,
  };
}

/** Complete standalone HTML document for a downloaded file. */
export function renderHtmlDocument(entries, title, options = {}) {
  const L = labelsFor(options.lang);
  const parts = htmlParts(entries, title, options);
  const inner = parts.hasContent ? parts.innerHtml : parts.emptyHtml;
  return `<!DOCTYPE html>
<html lang="${L.htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeInline(parts.documentTitle)}</title>
<style>
${styleFor(inner)}
</style>
</head>
<body class="dsh-export">
${inner}
</body>
</html>
`;
}

export const HTML_STYLE = STYLE + '\n' + MATH_STYLE;
