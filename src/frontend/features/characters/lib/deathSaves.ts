/** A pip's tap: filling up to it, or emptying back to it when already filled. */
export const nextCount = (count: number, index: number) =>
  Math.min(3, count > index ? index : index + 1);
