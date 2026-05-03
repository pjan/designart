function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function escapeAttribute(value: string): string {
  return escapeHtml(value).replaceAll('`', '&#96;');
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/<[^>]*>/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function isSafeHref(value: string): boolean {
  return /^(https?:|mailto:|#|\/)/.test(value);
}

function renderInline(value: string): string {
  let html = escapeHtml(value);

  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  html = html.replace(
    /\[([^\]]+)\]\(([^)\s]+)\)/g,
    (_match, label: string, href: string) => {
      const safeHref = isSafeHref(href) ? href : '#';
      return `<a href="${escapeAttribute(safeHref)}" target="_blank" rel="noreferrer">${label}</a>`;
    },
  );
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');

  return html;
}

function isFence(line: string): boolean {
  return line.trim().startsWith('```');
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  return /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?$/.test(trimmed);
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

function renderTable(lines: string[], start: number): { html: string; next: number } {
  const headers = splitTableRow(lines[start] ?? '');
  let index = start + 2;
  const rows: string[][] = [];

  while (index < lines.length) {
    const line = lines[index] ?? '';
    if (!line.trim() || !line.includes('|')) break;
    rows.push(splitTableRow(line));
    index += 1;
  }

  const head = headers.map((cell) => `<th>${renderInline(cell)}</th>`).join('');
  const body = rows
    .map(
      (row) =>
        `<tr>${headers
          .map((_header, cellIndex) => `<td>${renderInline(row[cellIndex] ?? '')}</td>`)
          .join('')}</tr>`,
    )
    .join('');

  return {
    html: `<div class="markdown-table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`,
    next: index,
  };
}

function renderList(lines: string[], start: number, ordered: boolean): { html: string; next: number } {
  const items: string[] = [];
  let index = start;
  const pattern = ordered ? /^\s*\d+\.\s+(.+)$/ : /^\s*[-*]\s+(.+)$/;

  while (index < lines.length) {
    const match = lines[index]?.match(pattern);
    if (!match) break;
    items.push(`<li>${renderInline(match[1] ?? '')}</li>`);
    index += 1;
  }

  const tag = ordered ? 'ol' : 'ul';
  return { html: `<${tag}>${items.join('')}</${tag}>`, next: index };
}

function renderParagraph(lines: string[], start: number): { html: string; next: number } {
  const parts: string[] = [];
  let index = start;

  while (index < lines.length) {
    const line = lines[index] ?? '';
    const trimmed = line.trim();
    if (!trimmed) break;
    if (
      isFence(line) ||
      /^#{1,6}\s+/.test(trimmed) ||
      /^\s*\d+\.\s+/.test(line) ||
      /^\s*[-*]\s+/.test(line) ||
      (line.includes('|') && isTableSeparator(lines[index + 1] ?? ''))
    ) {
      break;
    }
    parts.push(trimmed);
    index += 1;
  }

  return { html: `<p>${renderInline(parts.join(' '))}</p>`, next: index };
}

export function renderMarkdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const blocks: string[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index] ?? '';
    const trimmed = line.trim();

    if (!trimmed) {
      index += 1;
      continue;
    }

    if (isFence(line)) {
      const language = trimmed.slice(3).trim();
      index += 1;
      const code: string[] = [];
      while (index < lines.length && !isFence(lines[index] ?? '')) {
        code.push(lines[index] ?? '');
        index += 1;
      }
      if (index < lines.length) index += 1;
      const languageClass = language ? ` class="language-${escapeAttribute(language)}"` : '';
      blocks.push(`<pre><code${languageClass}>${escapeHtml(code.join('\n'))}</code></pre>`);
      continue;
    }

    const heading = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      const level = heading[1]?.length ?? 2;
      const content = renderInline(heading[2] ?? '');
      const id = slugify(content);
      blocks.push(`<h${level} id="${escapeAttribute(id)}">${content}</h${level}>`);
      index += 1;
      continue;
    }

    if (line.includes('|') && isTableSeparator(lines[index + 1] ?? '')) {
      const result = renderTable(lines, index);
      blocks.push(result.html);
      index = result.next;
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const result = renderList(lines, index, true);
      blocks.push(result.html);
      index = result.next;
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const result = renderList(lines, index, false);
      blocks.push(result.html);
      index = result.next;
      continue;
    }

    const result = renderParagraph(lines, index);
    blocks.push(result.html);
    index = result.next;
  }

  return blocks.join('\n');
}
