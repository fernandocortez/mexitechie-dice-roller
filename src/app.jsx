import { computed, signal } from '@preact/signals';
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { Die } from './lib/Die';
import { getDiceResults, getDieRoll } from './lib/generators';
import { loadOptions, saveOptions } from './lib/options';
import { Settings } from './settings';

/** @readonly @type {number[]} */
const polyhedrals = [4, 6, 8, 10, 12, 20, 30, 100];

/** Settings get their own history entry so the back button closes them */
const isViewOptionsEntry = () => history.state?.isViewOptions === true;

/** Classes for a button row that can be aligned left/right and reversed */
const buttonGroupClass = (align, reverse, wrap = false) =>
  [
    'flex',
    wrap && 'flex-wrap',
    'gap-2',
    ((!reverse && align === 'right') || (reverse && align === 'left')) &&
      'justify-end',
    reverse && 'flex-row-reverse',
  ]
    .filter(Boolean)
    .join(' ');

const dice = signal([]);
const isViewOptionsShown = signal(isViewOptionsEntry());
const options = signal(loadOptions());

const results = computed(() => dice.value.map((die) => die.result));
const total = computed(() =>
  results.value.reduce((acc, result) => acc + result, 0)
);
const max = computed(() =>
  results.value.length === 0 ? 0 : Math.max(...results.value)
);
const min = computed(() =>
  results.value.length === 0 ? 0 : Math.min(...results.value)
);

/** @param {number} sides The number of sides new die has */
const addDie = (sides) => {
  const result = getDieRoll(sides);
  dice.value = [...dice.value, new Die(sides, result)];
};

/** @param {number} index The index of the die in the array to be re-rolled */
const rollDie = (index) => {
  const die = dice.value[index];
  const result = getDieRoll(die.sides);
  dice.value = dice.value.map((d, i) =>
    i === index ? die.updateResult(result) : d
  );
};

const rollAllDice = () => {
  const diceSides = dice.value.map((die) => die.sides);
  const newDiceResults = getDiceResults(diceSides);
  dice.value = dice.value.map((die, index) =>
    die.updateResult(newDiceResults[index])
  );
};

const clearDice = () => {
  dice.value = [];
};

const openViewOptions = () => {
  history.pushState({ isViewOptions: true }, '');
  isViewOptionsShown.value = true;
};

const closeViewOptions = () => {
  isViewOptionsShown.value = false;
  history.back();
};

const updateOption = (key, value) => {
  const newOptions = { ...options.value, [key]: value };
  options.value = newOptions;
  saveOptions(newOptions);
};

export function App() {
  const diceListRef = useRef(null);
  const viewOptionsButtonRef = useRef(null);
  const viewOptionsFormRef = useRef(null);
  const previousDiceCount = useRef(0);
  const removedIndex = useRef(null);
  const isFirstRender = useRef(true);

  const diceCount = dice.value.length;
  const showingOptions = isViewOptionsShown.value;

  useLayoutEffect(() => {
    const list = diceListRef.current;
    if (diceCount > previousDiceCount.current) {
      // Show the new die, which is added at the end of the list
      list.scrollTop = list.scrollHeight;
    } else if (removedIndex.current !== null) {
      // Move focus to the next die, as the focused button may be gone
      const next = list.children[Math.min(removedIndex.current, diceCount - 1)];
      (next?.lastElementChild ?? list).focus();
    }
    previousDiceCount.current = diceCount;
    removedIndex.current = null;
  }, [diceCount]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const target = showingOptions
      ? viewOptionsFormRef.current
      : viewOptionsButtonRef.current;
    target.focus();
  }, [showingOptions]);

  useEffect(() => {
    const onPopState = () => {
      isViewOptionsShown.value = isViewOptionsEntry();
    };
    addEventListener('popstate', onPopState);
    return () => removeEventListener('popstate', onPopState);
  }, []);

  /** @param {number} index The index of the die in the array to be removed */
  const removeDie = (index) => {
    removedIndex.current = index;
    dice.value = dice.value.filter((_, i) => i !== index);
  };

  if (showingOptions) {
    return (
      <Settings
        formRef={viewOptionsFormRef}
        onChange={updateOption}
        onDone={closeViewOptions}
        options={options.value}
      />
    );
  }

  return (
    <article
      class="gap-y-4 grid h-dvh items-start safe-area-padding"
      style={{ gridTemplateRows: 'auto minmax(0, 1fr) auto auto auto' }}
    >
      <section
        aria-atomic="true"
        aria-live="polite"
        class="flex gap-2 justify-center"
      >
        <div>Total: {total}</div>
        <div aria-hidden="true">|</div>
        <div>Max:&nbsp;{max}</div>
        <div aria-hidden="true">|</div>
        <div>Min:&nbsp;{min}</div>
      </section>

      <section
        aria-label="Dice"
        class="content-start flex flex-wrap gap-2 outline-none overflow-y-auto self-stretch"
        ref={diceListRef}
        tabIndex={-1}
      >
        {diceCount === 0 ? (
          <p class="m-auto opacity-60 text-center">Tap a die below to roll</p>
        ) : (
          dice.value.map((die, i) => {
            return (
              <div class="flex gap-x-1" key={die.id}>
                <button
                  aria-label={`${die.result} (d${die.sides}), reroll`}
                  class="button-secondary"
                  onClick={() => rollDie(i)}
                >
                  <span
                    class={die.rollCount > 0 ? 'animate-die-roll' : undefined}
                    key={die.rollCount}
                  >
                    {die.result} (d{die.sides})
                  </span>
                </button>
                <button
                  aria-label={`Remove ${die.result} (d${die.sides})`}
                  class="button-secondary min-w-[44px]"
                  onClick={() => removeDie(i)}
                >
                  &times;
                </button>
              </div>
            );
          })
        )}
      </section>

      <hr />

      <section
        class={buttonGroupClass(
          options.value.alignAddDiceButtons,
          options.value.reverseAddDiceButtons,
          true
        )}
      >
        {polyhedrals.map((sides) => {
          return (
            <button
              class="button-secondary"
              key={sides}
              onClick={() => addDie(sides)}
            >{`+d${sides}`}</button>
          );
        })}
      </section>

      <section
        class={buttonGroupClass(
          options.value.alignDiceControls,
          options.value.reverseDiceControls
        )}
      >
        <button
          class="button-primary"
          disabled={diceCount === 0}
          onClick={rollAllDice}
        >
          Roll All
        </button>
        <button
          class="button-primary"
          disabled={diceCount === 0}
          onClick={clearDice}
        >
          Clear
        </button>
        <button
          aria-label="Settings"
          class="button-primary text-2xl"
          onClick={openViewOptions}
          ref={viewOptionsButtonRef}
        >
          &#x2699;
        </button>
      </section>
    </article>
  );
}
