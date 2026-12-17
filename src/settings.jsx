/** Choice between aligning a group of buttons to the left or right */
function AlignmentSetting({ label, name, onChange, value }) {
  return (
    <div aria-label={label} class="flex gap-x-3 items-center" role="radiogroup">
      {label}:
      {['left', 'right'].map((side) => (
        <label class="setting" key={side}>
          <input
            checked={value === side}
            name={name}
            onInput={() => onChange(side)}
            type="radio"
            value={side}
          />
          {side}
        </label>
      ))}
    </div>
  );
}

function CheckboxSetting({ label, onChange, value }) {
  return (
    <label class="self-start setting">
      {label}:
      <input checked={value} onInput={() => onChange(!value)} type="checkbox" />
    </label>
  );
}

/**
 * @param {object} props
 * @param {import('preact').Ref<HTMLFormElement>} props.formRef
 * @param {(key: string, value: string | boolean) => void} props.onChange
 * @param {() => void} props.onDone
 * @param {ReturnType<typeof import('./lib/options').loadOptions>} props.options
 */
export function Settings({ formRef, onChange, onDone, options }) {
  const onSubmit = (event) => {
    // Without this, submitting the form reloads the page and loses the dice
    event.preventDefault();
    onDone();
  };

  const onKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onDone();
    }
  };

  /** Connects a setting to the option it changes */
  const bind = (key) => ({
    onChange: (value) => onChange(key, value),
    value: options[key],
  });

  return (
    <form
      aria-label="Settings"
      class="flex flex-col gap-y-2 outline-none safe-area-padding"
      onKeyDown={onKeyDown}
      onSubmit={onSubmit}
      ref={formRef}
      tabIndex={-1}
    >
      <AlignmentSetting
        label="Align dice buttons"
        name="align-dice-buttons"
        {...bind('alignAddDiceButtons')}
      />
      <CheckboxSetting
        label="Reverse dice buttons"
        {...bind('reverseAddDiceButtons')}
      />
      <AlignmentSetting
        label="Align control buttons"
        name="align-dice-controls"
        {...bind('alignDiceControls')}
      />
      <CheckboxSetting
        label="Reverse control buttons"
        {...bind('reverseDiceControls')}
      />
      <button class="button-primary" type="submit">
        Done
      </button>
    </form>
  );
}
