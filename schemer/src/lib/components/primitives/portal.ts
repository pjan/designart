/**
 * Svelte action that moves an element to document.body on mount.
 * Prevents clipping by parent overflow: hidden (e.g., sidebar).
 *
 * Usage: <div use:portal>...</div>
 */
export function portal(node: HTMLElement) {
  document.body.appendChild(node);
  return {
    destroy() {
      node.remove();
    },
  };
}
