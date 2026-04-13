import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import TagsInput from '../../src/lib/components/primitives/TagsInput.svelte';

describe('TagsInput — structure', () => {
  it('renders a .tags-input container', () => {
    const { container } = render(TagsInput);
    expect(container.querySelector('.tags-input')).toBeTruthy();
  });

  it('has role="group"', () => {
    const { container } = render(TagsInput);
    expect(container.querySelector('.tags-input')!.getAttribute('role')).toBe('group');
  });

  it('renders a .tags-input-field text input', () => {
    const { container } = render(TagsInput);
    expect(container.querySelector('.tags-input-field')).toBeTruthy();
  });

  it('renders correct number of tags from initial value', () => {
    const { container } = render(TagsInput, {
      props: { value: ['red', 'green', 'blue'] },
    });
    expect(container.querySelectorAll('.tag').length).toBe(3);
  });

  it('renders tag text', () => {
    const { container } = render(TagsInput, { props: { value: ['hello'] } });
    expect(container.querySelector('.tag-text')!.textContent).toBe('hello');
  });
});

describe('TagsInput — tag creation (Enter)', () => {
  it('Enter with text calls onchange with new tag appended', async () => {
    const onchange = vi.fn();
    const { container } = render(TagsInput, { props: { onchange } });
    const input = container.querySelector('.tags-input-field')!;
    await fireEvent.input(input, { target: { value: 'hello' } });
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(onchange).toHaveBeenCalledWith(['hello']);
  });

  it('Enter calls onadd with the new tag', async () => {
    const onadd = vi.fn();
    const { container } = render(TagsInput, { props: { onadd } });
    const input = container.querySelector('.tags-input-field')!;
    await fireEvent.input(input, { target: { value: 'hello' } });
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(onadd).toHaveBeenCalledWith('hello');
  });

  it('Enter trims whitespace from the input', async () => {
    const onchange = vi.fn();
    const { container } = render(TagsInput, { props: { onchange } });
    const input = container.querySelector('.tags-input-field')!;
    await fireEvent.input(input, { target: { value: '  hello  ' } });
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(onchange).toHaveBeenCalledWith(['hello']);
  });

  it('Enter with empty input does nothing', async () => {
    const onchange = vi.fn();
    const { container } = render(TagsInput, { props: { onchange } });
    const input = container.querySelector('.tags-input-field')!;
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(onchange).not.toHaveBeenCalled();
  });
});

describe('TagsInput — tag creation (delimiter)', () => {
  it('typing comma triggers tag creation', async () => {
    const onchange = vi.fn();
    const { container } = render(TagsInput, { props: { onchange } });
    const input = container.querySelector('.tags-input-field')!;
    await fireEvent.input(input, { target: { value: 'hello,' } });
    expect(onchange).toHaveBeenCalledWith(['hello']);
  });

  it('custom delimiter triggers tag creation', async () => {
    const onchange = vi.fn();
    const { container } = render(TagsInput, {
      props: { delimiter: ';', onchange },
    });
    const input = container.querySelector('.tags-input-field')!;
    await fireEvent.input(input, { target: { value: 'hello;' } });
    expect(onchange).toHaveBeenCalledWith(['hello']);
  });
});

describe('TagsInput — duplicate prevention', () => {
  it('duplicate tag is silently rejected and calls oninvalid', async () => {
    const oninvalid = vi.fn();
    const onchange = vi.fn();
    const { container } = render(TagsInput, {
      props: { value: ['red'], oninvalid, onchange },
    });
    const input = container.querySelector('.tags-input-field')!;
    await fireEvent.input(input, { target: { value: 'red' } });
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(onchange).not.toHaveBeenCalled();
    expect(oninvalid).toHaveBeenCalledWith('red');
  });

  it('allowDuplicates=true permits duplicate tags', async () => {
    const onchange = vi.fn();
    const { container } = render(TagsInput, {
      props: { value: ['red'], allowDuplicates: true, onchange },
    });
    const input = container.querySelector('.tags-input-field')!;
    await fireEvent.input(input, { target: { value: 'red' } });
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(onchange).toHaveBeenCalledWith(['red', 'red']);
  });
});

describe('TagsInput — max limit', () => {
  it('adding beyond max calls oninvalid and does not change value', async () => {
    const oninvalid = vi.fn();
    const onchange = vi.fn();
    const { container } = render(TagsInput, {
      props: { value: ['a', 'b'], max: 2, oninvalid, onchange },
    });
    const input = container.querySelector('.tags-input-field')!;
    await fireEvent.input(input, { target: { value: 'c' } });
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(onchange).not.toHaveBeenCalled();
    expect(oninvalid).toHaveBeenCalledWith('c');
  });
});

describe('TagsInput — custom validate', () => {
  it('validate function can block a tag and calls oninvalid', async () => {
    const oninvalid = vi.fn();
    const onchange = vi.fn();
    const { container } = render(TagsInput, {
      props: {
        validate: (tag) => tag.length >= 3,
        oninvalid,
        onchange,
      },
    });
    const input = container.querySelector('.tags-input-field')!;
    await fireEvent.input(input, { target: { value: 'ab' } });
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(onchange).not.toHaveBeenCalled();
    expect(oninvalid).toHaveBeenCalledWith('ab');
  });

  it('validate function allows a valid tag', async () => {
    const onchange = vi.fn();
    const { container } = render(TagsInput, {
      props: { validate: (tag) => tag.length >= 3, onchange },
    });
    const input = container.querySelector('.tags-input-field')!;
    await fireEvent.input(input, { target: { value: 'abc' } });
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(onchange).toHaveBeenCalledWith(['abc']);
  });
});

