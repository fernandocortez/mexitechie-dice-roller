import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { loadOptions, saveOptions } from '../src/lib/options.js';

const KEY = 'mexitechie-dice-roller:options';
const defaults = {
  alignAddDiceButtons: 'right',
  reverseAddDiceButtons: false,
  alignDiceControls: 'right',
  reverseDiceControls: true,
};

let saved;
function setStorage(storage) {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    ...storage,
  });
}

beforeEach(() => {
  saved = new Map();
  setStorage({
    value: {
      getItem: (key) => saved.get(key) ?? null,
      setItem: (key, value) => saved.set(key, value),
    },
  });
});

test('uses the defaults when nothing is saved', () => {
  assert.deepEqual(loadOptions(), defaults);
});

test('loads what was saved', () => {
  const options = {
    alignAddDiceButtons: 'left',
    reverseAddDiceButtons: true,
    alignDiceControls: 'left',
    reverseDiceControls: false,
  };
  saveOptions(options);
  assert.deepEqual(loadOptions(), options);
});

test('uses the defaults when saved data is damaged', () => {
  for (const value of ['{bad', 'null', '5', '[]', '"text"']) {
    saved.set(KEY, value);
    assert.deepEqual(loadOptions(), defaults, value);
  }
});

test('keeps valid settings and ignores invalid or unknown ones', () => {
  saved.set(
    KEY,
    '{"alignDiceControls":"left","reverseDiceControls":"no","extra":1}'
  );
  assert.deepEqual(loadOptions(), { ...defaults, alignDiceControls: 'left' });
});

test('still works when the browser blocks storage', () => {
  setStorage({
    get() {
      throw new Error('Blocked');
    },
  });
  assert.deepEqual(loadOptions(), defaults);
  assert.doesNotThrow(() => saveOptions(defaults));
});
