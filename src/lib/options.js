const STORAGE_KEY = 'mexitechie-dice-roller:options';

const defaultOptions = {
  alignAddDiceButtons: 'right',
  reverseAddDiceButtons: false,
  alignDiceControls: 'right',
  reverseDiceControls: true,
};

const isAlignment = (value) => value === 'left' || value === 'right';
const isBoolean = (value) => typeof value === 'boolean';

const validators = {
  alignAddDiceButtons: isAlignment,
  reverseAddDiceButtons: isBoolean,
  alignDiceControls: isAlignment,
  reverseDiceControls: isBoolean,
};

/** Saved options, using the default for any that are missing or invalid */
export function loadOptions() {
  const options = { ...defaultOptions };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {};
    for (const key of Object.keys(options)) {
      if (validators[key](saved[key])) {
        options[key] = saved[key];
      }
    }
  } catch {
    // Storage is blocked or its contents are corrupt; use the defaults
  }
  return options;
}

/** @param {typeof defaultOptions} options */
export function saveOptions(options) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(options));
  } catch {
    // Storage is blocked or full; options still apply until the page reloads
  }
}
