<script lang="ts">
  import Field from '$lib/components/primitives/Field.svelte';
  import ToggleSwitch from '$lib/components/primitives/ToggleSwitch.svelte';
  import DemoSection from '../_DemoSection.svelte';

  let basic = $state(false);
  let labeled = $state(true);
  let loadingVal = $state(false);
  let loadingActive = $state(false);
  let xsVal = $state(true);
  let smVal = $state(true);
  let mdVal = $state(false);
  let roVal = $state(true);

  function simulateAsync() {
    if (loadingActive) return;
    loadingActive = true;
    setTimeout(() => {
      loadingVal = !loadingVal;
      loadingActive = false;
    }, 2000);
  }
</script>

<DemoSection
  title="Default"
  description="Binary on/off. The thumb slides across the track; the track turns accent when on."
  usage={'<ToggleSwitch bind:checked={v} onchange={handler} />'}
>
  <Field label="Auto-save" labelAs="span">
    {#snippet children(control)}
      <ToggleSwitch bind:checked={basic} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Status labels"
  description="labelOn and labelOff show text beside the track reflecting the current state. Useful when the field label alone does not make the on/off meaning obvious."
  usage={'<ToggleSwitch bind:checked={v} labelOn="On" labelOff="Off" />'}
>
  <Field label="Dark mode" labelAs="span">
    {#snippet children(control)}
      <ToggleSwitch bind:checked={labeled} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} labelOn="On" labelOff="Off" />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Loading — async pending state"
  description="loading=true shows a spinner and blocks interaction until the operation resolves. Click to trigger a 2-second simulated async save."
  usage={`<ToggleSwitch
  bind:checked={v}
  loading={saving}
  onchange={async (val) => {
    saving = true;
    await save(val);
    saving = false;
  }}
/>`}
>
  <Field
    label="Notifications"
    description={loadingActive ? 'Status: saving…' : `Status: ${loadingVal ? 'on' : 'off'}`}
    labelAs="span"
  >
    {#snippet children(control)}
      <ToggleSwitch
        checked={loadingVal}
        id={control.id}
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        loading={loadingActive}
        onchange={simulateAsync}
      />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Sizes"
  description="Three sizes. md (40×24px) matches button height. sm (30×18px) matches text line-height. xs (24×14px) for dense or inline contexts."
  usage={'<ToggleSwitch bind:checked={v} size="xs" />\n<ToggleSwitch bind:checked={v} size="sm" />\n<ToggleSwitch bind:checked={v} size="md" />'}
>
  <Field label="Extra-small" description="Size: xs" labelAs="span">
    {#snippet children(control)}
      <ToggleSwitch bind:checked={xsVal} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} size="xs" />
    {/snippet}
  </Field>
  <Field label="Small" description="Size: sm" labelAs="span">
    {#snippet children(control)}
      <ToggleSwitch bind:checked={smVal} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} size="sm" />
    {/snippet}
  </Field>
  <Field label="Medium" description="Size: md (default)" labelAs="span">
    {#snippet children(control)}
      <ToggleSwitch bind:checked={mdVal} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} size="md" />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Readonly"
  description="readonly=true shows the state but prevents any change. The control is still focusable and its state is readable by assistive technology."
  usage={'<ToggleSwitch checked={true} readonly />'}
>
  <Field label="Billing plan" description="Managed externally." labelAs="span">
    {#snippet children(control)}
      <ToggleSwitch checked={roVal} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} readonly labelOn="Active" labelOff="Inactive" />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Disabled"
  description="disabled=true prevents interaction and reduces opacity. Use for settings that are unavailable in the current context."
  usage={'<ToggleSwitch checked={true} disabled />'}
>
  <Field label="Advanced rendering" description="Requires Pro." labelAs="span">
    {#snippet children(control)}
      <ToggleSwitch checked={false} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} disabled />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Form integration"
  description="Providing a name prop renders a hidden checkbox that participates in native form submission."
  usage={'<ToggleSwitch bind:checked={v} name="feature" value="enabled" />'}
>
  <Field label="Subscribe to updates" labelAs="span">
    {#snippet children(control)}
      <ToggleSwitch bind:checked={basic} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} name="subscribe" value="yes" />
    {/snippet}
  </Field>
</DemoSection>
