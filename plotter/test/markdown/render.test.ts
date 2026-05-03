import { describe, expect, it } from 'vitest';
import { renderMarkdownToHtml } from '$lib/markdown/render.ts';

describe('renderMarkdownToHtml', () => {
  it('renders common algorithm-documentation blocks', () => {
    const html = renderMarkdownToHtml(`# Title

## BLUF

1. First step
2. Second step with \`code\`

| Domain | Purpose |
| --- | --- |
| structure | Builds geometry |

\`\`\`ts
const seed = 1 < 2;
\`\`\`
`);

    expect(html).toContain('<h1 id="title">Title</h1>');
    expect(html).toContain('<h2 id="bluf">BLUF</h2>');
    expect(html).toContain('<ol><li>First step</li><li>Second step with <code>code</code></li></ol>');
    expect(html).toContain('<th>Domain</th>');
    expect(html).toContain('<td>Builds geometry</td>');
    expect(html).toContain('const seed = 1 &lt; 2;');
  });

  it('escapes raw html while preserving safe links', () => {
    const html = renderMarkdownToHtml(
      'Read [docs](https://example.com) and ignore <script>alert(1)</script>.',
    );

    expect(html).toContain('<a href="https://example.com" target="_blank" rel="noreferrer">docs</a>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });
});
