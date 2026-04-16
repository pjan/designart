<script lang="ts">
  import Field from '$lib/components/primitives/Field.svelte';
  import Input from '$lib/components/primitives/Input.svelte';
  import DemoSection from '../_DemoSection.svelte';

  let basic = $state('Noise field');
  let search = $state('spiral');
  let website = $state('designart');
  let email = $state('hello@example.com');
  let phone = $state('+32 479 12 34 56');
  let clearable = $state('Press the clear button');
  let loadingValue = $state('Saving draft…');
  let invalidValue = $state('bad value');
</script>

{#snippet searchIcon()}
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
    <circle cx="7" cy="7" r="4.5" />
    <line x1="10.5" y1="10.5" x2="14" y2="14" />
  </svg>
{/snippet}

{#snippet shortcutHint()}
  <span class="kbd-pair">
    <kbd class="mini-kbd">⌘</kbd>
    <kbd class="mini-kbd">K</kbd>
  </span>
{/snippet}

{#snippet docIcon()}
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true">
    <path d="M5 2.5h4l3 3V13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z" />
    <path d="M9 2.5V6h3" />
  </svg>
{/snippet}

{#snippet statusPill()}
  <span class="status-pill">Draft</span>
{/snippet}

<DemoSection
  title="Default"
  description="The base compound field. It stays close to a native single-line input, but uses the same shell language as the other primitives: 3rem control height, border tokens, and inset actions."
  usage={'<Input bind:value={v} placeholder="Type here…" />'}
>
  <Field label="Layer label">
    {#snippet children(control)}
      <Input bind:value={basic} id={control.id} aria-describedby={control.describedBy} placeholder="Type here…" />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Search field composition"
  description="A search field is just Input with type=search plus compound content. leading is ideal for the search icon; trailing can host a shortcut hint, status badge, or any other passive context."
  usage={`<Input
  bind:value={query}
  type="search"
  placeholder="Search algorithms…"
  clearable
  leading={searchIcon}
  trailing={shortcutHint}
/>`}
>
  <Field label="Search algorithms">
    {#snippet children(control)}
      <Input
        bind:value={search}
        id={control.id}
        aria-describedby={control.describedBy}
        type="search"
        placeholder="Search algorithms…"
        clearable
        leading={searchIcon}
        trailing={shortcutHint}
      />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Prefix and suffix text"
  description="Use prefixText and suffixText for fixed inline text that semantically belongs to the value: URL schemes, units, domains, or short file extensions. This is more stable than injecting the same thing through a custom snippet every time."
  usage={`<Input
  bind:value={slug}
  prefixText="https://"
  suffixText=".design"
/>`}
>
  <Field label="Website slug">
    {#snippet children(control)}
      <Input
        bind:value={website}
        id={control.id}
        aria-describedby={control.describedBy}
        prefixText="https://"
        suffixText=".design"
        placeholder="studio-name"
      />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Leading and trailing snippets"
  description="leading and trailing are the escape hatches for richer content inside the shell. Use them for icons, badges, tiny status labels, or read-only affordances that should stay visually attached to the field."
  usage={`<Input
  bind:value={filename}
  leading={docIcon}
  trailing={statusPill}
/>`}
>
  <Field label="Filename">
    {#snippet children(control)}
      <Input
        bind:value={basic}
        id={control.id}
        aria-describedby={control.describedBy}
        placeholder="poster-v2"
        leading={docIcon}
        trailing={statusPill}
      />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Text-like native types"
  description="The same shell supports the remaining text-like native types directly. That gives you correct keyboards, autofill hints, and built-in browser validation without pulling password or date-time specific behavior into the base primitive."
  usage={`<Input type="email" autocomplete="email" />
<Input type="url" inputmode="url" />
<Input type="tel" inputmode="tel" />`}
>
  <Field label="Email">
    {#snippet children(control)}
      <Input bind:value={email} id={control.id} aria-describedby={control.describedBy} type="email" autocomplete="email" placeholder="name@company.com" />
    {/snippet}
  </Field>
  <Field label="Phone">
    {#snippet children(control)}
      <Input bind:value={phone} id={control.id} aria-describedby={control.describedBy} type="tel" inputmode="tel" placeholder="+32 479 12 34 56" />
    {/snippet}
  </Field>
  <Field label="URL">
    {#snippet children(control)}
      <Input
        bind:value={website}
        id={control.id}
        aria-describedby={control.describedBy}
        type="url"
        inputmode="url"
        prefixText="https://"
        placeholder="example.com"
      />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Clearable"
  description="clearable adds an inline clear action for the text-like types where clearing is a normal affordance."
  usage={'<Input bind:value={v} type="search" clearable />'}
>
  <Field label="Filter">
    {#snippet children(control)}
      <Input bind:value={clearable} id={control.id} aria-describedby={control.describedBy} type="search" clearable leading={searchIcon} />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Loading"
  description="loading blocks interaction and adds a compact spinner in the trailing action area. Use it for async save, remote validation, or fetch-on-type flows where the field should honestly communicate pending work."
  usage='<Input value="Saving…" loading />'
>
  <Field label="Autosave status">
    {#snippet children(control)}
      <Input bind:value={loadingValue} id={control.id} aria-describedby={control.describedBy} loading trailing={statusPill} />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="States and validation attributes"
  description="disabled, readonly, invalid, required, and native constraints like maxlength follow the same state language as the rest of the library. Password and date-time specific behavior now live in dedicated primitives, so Input stays focused on generic text entry."
  usage={`<Input disabled />
<Input readonly value="Locked" />
<Input invalid required maxlength={16} />`}
>
  <Field label="Disabled">
    {#snippet children(control)}
      <Input value="Generated field" id={control.id} aria-describedby={control.describedBy} disabled />
    {/snippet}
  </Field>
  <Field label="Readonly">
    {#snippet children(control)}
      <Input value="Locked from editing" id={control.id} aria-describedby={control.describedBy} readonly />
    {/snippet}
  </Field>
  <Field
    label="Project code"
    description="Required. Max 16 characters."
    invalid
    required
  >
    {#snippet children(control)}
      <Input
        bind:value={invalidValue}
        id={control.id}
        aria-describedby={control.describedBy}
        invalid={control.invalid}
        required={control.required}
        maxlength={16}
        placeholder="Max 16 characters"
      />
    {/snippet}
  </Field>
</DemoSection>

<style>
  .mini-kbd {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 1.6rem;
    height: 1.6rem;
    padding: 0 0.35rem;
    border: 1px solid var(--border-control);
    border-radius: 0.45rem;
    background: var(--bg-neutral);
    color: var(--text-muted);
    font-family: var(--font-mono);
    font-size: 0.95rem;
    line-height: 1;
  }

  .kbd-pair {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
  }

  .status-pill {
    display: inline-flex;
    align-items: center;
    height: 1.8rem;
    padding: 0 0.65rem;
    border-radius: 999px;
    background: var(--bg-neutral);
    color: var(--text-muted);
    font-family: var(--font-sans);
    font-size: 0.95rem;
    font-weight: 600;
    white-space: nowrap;
  }
</style>
