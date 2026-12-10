import type { Vehicle } from "../data/types";
import { formatKm, formatPrice } from "./format";

export interface CompareRow {
  label: string;
  /** One value per car, in the order the cars were given. */
  values: string[];
  /** True when the cars do not all share this value. */
  differs: boolean;
}

const FACTS: [string, (v: Vehicle) => string][] = [
  ["Price", (v) => formatPrice(v.price)],
  ["Year", (v) => String(v.year)],
  ["Mileage", (v) => formatKm(v.mileageKm)],
  ["Fuel", (v) => v.fuel],
  ["Gearbox", (v) => v.transmission],
  ["Body style", (v) => v.bodyStyle],
  ["Engine", (v) => v.engine],
  ["Power", (v) => `${v.powerPs} PS`],
  ["Drivetrain", (v) => v.drivetrain],
  ["Acceleration", (v) => v.acceleration],
  ["Exterior", (v) => v.exterior],
  ["Interior", (v) => v.interior],
  ["Previous owners", (v) => String(v.owners)],
];

/** The rows of the comparison table for the chosen cars. */
export function compareRows(cars: Vehicle[]): CompareRow[] {
  if (cars.length === 0) return [];
  return FACTS.map(([label, read]) => {
    const values = cars.map(read);
    return { label, values, differs: new Set(values).size > 1 };
  });
}
