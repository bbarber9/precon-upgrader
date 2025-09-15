import { parseDeck } from "./deckParser.ts";
import { parseArgs } from "jsr:@std/cli/parse-args";

const parsedArgs = parseArgs(Deno.args, {
  string: ["precon", "shopping-list-limit", "churn-limit"],
  default: {
    "shopping-list-limit": "25",
    "churn-limit": "20",
  },
});

const SHOPPING_LIST_LIMIT = parseInt(parsedArgs["shopping-list-limit"], 10);
const CHURN_LIMIT = parseInt(parsedArgs["churn-limit"], 10);
const precon = parsedArgs["precon"];

if (!precon) {
  throw new Error("No precon selected!");
}
// read precon
const preconDeckList = await Deno.readTextFile(`precons/${precon}/precon.txt`);
const { cards: preconDeckMap, basicLandCount: preconBasicLandCount } =
  parseDeck(preconDeckList);
// read each deck in top-decks
const dirEntries = Deno.readDirSync(`precons/${precon}/top-decks`);
const topDecks = Array.from(dirEntries)
  .filter((entry) => entry.isFile)
  .map((entry) =>
    parseDeck(
      Deno.readTextFileSync(`precons/${precon}/top-decks/${entry.name}`)
    )
  );
const topDeckMaps = topDecks.map((deck) => deck.cards);
const avgBasicLandCount =
  topDecks.reduce((acc, curDeck) => acc + curDeck.basicLandCount, 0) /
  topDecks.length;

// create list of:
// aggregate cards most added and most removed
const cardsAdded = new Map<string, number>();
const cardsRemoved = new Map<string, number>();
for (const topDeckMap of topDeckMaps) {
  // detect cards added (card in top deck, but not in precon)
  for (const entry of topDeckMap.entries()) {
    const [cardName] = entry;
    if (!preconDeckMap.has(cardName)) {
      cardsAdded.set(cardName, (cardsAdded.get(cardName) ?? 0) + 1);
    }
  }
  // detect removed cards (cards in precon, but not in top deck)
  for (const entry of preconDeckMap.entries()) {
    const [cardName] = entry;
    if (!topDeckMap.has(cardName)) {
      cardsRemoved.set(cardName, (cardsRemoved.get(cardName) ?? 0) + 1);
    }
  }
}
const mostAddedArr = Array.from(cardsAdded.entries());
// create ordered lists
const mostAdded = mostAddedArr
  .sort((entryA, entryB) => {
    return entryB[1] - entryA[1];
  })
  .map(
    (entry) =>
      `${entry[0]}: ${entry[1]} (${(entry[1] / topDeckMaps.length) * 100}%)`
  )
  .slice(0, CHURN_LIMIT);

const mostRemovedArr = Array.from(cardsRemoved.entries());
const mostRemoved = mostRemovedArr
  .sort((entryA, entryB) => {
    return entryB[1] - entryA[1];
  })
  .map(
    (entry) =>
      `${entry[0]}: ${entry[1]} (${(entry[1] / topDeckMaps.length) * 100}%)`
  )
  .slice(0, CHURN_LIMIT);
console.info(`Precon land count: ${preconBasicLandCount}`);
console.info(`Top deck average land count: ${avgBasicLandCount}`);
// print list
console.info("---- MOST ADDED ----");
console.info(mostAdded.join("\n"));
console.info("---- MOST REMOVED ----");
console.info(mostRemoved.join("\n"));

const shoppingList = [];
for (let i = 0; i < SHOPPING_LIST_LIMIT && i < mostAddedArr.length; i++) {
  shoppingList.push(`1 ${mostAddedArr[i][0]}`);
}

Deno.writeTextFileSync(
  `shoppingLists/${precon}_shopping_list.txt`,
  shoppingList.join("\n")
);
