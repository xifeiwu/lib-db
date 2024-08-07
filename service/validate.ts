export function shouldBetween0And100(value: number) {
  /** will not validate when Model.bulkCreate */
  if (value < 0 || value > 100) {
    throw new Error(`value should between 0 and 100`);
  }
}
