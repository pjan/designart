<script lang="ts">
  import TagsInput from '$lib/components/primitives/TagsInput.svelte';
  import ControlGroup from '$lib/components/primitives/ControlGroup.svelte';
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
  <ControlGroup label="Tags — {basic.length} tag{basic.length !== 1 ? 's' : ''}">
    <TagsInput bind:value={basic} placeholder="Add tags…" />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Pre-filled value"
  description="Pass an initial value array. Tags are independently removable."
  usage={'<TagsInput bind:value={tags} />'}
>
  <ControlGroup label="Field types">
    <TagsInput bind:value={prefilled} />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Max tags"
  description={'max={n} blocks adding more tags once the limit is reached. oninvalid fires when the limit is hit.'}
  usage={`<TagsInput bind:value={tags} max={3} />`}
>
  <ControlGroup label="Colours (max 3) — {maxTags.length}/3">
    <TagsInput bind:value={maxTags} max={3} placeholder="3 tags max…" />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Custom delimiter"
  description="delimiter changes the character(s) that auto-commit a tag. Accepts a string (single delimiter) or string[] (multiple). Enter always commits regardless of delimiter."
  usage={'<TagsInput bind:value={tags} delimiter=";" />'}
>
  <ControlGroup label="Categories (semicolon-delimited)">
    <TagsInput
      bind:value={semicolonTags}
      delimiter=";"
      placeholder="Type then press ; or Enter…"
    />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Custom validate"
  description="validate receives the pending tag and the current tag array. Return false to reject. Useful for minimum length, pattern matching, or checking against an allow-list."
  usage={`<TagsInput
  bind:value={tags}
  validate={(tag) => tag.length >= 3}
/>`}
>
  <ControlGroup label="Tags (3+ characters only)">
    <TagsInput
      bind:value={validateTags}
      validate={(tag) => tag.length >= 3}
      placeholder="Min 3 characters per tag…"
    />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Add on blur"
  description="addOnBlur=true commits the pending input text when focus leaves the field — useful in forms where the user might Tab away without pressing Enter."
  usage={'<TagsInput bind:value={tags} addOnBlur />'}
>
  <ControlGroup label="Keywords (commits on Tab/click-away)">
    <TagsInput bind:value={blurTags} addOnBlur placeholder="Type then click elsewhere…" />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Paste splitting"
  description="Pasting comma-separated text automatically splits it into individual tags. The delimiter prop controls the split character."
  usage={'<TagsInput bind:value={tags} />'}
>
  <ControlGroup label="Try pasting: red,green,blue">
    <TagsInput bind:value={pasteTags} placeholder="Paste a comma-separated list…" />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Readonly"
  description="readonly=true shows existing tags without X buttons and blocks input. Use for display-only tag lists that should look like a form field."
  usage={'<TagsInput value={["a", "b"]} readonly />'}
>
  <ControlGroup label="Applied filters">
    <TagsInput value={['high-contrast', 'dark-mode', 'reduced-motion']} readonly />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Disabled"
  description="disabled=true prevents all interaction and reduces opacity."
  usage={'<TagsInput value={["a", "b"]} disabled />'}
>
  <ControlGroup label="Keywords (locked)">
    <TagsInput value={['generative', 'art', 'plotter']} disabled />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Invalid"
  description="invalid=true applies a red border — use when the tag set fails overall form validation."
  usage={'<TagsInput bind:value={tags} invalid />'}
>
  <ControlGroup label="Required tags (none provided)">
    <TagsInput value={[]} invalid placeholder="At least one tag required" />
  </ControlGroup>
</DemoSection>
