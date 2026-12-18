import { HttpError } from "./httpError.js";

/**
 * Filter of objectionable text (Apple App Review guideline 1.2): texts that
 * other users can see (names, titles, notes, comments, messages) are refused
 * when they contain a slur, a sexually explicit word or a call to violence.
 *
 * The lists stay short on purpose: only words that are offensive in every
 * context, matched as whole words, so that ordinary texts are never refused
 * (e.g. "retard" is a delay in French, "râpe" a grater, "fagot" a bundle).
 * Mild swearing is allowed. Reports and human moderation do the rest.
 */

// Matched as whole words, after normalization (see normalize)
const BLOCKED_WORDS = [
  // English
  "nigger",
  "niggers",
  "nigga",
  "niggas",
  "faggot",
  "faggots",
  "fag",
  "fags",
  "kike",
  "kikes",
  "spic",
  "spics",
  "wetback",
  "wetbacks",
  "tranny",
  "trannies",
  "cunt",
  "cunts",
  "whore",
  "whores",
  "slut",
  "sluts",
  "blowjob",
  "cumshot",
  "pedo",
  "pedophile",
  "paedophile",
  "kys",
  // German
  "neger",
  "schwuchtel",
  "schwuchteln",
  "kanake",
  "kanaken",
  "fotze",
  "fotzen",
  "hure",
  "huren",
  "nutte",
  "nutten",
  "missgeburt",
  "judensau",
  "untermensch",
  "untermenschen",
  "spast",
  "wichser",
  "schlampe",
  // French
  "negre",
  "negres",
  "bougnoule",
  "bougnoules",
  "pede",
  "pedes",
  "tapette",
  "salope",
  "salopes",
  "pute",
  "putes",
  "connasse",
  "encule",
  "enculee",
  "youpin",
  "bicot",
];

// Matched as whole phrases, after normalization
const BLOCKED_PHRASES = [
  "kill yourself",
  "kill urself",
  "heil hitler",
  "sieg heil",
  "bring dich um",
  "nique ta mere",
  "va te suicider",
  "suicide toi",
];

// Matched anywhere in a username, which has no spaces ("xx_nigger_xx"):
// only long words that are part of no ordinary word
const BLOCKED_IN_USERNAMES = [
  "nigger",
  "nigga",
  "faggot",
  "schwuchtel",
  "judensau",
  "bougnoule",
  "blowjob",
  "cumshot",
  "pedophile",
  "paedophile",
  "heilhitler",
  "siegheil",
];

const LEET = {
  0: "o",
  1: "i",
  3: "e",
  4: "a",
  5: "s",
  7: "t",
  "@": "a",
  $: "s",
};

/**
 * Lowercase, without accents, digits and symbols used for letters read as
 * letters ("n1gg3r"), letters repeated 3 times or more read once ("fuuuck"),
 * and everything that isn't a letter as a space.
 */
export const normalize = (text) =>
  String(text ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ß/g, "ss")
    .replace(/[0134578@$]/g, (char) => LEET[char])
    .replace(/([a-z])\1{2,}/g, "$1")
    .replace(/[^a-z]+/g, " ")
    .trim();

const WORDS = new Set(BLOCKED_WORDS);

/** True when the text contains a blocked word or phrase */
export const isObjectionable = (text) => {
  const normalized = normalize(text);
  if (!normalized) return false;
  if (normalized.split(" ").some((word) => WORDS.has(word))) return true;
  const padded = ` ${normalized} `;
  return BLOCKED_PHRASES.some((phrase) => padded.includes(` ${phrase} `));
};

/** True when the username contains a blocked word, even without spaces */
export const isObjectionableUserName = (userName) => {
  if (isObjectionable(userName)) return true;
  const joined = normalize(userName).replace(/ /g, "");
  return BLOCKED_IN_USERNAMES.some((word) => joined.includes(word));
};

export const OBJECTIONABLE_TEXT_MESSAGE =
  "This text contains words that are not accepted on rewaer.";

/** The error the API answers with: 422, which the app translates */
export class ObjectionableTextError extends HttpError {
  constructor() {
    super(422, OBJECTIONABLE_TEXT_MESSAGE);
    this.name = "ObjectionableTextError";
  }
}

/** Throws when one of the texts (strings; anything else is skipped) is objectionable */
export const assertAcceptableText = (...texts) => {
  if (texts.some((text) => typeof text === "string" && isObjectionable(text))) {
    throw new ObjectionableTextError();
  }
};

/** Throws when the username is objectionable */
export const assertAcceptableUserName = (userName) => {
  if (typeof userName === "string" && isObjectionableUserName(userName)) {
    throw new ObjectionableTextError();
  }
};
