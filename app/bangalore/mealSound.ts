// Sounds for the "Namma Bengaluru!" meal screen. The sounds themselves are in the shared kit
// (app/_components/sfx.ts); this just names them for the meal screen.
import { mealPick, mealServe, mealWelcome } from "../_components/sfx";

/** A dish lifted off the sky. */
export const pick = mealPick;

/** A dish landing on the leaf: the same pleasant chime every time. */
export const serve = () => mealServe();

/** A short, sweet bell welcome as the screen opens. */
export function startWelcome() {
  mealWelcome();
}
