<script lang="ts">
  import { renderMarkdownToHtml } from '$lib/markdown/render.ts';

  let {
    title,
    markdown,
    onClose,
  }: {
    title: string;
    markdown: string;
    onClose: () => void;
  } = $props();

  const html = $derived(renderMarkdownToHtml(markdown));

  function close(): void {
    onClose();
  }
</script>

<svelte:window
  onkeydown={(event) => {
    if (event.key === 'Escape') close();
  }}
/>

<section class="about-overlay" aria-labelledby="algorithm-about-title">
  <button class="scrim" type="button" aria-label="Close algorithm explanation" onclick={close}></button>
  <article class="about-panel">
    <header class="about-header">
      <div>
        <p class="eyebrow">Algorithm Notes</p>
        <h2 id="algorithm-about-title">{title}</h2>
      </div>
      <button class="close-button" type="button" aria-label="Close algorithm explanation" onclick={close}>
        Close
      </button>
    </header>

    <!-- eslint-disable-next-line svelte/no-at-html-tags -- Markdown is local repo content and escaped by renderMarkdownToHtml. -->
    <div class="markdown-body">{@html html}</div>
  </article>
</section>

<style>
  .about-overlay {
    position: absolute;
    inset: 0;
    z-index: 30;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 4.8rem 4.8rem;
    box-sizing: border-box;
    font-family: var(--font-sans);
  }

  .scrim {
    position: absolute;
    inset: 0;
    border: 0;
    padding: 0;
    background: color-mix(in srgb, var(--bg-neutral) 48%, transparent);
    cursor: default;
  }

  .about-panel {
    position: relative;
    width: min(72rem, 100%);
    max-height: 100%;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    background: color-mix(in srgb, var(--bg) 96%, transparent);
    border: 1px solid color-mix(in srgb, var(--text-subtle) 42%, transparent);
    border-radius: 1.2rem;
    box-shadow: 0 2.4rem 7rem color-mix(in srgb, var(--text) 16%, transparent);
    color: var(--text);
  }

  .about-header {
    flex-shrink: 0;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 2.4rem;
    padding: 2.4rem 2.8rem 1.8rem;
    border-bottom: 1px solid var(--border-light);
  }

  .eyebrow {
    margin: 0 0 0.4rem;
    font-size: 1rem;
    line-height: 1.2;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--text-muted);
  }

  h2 {
    margin: 0;
    font-size: 2.2rem;
    line-height: 1.18;
    font-weight: 600;
    color: var(--text);
  }

  .close-button {
    flex-shrink: 0;
    border: 1px solid color-mix(in srgb, var(--text-subtle) 65%, transparent);
    border-radius: 999px;
    background: var(--bg);
    color: var(--text-muted);
    font: inherit;
    font-size: 1.2rem;
    line-height: 1;
    padding: 0.8rem 1.1rem;
    cursor: pointer;
  }

  .close-button:hover,
  .close-button:focus-visible {
    color: var(--text);
    border-color: var(--text-muted);
  }

  .markdown-body {
    overflow: auto;
    padding: 2.2rem 2.8rem 3rem;
    font-size: 1.4rem;
    line-height: 1.72;
    color: var(--text);
  }

  .markdown-body :global(*) {
    box-sizing: border-box;
  }

  .markdown-body :global(h1),
  .markdown-body :global(h2),
  .markdown-body :global(h3),
  .markdown-body :global(h4),
  .markdown-body :global(h5),
  .markdown-body :global(h6) {
    margin: 2.6rem 0 0.8rem;
    line-height: 1.25;
    font-weight: 600;
    color: var(--text);
  }

  .markdown-body :global(h1:first-child),
  .markdown-body :global(h2:first-child),
  .markdown-body :global(h3:first-child) {
    margin-top: 0;
  }

  .markdown-body :global(h1) {
    font-size: 2.6rem;
  }

  .markdown-body :global(h2) {
    font-size: 1.9rem;
  }

  .markdown-body :global(h3) {
    font-size: 1.55rem;
  }

  .markdown-body :global(p) {
    margin: 0 0 1.3rem;
  }

  .markdown-body :global(ul),
  .markdown-body :global(ol) {
    margin: 0 0 1.5rem;
    padding-left: 2.1rem;
  }

  .markdown-body :global(li + li) {
    margin-top: 0.35rem;
  }

  .markdown-body :global(a) {
    color: var(--accent);
    text-decoration-thickness: 1px;
    text-underline-offset: 0.18em;
  }

  .markdown-body :global(code) {
    font-family: var(--font-mono);
    font-size: 0.92em;
    background: var(--bg-neutral);
    border-radius: 0.35rem;
    padding: 0.12rem 0.32rem;
  }

  .markdown-body :global(pre) {
    margin: 1.5rem 0;
    padding: 1.4rem;
    overflow: auto;
    border-radius: 0.8rem;
    background: var(--bg-neutral);
    border: 1px solid var(--border-light);
  }

  .markdown-body :global(pre code) {
    display: block;
    padding: 0;
    background: transparent;
    border-radius: 0;
    line-height: 1.55;
  }

  .markdown-body :global(.markdown-table-wrap) {
    overflow-x: auto;
    margin: 1.6rem 0;
    border: 1px solid var(--border-light);
    border-radius: 0.8rem;
  }

  .markdown-body :global(table) {
    width: 100%;
    border-collapse: collapse;
    font-size: 1.25rem;
  }

  .markdown-body :global(th),
  .markdown-body :global(td) {
    padding: 0.8rem 1rem;
    text-align: left;
    vertical-align: top;
    border-bottom: 1px solid var(--border-light);
  }

  .markdown-body :global(th) {
    background: var(--bg-neutral);
    font-weight: 600;
  }

  .markdown-body :global(tr:last-child td) {
    border-bottom: 0;
  }

  @media (max-width: 760px) {
    .about-overlay {
      padding: 1.6rem;
    }

    .about-panel {
      width: 100%;
    }

    .about-header {
      padding: 1.8rem 1.8rem 1.3rem;
    }

    .markdown-body {
      padding: 1.8rem;
    }
  }
</style>
