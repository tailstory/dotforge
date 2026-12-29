import { createContext } from "preact";

const UNIT_STORAGE_KEY = "dotforge-unit";

export const units = [
  { id: "mm", label: "Millimeters", mm: 1, decimals: 3 },
  { id: "in", label: "Inches", mm: 25.4, decimals: 4 },
] as const;

export type UnitId = (typeof units)[number]["id"];

/** The unit measurements are shown and typed in. */
export const UnitContext = createContext<UnitId>("mm");

function findUnit(unit: UnitId) {
  return units.find(({ id }) => id === unit) ?? units[0];
}

export function fromMm(mm: number, unit: UnitId) {
  const { mm: size, decimals } = findUnit(unit);
  return round(mm / size, decimals);
}

/** Rounded far below what a printer can show, so 1.1 in is 27.94 mm. */
export function toMm(value: number, unit: UnitId) {
  return round(value * findUnit(unit).mm, 4);
}

/** The saved unit. Reading it throws when site storage is blocked. */
export function readUnit(): UnitId {
  try {
    const saved = localStorage.getItem(UNIT_STORAGE_KEY);
    return units.find(({ id }) => id === saved)?.id ?? "mm";
  } catch {
    return "mm";
  }
}

/** Without site storage the choice lasts until the page closes. */
export function saveUnit(unit: UnitId) {
  try {
    localStorage.setItem(UNIT_STORAGE_KEY, unit);
  } catch {}
}

function round(value: number, decimals: number) {
  return Number(value.toFixed(decimals));
}
