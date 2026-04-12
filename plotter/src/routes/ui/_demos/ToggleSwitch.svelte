<script lang="ts">
  import ToggleSwitch from '$lib/components/primitives/ToggleSwitch.svelte';
  import ControlGroup from '$lib/components/primitives/ControlGroup.svelte';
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
  <ControlGroup label="Auto-save">
    <ToggleSwitch bind:checked={basic} />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Status labels"
  description="labelOn and labelOff show text beside the track reflecting the current state. Useful when the ControlGroup label alone does not make the on/off meaning obvious."
  usage={'<ToggleSwitch bind:checked={v} labelOn="On" labelOff="Off" />'}
>
  <ControlGroup label="Dark mode">
    <ToggleSwitch bind:checked={labeled} labelOn="On" labelOff="Off" />
  </ControlGroup>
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
  <ControlGroup label="Notifications — {loadingActive ? 'saving…' : loadingVal ? 'on' : 'off'}">
    <ToggleSwitch
      checked={loadingVal}
      loading={loadingActive}
      onchange={simulateAsync}
    />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Sizes"
  description="Three sizes. md (40×24px) matches button height. sm (30×18px) matches text line-height. xs (24×14px) for dense or inline contexts."
  usage={'<ToggleSwitch bind:checked={v} size="xs" />\n<ToggleSwitch bind:checked={v} size="sm" />\n<ToggleSwitch bind:checked={v} size="md" />'}
>
  <ControlGroup label="Extra-small (xs)">
    <ToggleSwitch bind:checked={xsVal} size="xs" />
  </ControlGroup>
  <ControlGroup label="Small (sm)">
    <ToggleSwitch bind:checked={smVal} size="sm" />
  </ControlGroup>
  <ControlGroup label="Medium (md, default)">
    <ToggleSwitch bind:checked={mdVal} size="md" />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Readonly"
  description="readonly=true shows the state but prevents any change. The control is still focusable and its state is readable by assistive technology."
  usage={'<ToggleSwitch checked={true} readonly />'}
>
  <ControlGroup label="Billing plan (managed externally)">
    <ToggleSwitch checked={roVal} readonly labelOn="Active" labelOff="Inactive" />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Disabled"
  description="disabled=true prevents interaction and reduces opacity. Use for settings that are unavailable in the current context."
  usage={'<ToggleSwitch checked={true} disabled />'}
>
  <ControlGroup label="Advanced rendering (requires Pro)">
    <ToggleSwitch checked={false} disabled />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Form integration"
  description="Providing a name prop renders a hidden checkbox that participates in native form submission."
  usage={'<ToggleSwitch bind:checked={v} name="feature" value="enabled" />'}
>
  <ControlGroup label="Subscribe to updates">
    <ToggleSwitch bind:checked={basic} name="subscribe" value="yes" />
  </ControlGroup>
</DemoSection>
