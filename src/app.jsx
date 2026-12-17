import classNames from 'classnames';
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'preact/hooks';
import { Die } from './lib/Die';
import { getDiceResults, getDieRoll } from './lib/generators';
import { loadOptions, saveOptions } from './lib/options';

/** @readonly @type {number[]} */
const polyhedrals = [4, 6, 8, 10, 12, 20, 30, 100];

/** Settings get their own history entry so the back button closes them */
const isViewOptionsEntry = () => history.state?.isViewOptions === true;

export function App() {
  const [dice, setDice] = useState([]);
  const [isViewOptionsShown, setIsViewOptionsShown] = useState(isViewOptionsEntry);
  const [options, setOptions] = useState(loadOptions);
  const results = useMemo(() => dice.map((die) => die.result), [dice]);

  const diceListRef = useRef(null);
  const viewOptionsButtonRef = useRef(null);
  const viewOptionsFormRef = useRef(null);
  const previousDiceCount = useRef(0);
  const removedIndex = useRef(null);
  const isFirstRender = useRef(true);

  useLayoutEffect(() => {
    const list = diceListRef.current;
    if (dice.length > previousDiceCount.current) {
      // Show the new die, which is added at the end of the list
      list.scrollTop = list.scrollHeight;
    } else if (removedIndex.current !== null) {
      // Move focus to the next die, as the focused button may be gone
      const next = list.children[Math.min(removedIndex.current, dice.length - 1)];
      (next?.lastElementChild ?? list).focus();
    }
    previousDiceCount.current = dice.length;
    removedIndex.current = null;
  }, [dice.length]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const target = isViewOptionsShown
      ? viewOptionsFormRef.current
      : viewOptionsButtonRef.current;
    target.focus();
  }, [isViewOptionsShown]);

  useEffect(() => {
    const onPopState = () => setIsViewOptionsShown(isViewOptionsEntry());
    addEventListener('popstate', onPopState);
    return () => removeEventListener('popstate', onPopState);
  }, []);

  /** @param {number} sides The number of sides new die has */
  const addDie = (sides) => {
    const result = getDieRoll(sides);
    setDice((prevState) => {
      return prevState.concat(new Die(sides, result));
    });
  };

  /** @param {number} index The index of the die in the array to be removed */
  const removeDie = (index) => {
    removedIndex.current = index;
    setDice(dice.filter((_, i) => i !== index));
  };

  /** @param {number} index The index of the die in the array to be re-rolled */
  const rollDie = (index) => {
    const die = dice[index];
    const result = getDieRoll(die.sides);
    setDice(dice.map((d, i) => (i === index ? die.updateResult(result) : d)));
  };

  const rollAllDice = () => {
    const diceSides = dice.map((die) => die.sides);
    const newDiceResults = getDiceResults(diceSides);
    setDice(dice.map((die, index) => die.updateResult(newDiceResults[index])));
  };

  const clearDice = () => {
    setDice([]);
  };

  const openViewOptions = () => {
    history.pushState({ isViewOptions: true }, '');
    setIsViewOptionsShown(true);
  };

  const updateOptionsValueByKey = (option, value) => {
    return () => {
      const newOptions = { ...options, [option]: value };
      setOptions(newOptions);
      saveOptions(newOptions);
    };
  };

  /** @param {SubmitEvent} event */
  const closeViewOptions = (event) => {
    // Without this, submitting the form reloads the page and loses the dice
    event.preventDefault();
    setIsViewOptionsShown(false);
    history.back();
  };

  if (isViewOptionsShown) {
    return (
      <form
        aria-label="Settings"
        class="flex flex-col gap-y-4 outline-none safe-area-padding"
        onSubmit={closeViewOptions}
        ref={viewOptionsFormRef}
        tabIndex={-1}
      >
        <div
          aria-label="Align dice buttons"
          class="flex gap-x-1"
          role="radiogroup"
        >
          Align dice buttons:
          <label>
            <input
              checked={options.alignAddDiceButtons === 'left'}
              name="align-dice-buttons"
              onInput={updateOptionsValueByKey('alignAddDiceButtons', 'left')}
              type="radio"
              value="left"
            />
            &nbsp;left
          </label>
          <label>
            <input
              checked={options.alignAddDiceButtons === 'right'}
              name="align-dice-buttons"
              onInput={updateOptionsValueByKey('alignAddDiceButtons', 'right')}
              type="radio"
              value="right"
            />
            &nbsp;right
          </label>
        </div>
        <p>
          <label>
            Reverse dice buttons:&nbsp;
            <input
              checked={options.reverseAddDiceButtons}
              onInput={updateOptionsValueByKey(
                'reverseAddDiceButtons',
                !options.reverseAddDiceButtons
              )}
              type="checkbox"
            />
          </label>
        </p>

        <div
          aria-label="Align control buttons"
          class="flex gap-x-1"
          role="radiogroup"
        >
          Align control buttons:
          <label>
            <input
              checked={options.alignDiceControls === 'left'}
              name="align-dice-controls"
              onInput={updateOptionsValueByKey('alignDiceControls', 'left')}
              type="radio"
              value="left"
            />
            &nbsp;left
          </label>
          <label>
            <input
              checked={options.alignDiceControls === 'right'}
              name="align-dice-controls"
              onInput={updateOptionsValueByKey('alignDiceControls', 'right')}
              type="radio"
              value="right"
            />
            &nbsp;right
          </label>
        </div>
        <p>
          <label>
            Reverse control buttons:&nbsp;
            <input
              checked={options.reverseDiceControls}
              onInput={updateOptionsValueByKey(
                'reverseDiceControls',
                !options.reverseDiceControls
              )}
              type="checkbox"
            />
          </label>
        </p>

        <button
          class="bg-indigo-500 dark:bg-indigo-600 rounded-md"
          type="submit"
        >
          Done
        </button>
      </form>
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
        <div>Total: {results.reduce((result, acc) => result + acc, 0)}</div>
        <div aria-hidden="true">|</div>
        <div>Max:&nbsp;{results.length === 0 ? 0 : Math.max(...results)}</div>
        <div aria-hidden="true">|</div>
        <div>Min:&nbsp;{results.length === 0 ? 0 : Math.min(...results)}</div>
      </section>

      <section
        aria-label="Dice"
        class="content-start flex flex-wrap gap-2 outline-none overflow-y-auto self-stretch"
        ref={diceListRef}
        tabIndex={-1}
      >
        {dice.map((die, i) => {
          return (
            <div class="flex gap-x-1">
              <button
                aria-label={`${die.result} (d${die.sides}), reroll`}
                class="bg-gray-400 dark:bg-gray-500 p-2 rounded-md"
                onClick={() => rollDie(i)}
              >
                {die.result} (d{die.sides})
              </button>
              <button
                aria-label={`Remove ${die.result} (d${die.sides})`}
                class="bg-gray-400 dark:bg-gray-500 min-w-[44px] p-2 rounded-md"
                onClick={() => removeDie(i)}
              >
                &times;
              </button>
            </div>
          );
        })}
      </section>

      <hr />

      <section
        class={classNames('flex', 'flex-wrap', 'gap-2', {
          'justify-end':
            (!options.reverseAddDiceButtons &&
              options.alignAddDiceButtons === 'right') ||
            (options.reverseAddDiceButtons &&
              options.alignAddDiceButtons === 'left'),
          'flex-row-reverse': options.reverseAddDiceButtons,
        })}
      >
        {polyhedrals.map((sides) => {
          return (
            <button
              class="bg-gray-400 dark:bg-gray-500 p-2 rounded-md"
              onClick={() => addDie(sides)}
            >{`+d${sides}`}</button>
          );
        })}
      </section>

      <section
        class={classNames('flex', 'gap-2', {
          'justify-end':
            (!options.reverseDiceControls &&
              options.alignDiceControls === 'right') ||
            (options.reverseDiceControls &&
              options.alignDiceControls === 'left'),
          'flex-row-reverse': options.reverseDiceControls,
        })}
      >
        <button
          class="bg-indigo-500 dark:bg-indigo-600 p-2 rounded-md"
          onClick={rollAllDice}
        >
          Roll All
        </button>
        <button
          class="bg-indigo-500 dark:bg-indigo-600 p-2 rounded-md"
          onClick={clearDice}
        >
          Clear
        </button>
        <button
          aria-label="Settings"
          class="bg-indigo-500 dark:bg-indigo-600 p-2 rounded-md text-2xl"
          onClick={openViewOptions}
          ref={viewOptionsButtonRef}
        >
          &#x2699;
        </button>
      </section>
    </article>
  );
}
