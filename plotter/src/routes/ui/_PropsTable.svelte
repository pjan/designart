<script lang="ts">
  export interface PropDef {
    name: string;
    type: string;
    default?: string;
    description: string;
    bindable?: boolean;
  }

  let { props }: { props: PropDef[] } = $props();
</script>

<div class="props-table-wrap">
  <table class="props-table">
    <thead>
      <tr>
        <th>Prop</th>
        <th>Type</th>
        <th>Default</th>
        <th>Description</th>
      </tr>
    </thead>
    <tbody>
      {#each props as prop (prop.name)}
        <tr>
          <td class="col-name">
            <code class="prop-name">{prop.name}</code>
            {#if prop.bindable}
              <span class="badge-bindable">bindable</span>
            {/if}
          </td>
          <td class="col-type"><code class="prop-type">{prop.type}</code></td>
          <td class="col-default">
            {#if prop.default !== undefined}
              <code class="prop-default">{prop.default}</code>
            {:else}
              <span class="no-default">—</span>
            {/if}
          </td>
          <td class="col-desc">{prop.description}</td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  .props-table-wrap {
    overflow-x: auto;
    border: 1px solid var(--border);
    border-radius: var(--radius);
  }

  .props-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 1.2rem;
  }

  thead tr {
    border-bottom: 1px solid var(--border);
    background: var(--bg-neutral);
  }

  th {
    padding: 0.8rem 1.4rem;
    text-align: left;
    font-size: 1rem;
    font-weight: 600;
    font-family: var(--font-sans);
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--text-muted);
    white-space: nowrap;
  }

  tbody tr {
    border-bottom: 1px solid var(--border-light);
  }

  tbody tr:last-child {
    border-bottom: none;
  }

  tbody tr:hover {
    background: var(--bg-hover);
  }

  td {
    padding: 0.8rem 1.4rem;
    vertical-align: top;
  }

  .col-name {
    white-space: nowrap;
  }

  .col-type {
    white-space: nowrap;
  }

  .col-default {
    white-space: nowrap;
  }

  .col-desc {
    color: var(--text-muted);
    line-height: 1.5;
    min-width: 16rem;
  }

  code {
    font-family: var(--font-mono);
    font-size: 1.1rem;
  }

  .prop-name {
    color: var(--text);
    font-weight: 500;
  }

  .prop-type {
    color: var(--accent);
  }

  .prop-default {
    color: var(--text-muted);
  }

  .no-default {
    color: var(--text-subtle);
  }

  .badge-bindable {
    display: inline-block;
    margin-left: 0.5rem;
    padding: 0.1rem 0.5rem;
    font-size: 0.9rem;
    font-family: var(--font-mono);
    background: var(--blue-100);
    color: var(--accent);
    border-radius: 0.3rem;
    vertical-align: middle;
    font-weight: 500;
  }
</style>
