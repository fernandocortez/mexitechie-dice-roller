/**
 * @module Die
 */
let nextId = 1;

export class Die {
  /** @private @type {number} */
  #id;
  /** @private @type {number} */
  #result;
  /** @private @type {number} */
  #rollCount;
  /** @private @type {number} */
  #sides;

  /**
   * @param {number} sides The number of sides on the die
   * @param {number} result The rolled result of the die
   * @param {number} [id] Stable identifier preserved across rerolls
   * @param {number} [rollCount] Number of times this die has been rerolled
   */
  constructor(sides, result, id = nextId++, rollCount = 0) {
    if (!Number.isFinite(sides)) {
      throw new Error('Die sides must be a number');
    } else if (sides < 1) {
      throw new Error('Die sides must be non-zero, positive');
    } else if (sides < 2) {
      throw new Error('A die must have at least 2 sides');
    }

    this.#id = id;
    this.#result = Math.floor(result);
    this.#rollCount = rollCount;
    this.#sides = Math.floor(sides);
  }

  /**
   * @returns {number} Stable identifier for this die
   */
  get id() {
    return this.#id;
  }

  /**
   * @returns {number} The rolled result of the die
   */
  get result() {
    return this.#result;
  }

  /**
   * @returns {number} Number of times this die has been rerolled
   */
  get rollCount() {
    return this.#rollCount;
  }

  /**
   * @param {number} result The rolled result of the die
   */
  updateResult(result) {
    return new Die(this.#sides, result, this.#id, this.#rollCount + 1);
  }

  /**
   * @returns {number} The number of sides on the die
   */
  get sides() {
    return this.#sides;
  }
}
