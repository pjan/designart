<script lang="ts">
  import PinInput from '$lib/components/primitives/PinInput.svelte';
  import ControlGroup from '$lib/components/primitives/ControlGroup.svelte';
  import DemoSection from '../_DemoSection.svelte';

  let basic = $state('');
  let pin = $state('');
  let otp = $state('');
  let grouped = $state('');
  let alpha = $state('');
  let partial = $state('123');
  let completed = $state('');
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
  <ControlGroup label="Code — {basic || 'empty'}">
    <PinInput bind:value={basic} />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="PIN (4-digit, masked)"
  description="length={4} reduces the slot count. mask=true renders each entered character as a dot, preventing shoulder-surfing."
  usage={'<PinInput bind:value={pin} length={4} mask />'}
>
  <ControlGroup label="PIN">
    <PinInput bind:value={pin} length={4} mask />
  </ControlGroup>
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
  <ControlGroup label="Verification code — {completedMsg || otp || 'empty'}">
    <PinInput
      bind:value={otp}
      otp
      onComplete={handleComplete}
    />
  </ControlGroup>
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
  <ControlGroup label="Code — {grouped || 'empty'}">
    <PinInput bind:value={grouped} length={6} groups={[3, 3]} separator="—" />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Alphanumeric"
  description="type=alphanumeric accepts letters and digits. Numeric keys and letter keys both fill slots. Use a pattern prop for finer-grained control."
  usage={'<PinInput bind:value={code} type="alphanumeric" length={8} />'}
>
  <ControlGroup label="Code — {alpha || 'empty'}">
    <PinInput bind:value={alpha} type="alphanumeric" length={8} />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Pre-filled value"
  description="Pass an initial value to pre-fill slots. The component distributes characters left-to-right."
  usage={'<PinInput bind:value={code} />'}
>
  <ControlGroup label="Partial — {partial}">
    <PinInput bind:value={partial} />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Invalid"
  description="invalid=true shows a red border on all slots and sets aria-invalid. Use alongside an error message above or below the component."
  usage={'<PinInput bind:value={code} invalid />'}
>
  <ControlGroup label="Incorrect code">
    <PinInput value="999999" invalid />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Disabled"
  description="disabled=true prevents all interaction on every slot."
  usage={'<PinInput value="123456" disabled />'}
>
  <ControlGroup label="Locked">
    <PinInput value="123456" disabled />
  </ControlGroup>
</DemoSection>
