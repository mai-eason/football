import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function percent(value: number) {
  return `${Math.round(value * 100)}%`;
}

export function formatOdds(value: number) {
  return value.toFixed(2);
}
