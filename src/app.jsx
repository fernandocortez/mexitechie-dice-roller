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
import { Settings } from './settings';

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

  const updateOption = (key, value) => {
    const newOptions = { ...options, [key]: value };
    setOptions(newOptions);
    saveOptions(newOptions);
  };

  const closeViewOptions = () => {
    setIsViewOptionsShown(false);
    history.back();
  };

  if (isViewOptionsShown) {
    return (
      <Settings
        formRef={viewOptionsFormRef}
        onChange={updateOption}
        onDone={closeViewOptions}
        options={options}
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
                class="button-secondary"
                onClick={() => rollDie(i)}
              >
                {die.result} (d{die.sides})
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
              class="button-secondary"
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
        <button class="button-primary" onClick={rollAllDice}>
          Roll All
        </button>
        <button class="button-primary" onClick={clearDice}>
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
