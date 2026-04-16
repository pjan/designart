<script lang="ts">
  import Field from '$lib/components/primitives/Field.svelte';
  import TagsInput from '$lib/components/primitives/TagsInput.svelte';
  import DemoSection from '../_DemoSection.svelte';

  let basic = $state<string[]>([]);
  let prefilled = $state(['perlin', 'curl', 'vortex']);
  let maxTags = $state(['red', 'green']);
  let semicolonTags = $state<string[]>([]);
  let validateTags = $state<string[]>([]);
  let blurTags = $state<string[]>([]);
  let pasteTags = $state<string[]>([]);
</script>

<DemoSection
  title="Default"
  description="Type and press Enter or comma to add a tag. Backspace on empty input removes the last tag. Click × to remove any tag. Duplicate values are silently rejected."
  usage={'<TagsInput bind:value={tags} placeholder="Add tags…" />'}
>
  <Field
    label="Tags"
    description="{basic.length} tag{basic.length !== 1 ? 's' : ''}"
    labelAs="span"
  >
    {#snippet children(control)}
      <TagsInput bind:value={basic} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} required={control.required} placeholder="Add tags…" />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Pre-filled value"
  description="Pass an initial value array. Tags are independently removable."
  usage={'<TagsInput bind:value={tags} />'}
>
  <Field label="Field types" labelAs="span">
    {#snippet children(control)}
      <TagsInput bind:value={prefilled} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} required={control.required} />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Max tags"
  description={'max={n} blocks adding more tags once the limit is reached. oninvalid fires when the limit is hit.'}
  usage={`<TagsInput bind:value={tags} max={3} />`}
>
  <Field
    label="Colours"
    description="Max 3. Current count: {maxTags.length}/3"
    labelAs="span"
  >
    {#snippet children(control)}
      <TagsInput bind:value={maxTags} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} required={control.required} max={3} placeholder="3 tags max…" />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Custom delimiter"
  description="delimiter changes the character(s) that auto-commit a tag. Accepts a string (single delimiter) or string[] (multiple). Enter always commits regardless of delimiter."
  usage={'<TagsInput bind:value={tags} delimiter=";" />'}
>
  <Field label="Categories" description="Semicolon-delimited." labelAs="span">
    {#snippet children(control)}
      <TagsInput
        bind:value={semicolonTags}
        id={control.id}
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        invalid={control.invalid}
        required={control.required}
        delimiter=";"
        placeholder="Type then press ; or Enter…"
      />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Custom validate"
  description="validate receives the pending tag and the current tag array. Return false to reject. Useful for minimum length, pattern matching, or checking against an allow-list."
  usage={`<TagsInput
  bind:value={tags}
  validate={(tag) => tag.length >= 3}
/>`}
>
  <Field label="Tags" description="Minimum 3 characters per tag." labelAs="span">
    {#snippet children(control)}
      <TagsInput
        bind:value={validateTags}
        id={control.id}
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        invalid={control.invalid}
        required={control.required}
        validate={(tag) => tag.length >= 3}
        placeholder="Min 3 characters per tag…"
      />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Add on blur"
  description="addOnBlur=true commits the pending input text when focus leaves the field — useful in forms where the user might Tab away without pressing Enter."
  usage={'<TagsInput bind:value={tags} addOnBlur />'}
>
  <Field label="Keywords" description="Commits on Tab or click-away." labelAs="span">
    {#snippet children(control)}
      <TagsInput bind:value={blurTags} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} required={control.required} addOnBlur placeholder="Type then click elsewhere…" />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Paste splitting"
  description="Pasting comma-separated text automatically splits it into individual tags. The delimiter prop controls the split character."
  usage={'<TagsInput bind:value={tags} />'}
>
  <Field label="Keywords" description="Try pasting: red,green,blue" labelAs="span">
    {#snippet children(control)}
      <TagsInput bind:value={pasteTags} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} required={control.required} placeholder="Paste a comma-separated list…" />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Readonly"
  description="readonly=true shows existing tags without X buttons and blocks input. Use for display-only tag lists that should look like a form field."
  usage={'<TagsInput value={["a", "b"]} readonly />'}
>
  <Field label="Applied filters" labelAs="span">
    {#snippet children(control)}
      <TagsInput value={['high-contrast', 'dark-mode', 'reduced-motion']} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} required={control.required} readonly />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Disabled"
  description="disabled=true prevents all interaction and reduces opacity."
  usage={'<TagsInput value={["a", "b"]} disabled />'}
>
  <Field label="Keywords" description="Locked." labelAs="span">
    {#snippet children(control)}
      <TagsInput value={['generative', 'art', 'plotter']} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} required={control.required} disabled />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Invalid"
  description="invalid=true applies a red border — use when the tag set fails overall form validation."
  usage={'<TagsInput bind:value={tags} invalid />'}
>
  <Field label="Required tags" description="No tags provided." labelAs="span" invalid required>
    {#snippet children(control)}
      <TagsInput value={[]} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} required={control.required} placeholder="At least one tag required" />
    {/snippet}
  </Field>
</DemoSection>
