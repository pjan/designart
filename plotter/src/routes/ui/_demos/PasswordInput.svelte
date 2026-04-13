<script lang="ts">
  import PasswordInput from '$lib/components/primitives/PasswordInput.svelte';
  import ControlGroup from '$lib/components/primitives/ControlGroup.svelte';
  import DemoSection from '../_DemoSection.svelte';

  let basic = $state('');
  let withStrength = $state('');
  let customStrength = $state('');
  let newPwd = $state('');
</script>

<DemoSection
  title="Default"
  description="Password input with show/hide toggle. The eye button toggles the input between type=password and type=text. autocomplete defaults to current-password."
  usage={'<PasswordInput bind:value={pwd} />'}
>
  <ControlGroup label="Password">
    <PasswordInput bind:value={basic} placeholder="Enter password…" />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Strength meter"
  description="strength=true shows a 4-segment bar below the input. Segments fill left-to-right as the password gets longer. Colour and label change at each threshold. Both colour and text are used — never colour alone."
  usage={'<PasswordInput bind:value={pwd} strength autocomplete="new-password" />'}
>
  <ControlGroup label="New password — try typing">
    <PasswordInput
      bind:value={withStrength}
      strength
      autocomplete="new-password"
      placeholder="At least 16 chars for Strong…"
    />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Custom strength thresholds"
  description="Override the default 4-level thresholds by passing a strengthLevels array. Levels are sorted automatically by minLength. The number of segments matches the number of levels."
  usage={`<PasswordInput
  bind:value={pwd}
  strength
  strengthLevels={[
    { minLength: 0,  label: 'Too short', color: 'var(--red-500)'   },
    { minLength: 12, label: 'Acceptable', color: 'var(--yellow-300)' },
    { minLength: 20, label: 'Strong',    color: 'var(--green-500)'  },
  ]}
/>`}
>
  <ControlGroup label="Passphrase">
    <PasswordInput
      bind:value={customStrength}
      strength
      autocomplete="new-password"
      strengthLevels={[
        { minLength: 0, label: 'Too short', color: 'var(--red-500)' },
        { minLength: 12, label: 'Acceptable', color: 'var(--yellow-300)' },
        { minLength: 20, label: 'Strong', color: 'var(--green-500)' },
      ]}
      placeholder="20+ chars for Strong…"
    />
  </ControlGroup>
</DemoSection>

<DemoSection
  title='autocomplete="new-password"'
  description="Use new-password on registration and change-password forms. Signals to the browser and password managers that this is a field to save a new credential, not fill an existing one."
  usage={'<PasswordInput bind:value={pwd} autocomplete="new-password" />'}
>
  <ControlGroup label="Choose a new password">
    <PasswordInput bind:value={newPwd} autocomplete="new-password" placeholder="New password…" />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Suppress password managers"
  description="ignorePasswordManagers=true adds data attributes that suppress 1Password, LastPass, Bitwarden, and Dashlane. Use for non-credential fields like API keys, PINs, or invite codes where password manager autofill is counterproductive."
  usage={'<PasswordInput bind:value={apiKey} ignorePasswordManagers autocomplete="off" />'}
>
  <ControlGroup label="API key">
    <PasswordInput
      bind:value={basic}
      ignorePasswordManagers
      autocomplete="off"
      placeholder="Paste or type your API key…"
    />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="States"
  description="disabled, readonly, and invalid each follow the same pattern as other input controls."
  usage={`<PasswordInput disabled />
<PasswordInput readonly value="••••••••" />
<PasswordInput invalid />`}
>
  <ControlGroup label="Disabled">
    <PasswordInput value="hunter2" disabled />
  </ControlGroup>
  <ControlGroup label="Readonly">
    <PasswordInput value="hunter2" readonly />
  </ControlGroup>
  <ControlGroup label="Invalid">
    <PasswordInput bind:value={basic} invalid placeholder="Incorrect password" />
  </ControlGroup>
</DemoSection>