describe('TagsInput — tag removal', () => {
  it('Backspace on empty input removes last tag', async () => {
    const onchange = vi.fn();
    const onremove = vi.fn();
    const { container } = render(TagsInput, {
      props: { value: ['red', 'green'], onchange, onremove },
    });
    const input = container.querySelector('.tags-input-field')!;
    await fireEvent.keyDown(input, { key: 'Backspace' });
    expect(onchange).toHaveBeenCalledWith(['red']);
    expect(onremove).toHaveBeenCalledWith('green', 1);
  });

  it('Backspace with text in input does NOT remove a tag', async () => {
    const onchange = vi.fn();
    const { container } = render(TagsInput, {
      props: { value: ['red'], onchange },
    });
    const input = container.querySelector('.tags-input-field')!;
    await fireEvent.input(input, { target: { value: 'g' } });
    await fireEvent.keyDown(input, { key: 'Backspace' });
    expect(onchange).not.toHaveBeenCalled();
  });

  it('clicking the remove button removes that tag', async () => {
    const onchange = vi.fn();
    const { container } = render(TagsInput, {
      props: { value: ['red', 'green'], onchange },
    });
    const removeBtn = container.querySelector('[aria-label="Remove red"]')!;
    await fireEvent.click(removeBtn);
    expect(onchange).toHaveBeenCalledWith(['green']);
  });
});

describe('TagsInput — paste', () => {
  it('paste splits by delimiter and adds all valid tags', async () => {
    const onchange = vi.fn();
    const { container } = render(TagsInput, { props: { onchange } });
    await fireEvent.paste(container.querySelector('.tags-input-field')!, {
      clipboardData: { getData: () => 'red,green,blue' },
    });
    expect(onchange).toHaveBeenLastCalledWith(['red', 'green', 'blue']);
  });

  it('paste respects max limit', async () => {
    const onchange = vi.fn();
    const { container } = render(TagsInput, { props: { max: 2, onchange } });
    await fireEvent.paste(container.querySelector('.tags-input-field')!, {
      clipboardData: { getData: () => 'a,b,c' },
    });
    // Only 2 tags should be added due to max
    const lastCall = onchange.mock.calls[onchange.mock.calls.length - 1]![0];
    expect(lastCall.length).toBeLessThanOrEqual(2);
  });
});

describe('TagsInput — states', () => {
  it('does not have .is-disabled by default', () => {
    const { container } = render(TagsInput);
    expect(container.querySelector('.tags-input.is-disabled')).toBeFalsy();
  });

  it('has .is-disabled when disabled=true', () => {
    const { container } = render(TagsInput, { props: { disabled: true } });
    expect(container.querySelector('.tags-input.is-disabled')).toBeTruthy();
  });

  it('input is disabled when disabled=true', () => {
    const { container } = render(TagsInput, { props: { disabled: true } });
    expect((container.querySelector('.tags-input-field') as HTMLInputElement).disabled).toBe(true);
  });

  it('no remove buttons when disabled', () => {
    const { container } = render(TagsInput, {
      props: { value: ['red'], disabled: true },
    });
    expect(container.querySelector('.tag-remove')).toBeFalsy();
  });

  it('no remove buttons when readonly', () => {
    const { container } = render(TagsInput, {
      props: { value: ['red'], readonly: true },
    });
    expect(container.querySelector('.tag-remove')).toBeFalsy();
  });

  it('has .is-invalid when invalid=true', () => {
    const { container } = render(TagsInput, { props: { invalid: true } });
    expect(container.querySelector('.tags-input.is-invalid')).toBeTruthy();
  });
});

describe('TagsInput — addOnBlur', () => {
  it('addOnBlur=true adds pending input text on blur', async () => {
    const onchange = vi.fn();
    const { container } = render(TagsInput, { props: { addOnBlur: true, onchange } });
    const input = container.querySelector('.tags-input-field')!;
    await fireEvent.input(input, { target: { value: 'hello' } });
    await fireEvent.blur(input);
    expect(onchange).toHaveBeenCalledWith(['hello']);
  });

  it('addOnBlur=false (default) does NOT add on blur', async () => {
    const onchange = vi.fn();
    const { container } = render(TagsInput, { props: { onchange } });
    const input = container.querySelector('.tags-input-field')!;
    await fireEvent.input(input, { target: { value: 'hello' } });
    await fireEvent.blur(input);
    expect(onchange).not.toHaveBeenCalled();
  });
});

describe('TagsInput — form integration', () => {
  it('renders no hidden input when name is not set', () => {
    const { container } = render(TagsInput);
    expect(container.querySelector('input[type="hidden"]')).toBeFalsy();
  });

  it('renders a hidden input when name is set', () => {
    const { container } = render(TagsInput, { props: { name: 'tags' } });
    expect(container.querySelector('input[type="hidden"]')).toBeTruthy();
  });

  it('hidden input has the correct name and comma-joined value', () => {
    const { container } = render(TagsInput, {
      props: { name: 'tags', value: ['red', 'green'] },
    });
    const hidden = container.querySelector('input[type="hidden"]') as HTMLInputElement;
    expect(hidden.name).toBe('tags');
    expect(hidden.value).toBe('red,green');
  });
});
