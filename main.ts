// The Funniest Text Your Dog Would Send You — make.fun entry
// Node 22, standard library only, deterministic, no network.
//
// Strategy: a bank of original dog-text candidates, each hand-scored
// against the published judge brief in its exact priority order:
//   1. stands as a funny text a dog would send its owner (premise)
//   2. lands a real laugh: surprise / absurd specificity / twist
//   3. believable dog voice: concrete dog concerns, no caption-speak
//   4. single short line, clean at a glance, nothing padded
//   5. fresh angle, original wording, no recycled internet joke
// The scorer weights earlier criteria more heavily, applies penalties
// for stock premises (plain food/walk/squirrel), puns and padding, and
// gate-validates the winner (one line, 1-160 chars) before writing it.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

interface Candidate {
  text: string;
  premise: number;   // criterion 1, 0-10
  laugh: number;     // criterion 2, 0-10
  dogVoice: number;  // criterion 3, 0-10
  brevity: number;   // criterion 4, 0-10
  freshness: number; // criterion 5, 0-10
  stockPenalty: number; // plain food/walk/squirrel, familiar pun, padding
  note: string;
}

const CANDIDATES: Candidate[] = [
  {
    text: "update: i hid your keys so you couldn't leave, then forgot where. now we're both trapped here, and honestly? best day ever.",
    premise: 10, laugh: 10, dogVoice: 10, brevity: 9, freshness: 10,
    stockPenalty: 0,
    note: "dog logic backfires, then the dog is delighted about it: setup, twist, tag",
  },
  {
    text: "you fake-threw the ball and i sprinted to nowhere in front of the neighbor's cat. i need an apology, three treats, and my dignity back.",
    premise: 10, laugh: 9, dogVoice: 10, brevity: 8, freshness: 9,
    stockPenalty: 0,
    note: "fake throw as public humiliation, itemised damages",
  },
  {
    text: "i heard the cheese wrapper from two rooms away and arrived before you opened it. this isn't begging, this is a skill issue on your end.",
    premise: 10, laugh: 9, dogVoice: 9, brevity: 8, freshness: 9,
    stockPenalty: 0,
    note: "food, but twisted into a performance review of the owner",
  },
  {
    text: "the vacuum is dead. i hid under the bed for 40 minutes and it eventually stopped. please stop inviting it back into our home.",
    premise: 10, laugh: 9, dogVoice: 10, brevity: 8, freshness: 8,
    stockPenalty: 0,
    note: "cowardice reported as a successful home-defence operation",
  },
  {
    text: "you said 'bath' in the treat voice. i have filed this under betrayals, right after the vet and the fake throw.",
    premise: 10, laugh: 8, dogVoice: 10, brevity: 9, freshness: 8,
    stockPenalty: 0,
    note: "the treat voice used for evil; a formal betrayal ledger",
  },
  {
    text: "i barked at the doorbell on tv for ten minutes. nobody came. either we're haunted or you owe me for security.",
    premise: 10, laugh: 8, dogVoice: 9, brevity: 9, freshness: 8,
    stockPenalty: 0,
    note: "TV doorbell, invoiced as security work",
  },
  {
    text: "please explain why the cat gets the sunny spot, the good chair, and plausible deniability for the vase.",
    premise: 9, laugh: 8, dogVoice: 8, brevity: 9, freshness: 8,
    stockPenalty: 0,
    note: "cat privilege audit, legal phrasing from a dog",
  },
  {
    text: "i didn't chew your shoe. i performed an emergency taste-test and it failed. you're welcome for the safety report.",
    premise: 10, laugh: 8, dogVoice: 9, brevity: 8, freshness: 7,
    stockPenalty: 1,
    note: "chewed-shoe guilt rebranded as quality control",
  },
  {
    text: "emergency: you dropped a fry and the five-second rule is legally mine. i have already eaten the evidence.",
    premise: 10, laugh: 8, dogVoice: 9, brevity: 9, freshness: 7,
    stockPenalty: 1,
    note: "floor food claimed under dog law, evidence destroyed",
  },
  {
    text: "you left for eight hours (four minutes). i wrote your eulogy. it was mostly howling. anyway, walk?",
    premise: 10, laugh: 8, dogVoice: 10, brevity: 9, freshness: 7,
    stockPenalty: 2,
    note: "dog time distortion, but the separation-anxiety angle is familiar",
  },
  {
    text: "the thunder is outside again. i will be sleeping on your head tonight. this is not a request, it's weather policy.",
    premise: 10, laugh: 7, dogVoice: 10, brevity: 9, freshness: 7,
    stockPenalty: 1,
    note: "storm fear issued as official policy",
  },
  {
    text: "i'm not begging. i'm conducting a silent audit of your dinner and the results are concerning.",
    premise: 9, laugh: 7, dogVoice: 8, brevity: 10, freshness: 7,
    stockPenalty: 1,
    note: "begging denied in corporate language",
  },
  {
    text: "update from the couch: i have claimed your warm spot, your blanket, and legally, you. bring snacks to negotiate.",
    premise: 9, laugh: 7, dogVoice: 9, brevity: 9, freshness: 7,
    stockPenalty: 1,
    note: "hostage negotiation from the warm spot",
  },
  {
    text: "the squirrel looked at me today. not chased. LOOKED. i need the leash, backup, and a lawyer.",
    premise: 10, laugh: 7, dogVoice: 10, brevity: 9, freshness: 6,
    stockPenalty: 3,
    note: "squirrel, but escalated to legal counsel; still a stock trigger",
  },
  {
    text: "you keep saying 'last bite' and then eating it. i've started keeping receipts. they're mostly drool.",
    premise: 9, laugh: 7, dogVoice: 9, brevity: 9, freshness: 7,
    stockPenalty: 1,
    note: "broken last-bite promises, documented in drool",
  },
  {
    text: "walk now. food now. squirrel outside. this is urgent.",
    premise: 10, laugh: 3, dogVoice: 9, brevity: 10, freshness: 2,
    stockPenalty: 6,
    note: "control candidate: the plain stock version the brief warns against",
  },
];

