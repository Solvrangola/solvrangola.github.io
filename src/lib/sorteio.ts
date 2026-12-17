import { randomInt } from "node:crypto";
import { ACTIVE_PRIZES } from "./prizes";

export type { Prize, PrizeKind } from "./prizes";
export { PRIZES, ACTIVE_PRIZES } from "./prizes";

export type SpinResult = { prize: (typeof ACTIVE_PRIZES)[number]; code: string };

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function spin(): SpinResult {
  const total = ACTIVE_PRIZES.reduce((sum, prize) => sum + prize.weight, 0);
  let ticket = randomInt(0, total);
  let chosen = ACTIVE_PRIZES[ACTIVE_PRIZES.length - 1];
  for (const prize of ACTIVE_PRIZES) {
    ticket -= prize.weight;
    if (ticket < 0) {
      chosen = prize;
      break;
    }
  }
  let suffix = "";
  for (let i = 0; i < 6; i += 1) suffix += ALPHABET[randomInt(0, ALPHABET.length)];
  return { prize: chosen, code: `SLV-${suffix}` };
}
