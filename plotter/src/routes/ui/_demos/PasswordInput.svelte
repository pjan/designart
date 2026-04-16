<script lang="ts">
  import Field from '$lib/components/primitives/Field.svelte';
  import PasswordInput from '$lib/components/primitives/PasswordInput.svelte';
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
  <Field label="Password">
    {#snippet children(control)}
      <PasswordInput bind:value={basic} id={control.id} aria-describedby={control.describedBy} placeholder="Enter password…" />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Strength meter"
  description="strength=true shows a 4-segment bar below the input. Segments fill left-to-right as the password gets longer. Colour and label change at each threshold. Both colour and text are used — never colour alone."
  usage={'<PasswordInput bind:value={pwd} strength autocomplete="new-password" />'}
>
  <Field label="New password" description="Try typing to see the strength meter respond.">
    {#snippet children(control)}
      <PasswordInput
        bind:value={withStrength}
        id={control.id}
        aria-describedby={control.describedBy}
        strength
        autocomplete="new-password"
        placeholder="At least 16 chars for Strong…"
      />
    {/snippet}
  </Field>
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
  <Field label="Passphrase">
    {#snippet children(control)}
      <PasswordInput
        bind:value={customStrength}
        id={control.id}
        aria-describedby={control.describedBy}
        strength
        autocomplete="new-password"
        strengthLevels={[
          { minLength: 0, label: 'Too short', color: 'var(--red-500)' },
          { minLength: 12, label: 'Acceptable', color: 'var(--yellow-300)' },
          { minLength: 20, label: 'Strong', color: 'var(--green-500)' },
        ]}
        placeholder="20+ chars for Strong…"
      />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title='autocomplete="new-password"'
  description="Use new-password on registration and change-password forms. Signals to the browser and password managers that this is a field to save a new credential, not fill an existing one."
  usage={'<PasswordInput bind:value={pwd} autocomplete="new-password" />'}
>
  <Field label="Password">
    {#snippet children(control)}
      <PasswordInput bind:value={newPwd} id={control.id} aria-describedby={control.describedBy} autocomplete="new-password" placeholder="New password…" />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Suppress password managers"
  description="ignorePasswordManagers=true adds data attributes that suppress 1Password, LastPass, Bitwarden, and Dashlane. Use for non-credential fields like API keys, PINs, or invite codes where password manager autofill is counterproductive."
  usage={'<PasswordInput bind:value={apiKey} ignorePasswordManagers autocomplete="off" />'}
>
  <Field label="API key">
    {#snippet children(control)}
      <PasswordInput
        bind:value={basic}
        id={control.id}
        aria-describedby={control.describedBy}
        ignorePasswordManagers
        autocomplete="off"
        placeholder="Paste or type your API key…"
      />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="States"
  description="disabled, readonly, and invalid each follow the same pattern as other input controls."
  usage={`<PasswordInput disabled />
<PasswordInput readonly value="••••••••" />
<PasswordInput invalid />`}
>
  <Field label="Disabled">
    {#snippet children(control)}
      <PasswordInput value="hunter2" id={control.id} aria-describedby={control.describedBy} disabled />
    {/snippet}
  </Field>
  <Field label="Readonly">
    {#snippet children(control)}
      <PasswordInput value="hunter2" id={control.id} aria-describedby={control.describedBy} readonly />
    {/snippet}
  </Field>
  <Field label="Invalid" invalid>
    {#snippet children(control)}
      <PasswordInput bind:value={basic} id={control.id} aria-describedby={control.describedBy} invalid={control.invalid} placeholder="Incorrect password" />
    {/snippet}
  </Field>
</DemoSection>
