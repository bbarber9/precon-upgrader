export type CardFrequencyMap = Map<string, number>;
export interface Deck {
  cards: CardFrequencyMap;
  basicLandCount: number;
}

export function isBasicLand(cardName: string): boolean {
  const basicLandNames = new Set<string>([
    "island",
    "swamp",
    "mountain",
    "plains",
    "forest",
    "wastes",
  ]);

  return basicLandNames.has(cardName.toLocaleLowerCase());
}

export function parseDeckLine(
  line: string
): [quantity: number, cardName: string] {
  const MODES = {
    QUANTITY: 1,
    NAME: 2,
  } as const;
  let mode: number = MODES.QUANTITY;
  let quantityStr = "";
  let cardNameStr = "";
  for (let i = 0; i < line.length; i++) {
    if (mode === MODES.QUANTITY && line.charAt(i) === " ") {
      mode = MODES.NAME;
      continue;
    }
    if (mode === MODES.NAME && line.charAt(i) === "(") {
      break;
    }
    if (mode === MODES.QUANTITY) {
      quantityStr += line.charAt(i);
      continue;
    }
    if (mode === MODES.NAME) {
      cardNameStr += line.charAt(i);
    }
  }
  return [parseInt(quantityStr, 10), cardNameStr.trim()];
}

export function parseDeck(decklist: string): Deck {
  const cards = new Map<string, number>();
  let basicLandCount = 0;
  const trimmed = decklist.trim();
  const lines = trimmed.split("\n");
  for (const line of lines) {
    const [quantity, cardName] = parseDeckLine(line);
    cards.set(cardName, quantity);
    if (isBasicLand(cardName)) {
      basicLandCount += quantity;
    }
  }
  return {
    cards,
    basicLandCount,
  };
}
