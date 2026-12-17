import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Die } from '../src/lib/Die.js';

globalThis.self ??= globalThis; // Browser global used by generators.js
const { getDiceResults, getDieRoll } = await import('../src/lib/generators.js');

const polyhedrals = [4, 6, 8, 10, 12, 20, 30, 100];

/** Makes crypto return the given numbers instead of random ones */
function useRandomNumbers(t, numbers) {
  t.mock.method(crypto, 'getRandomValues', (array) => {
    array.set(numbers.slice(0, array.length));
    return array;
  });
}

test('rolls are whole numbers from 1 to the number of sides', () => {
  for (const sides of polyhedrals) {
    for (let i = 0; i < 1000; i++) {
      const roll = getDieRoll(sides);
      assert.ok(Number.isInteger(roll) && roll >= 1 && roll <= sides);
    }
  }
});

test('the lowest and highest sides can both be rolled', (t) => {
  for (const sides of polyhedrals) {
    useRandomNumbers(t, [0]);
    assert.equal(getDieRoll(sides), 1);
    useRandomNumbers(t, [sides - 1]);
    assert.equal(getDieRoll(sides), sides);
  }
});

test('rolling several dice keeps results in the same order', (t) => {
  useRandomNumbers(t, [3, 19, 99]);
  assert.deepEqual(getDiceResults([4, 20, 100]), [4, 20, 100]);
  assert.deepEqual(getDiceResults([]), []);
});

test('updating a die returns a new die and leaves the old one alone', () => {
  const die = new Die(20, 7);
  const updated = die.updateResult(15);
  assert.deepEqual([die.sides, die.result, die.rollCount], [20, 7, 0]);
  assert.deepEqual([updated.sides, updated.result, updated.rollCount], [20, 15, 1]);
  assert.equal(updated.id, die.id);
});

test('a die needs a valid number of sides', () => {
  for (const sides of [1, 0, -6, NaN, Infinity, '6']) {
    assert.throws(() => new Die(sides, 1));
  }
});
