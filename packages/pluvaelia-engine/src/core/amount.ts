/** Beyond this a computer rounds whole numbers, and drawings lose their proportions. */
export const LARGEST = 1e15;

/** `1,250.5` as a number. Not a number for anything else, or for one that is too large to draw. */
export const readAmount = (text: string): number => {
  const value = Number(text.replaceAll(',', ''));
  return Math.abs(value) <= LARGEST ? value : Number.NaN;
};