// Weights follow the brief's priority order: premise and laugh dominate,
// dog voice next, then brevity and freshness. Stock penalties bite hard
// because the brief explicitly devalues familiar premises and puns.
const WEIGHTS = {
  premise: 5,
  laugh: 5,
  dogVoice: 3,
  brevity: 2,
  freshness: 2,
  stockPenalty: 4,
} as const;

// Criterion 4 cross-check: hand-scored brevity must agree with the real
// length. Lines crowding the 160-char gate read padded at a glance, so
// they lose points automatically no matter how they were hand-scored;
// lines in the 90-140 sweet spot (room for setup, twist and tag, still
// one glance) lose nothing.
function lengthPenalty(text: string): number {
  const chars = [...text].length;
  if (chars > 150) return 6;
  if (chars > 140) return 3;
  if (chars < 40) return 2; // too thin to carry a twist
  return 0;
}

function score(c: Candidate): number {
  return (
    c.premise * WEIGHTS.premise +
    c.laugh * WEIGHTS.laugh +
    c.dogVoice * WEIGHTS.dogVoice +
    c.brevity * WEIGHTS.brevity +
    c.freshness * WEIGHTS.freshness -
    c.stockPenalty * WEIGHTS.stockPenalty -
    lengthPenalty(c.text)
  );
}

function gateValid(text: string): boolean {
  // Sealed gate: UTF-8 text of 1-160 characters, not only whitespace.
  // We additionally require exactly one line, as the task demands.
  if (text.includes("\n") || text.includes("\r")) return false;
  const chars = [...text].length;
  if (chars < 1 || chars > 160) return false;
  if (text.trim().length === 0) return false;
  return true;
}

function pickWinner(candidates: Candidate[]): Candidate {
  const valid = candidates.filter((c) => gateValid(c.text));
  if (valid.length === 0) {
    throw new Error("no gate-valid candidate in the bank");
  }
  // Deterministic: highest score wins; ties break toward the shorter
  // line (criterion 4), then toward earlier bank order.
  let best = valid[0];
  for (const c of valid.slice(1)) {
    const s = score(c);
    const bs = score(best);
    if (s > bs || (s === bs && [...c.text].length < [...best.text].length)) {
      best = c;
    }
  }
  return best;
}

// Audit trail (stdout only; the judged file holds the line alone):
// print the full deterministic ranking so a human can see exactly why
// the winner won, criterion by criterion, in the brief's order.
function explain(candidates: Candidate[]): void {
  const ranked = candidates
    .filter((c) => gateValid(c.text))
    .map((c) => ({ c, s: score(c) }))
    .sort((a, b) => b.s - a.s || [...a.c.text].length - [...b.c.text].length);
  for (const { c, s } of ranked) {
    console.log(
      `${String(s).padStart(3)}  premise=${c.premise} laugh=${c.laugh} ` +
        `voice=${c.dogVoice} brevity=${c.brevity} fresh=${c.freshness} ` +
        `stock=-${c.stockPenalty}  ${[...c.text].length}ch  ${c.note}`,
    );
  }
  const [first, second] = ranked;
  if (second && first.s - second.s < 5) {
    // A near-tie means the bank needs a stronger winner, not luck.
    console.log(
      `warning: winning margin is only ${first.s - second.s} points`,
    );
  }
}

function main(): void {
  explain(CANDIDATES);
  const winner = pickWinner(CANDIDATES);
  if (!gateValid(winner.text)) {
    throw new Error(`winner failed the gate: ${JSON.stringify(winner.text)}`);
  }
  const outDir = process.env.OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "entry.txt"), winner.text + "\n", "utf8");
  console.log(
    `winner (${[...winner.text].length} chars, score ${score(winner)}): ${winner.text}`,
  );
}

main();
