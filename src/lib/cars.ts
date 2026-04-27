import rawCars from "@/data/cars.json";
import type { Car, Constraints } from "@/lib/types";

export const ALL_CARS: readonly Car[] = Object.freeze(rawCars as Car[]);

export function filterCars(c: Constraints): Car[] {
  return ALL_CARS.filter((car) => {
    if (car.price_lakh > c.budget_max_lakh) return false;
    if (car.seats < c.seats_min) return false;

    if (c.fuel_type.length > 0 && !c.fuel_type.includes(car.fuel_type as never)) {
      return false;
    }

    if (c.transmission === "manual" && car.transmission !== "Manual") return false;
    if (c.transmission === "automatic" && car.transmission === "Manual") return false;

    if (c.segment.length > 0 && !c.segment.includes(car.segment as never)) {
      return false;
    }

    return true;
  });
}

export function getCarById(id: string): Car | undefined {
  return ALL_CARS.find((c) => c.id === id);
}