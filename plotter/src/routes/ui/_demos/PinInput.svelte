<script lang="ts">
  import Field from '$lib/components/primitives/Field.svelte';
  import PinInput from '$lib/components/primitives/PinInput.svelte';
  import DemoSection from '../_DemoSection.svelte';

  let basic = $state('');
  let pin = $state('');
  let otp = $state('');
  let grouped = $state('');
  let alpha = $state('');
  let partial = $state('123');
  let completedMsg = $state('');

  function handleComplete(v: string) {
    completedMsg = `Complete: ${v}`;
    setTimeout(() => (completedMsg = ''), 2000);
  }
</script>

<DemoSection
  title="Default — 6-digit numeric"
  description="Auto-advance on each digit, Backspace moves to the previous slot and clears it, arrow keys navigate, paste distributes digits across slots."
  usage={'<PinInput bind:value={code} />'}
>
  <Field label="Code" description="Current value: {basic || 'empty'}" labelAs="span">
    {#snippet children(control)}
      <PinInput bind:value={basic} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="PIN (4-digit, masked)"
  description="length={4} reduces the slot count. mask=true renders each entered character as a dot, preventing shoulder-surfing."
  usage={'<PinInput bind:value={pin} length={4} mask />'}
>
  <Field label="PIN" labelAs="span">
    {#snippet children(control)}
      <PinInput bind:value={pin} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} length={4} mask />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="OTP — with autocomplete"
  description="otp=true sets autocomplete=one-time-code on every slot, enabling browsers and iOS to auto-fill SMS codes. onComplete fires when all 6 digits are entered."
  usage={`<PinInput
  bind:value={code}
  otp
  onComplete={(v) => verify(v)}
/>`}
>
  <Field
    label="Verification code"
    description={completedMsg || `Current value: ${otp || 'empty'}`}
    labelAs="span"
  >
    {#snippet children(control)}
      <PinInput
        bind:value={otp}
        id={control.id}
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        otp
        onComplete={handleComplete}
      />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Grouped with separator"
  description="groups splits the slots into visual sections. The separator string appears between each group. Groups must sum to length."
  usage={`<PinInput
  bind:value={code}
  length={6}
  groups={[3, 3]}
  separator="—"
/>`}
>
  <Field label="Code" description="Current value: {grouped || 'empty'}" labelAs="span">
    {#snippet children(control)}
      <PinInput bind:value={grouped} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} length={6} groups={[3, 3]} separator="—" />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Alphanumeric"
  description="type=alphanumeric accepts letters and digits. Numeric keys and letter keys both fill slots. Use a pattern prop for finer-grained control."
  usage={'<PinInput bind:value={code} type="alphanumeric" length={8} />'}
>
  <Field label="Code" description="Current value: {alpha || 'empty'}" labelAs="span">
    {#snippet children(control)}
      <PinInput bind:value={alpha} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} type="alphanumeric" length={8} />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Pre-filled value"
  description="Pass an initial value to pre-fill slots. The component distributes characters left-to-right."
  usage={'<PinInput bind:value={code} />'}
>
  <Field label="Code" description="Pre-filled value: {partial}" labelAs="span">
    {#snippet children(control)}
      <PinInput bind:value={partial} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Invalid"
  description="invalid=true shows a red border on all slots and sets aria-invalid. Use alongside an error message above or below the component."
  usage={'<PinInput bind:value={code} invalid />'}
>
  <Field label="Incorrect code" labelAs="span" invalid>
    {#snippet children(control)}
      <PinInput value="999999" id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Disabled"
  description="disabled=true prevents all interaction on every slot."
  usage='<PinInput value="123456" disabled />'
>
  <Field label="Locked" labelAs="span">
    {#snippet children(control)}
      <PinInput value="123456" id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} disabled />
    {/snippet}
  </Field>
</DemoSection>
