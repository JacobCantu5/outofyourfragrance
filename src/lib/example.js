// Pairs with plenty of full matches in every realm, best known first.
export const EXAMPLES = [["Bergamot", "Jasmine"], ["Vanilla", "Sandalwood"], ["Musk", "Cedar"], ["Amber", "Sandalwood"], ["Rose", "Musk"]];

/** The first pair without a note the visitor has excluded, or null. */
export const pickExample = (excluded) => EXAMPLES.find((pair) => !pair.some((n) => excluded.includes(n))) ?? null;
