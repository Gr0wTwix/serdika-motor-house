import type { OpeningHours, Photo } from "./types";

/**
 * Central brand + business data. Everything here is DEMO content for a fictional
 * dealership. Replace with the real business's details before launch.
 * Fields left as `null` are rendered as "to be confirmed" rather than invented.
 */
export const site = {
  demo: true,
  name: "Serdika Motor House",
  /** Public address, without a trailing slash. Used for canonical links, the sitemap and link previews. */
  url: "https://serdika-motor-house.vercel.app",
  shortName: "Serdika",
  tagline: "Curated performance and luxury cars",
  city: "Sofia",
  country: "Bulgaria",
  currency: "EUR",
  contact: {
    phone: null as string | null,
    email: null as string | null,
    whatsapp: null as string | null,
    street: null as string | null,
    postcode: null as string | null,
  },
  /**
   * Demo opening hours. `weekdays` uses JavaScript's numbering (0 = Sunday … 6 = Saturday).
   * `open` and `close` are 24-hour "HH:MM"; both `null` means the day is by appointment only.
   * The visit form reads these, so the times it offers always match what the site prints.
   */
  hours: [
    { days: "Monday – Friday", weekdays: [1, 2, 3, 4, 5], open: "09:00", close: "18:30" },
    { days: "Saturday", weekdays: [6], open: "10:00", close: "16:00" },
    { days: "Sunday", weekdays: [0], open: null, close: null },
  ] as OpeningHours[],
  /** Appointment start times. The visit form offers the ones that fit the chosen day's hours. */
  visitSlots: ["09:30", "11:00", "13:30", "15:00", "16:30"],
  /** Minutes kept free for one visit; a slot is offered only if the visit ends by closing time. */
  visitMinutes: 60,
  /**
   * Starting values of the monthly-payment illustration on each vehicle page. The dealership is
   * fictional and offers no finance: these are example assumptions the visitor can change, and the
   * page prints them wherever a monthly figure appears.
   */
  finance: {
    /** Share of the price paid up front. */
    depositShare: 0.2,
    /** Number of monthly payments. */
    months: 60,
    /** Terms offered in the list. */
    terms: [12, 24, 36, 48, 60, 72, 84],
    /** Example yearly interest rate in percent. */
    ratePercent: 7.9,
    /** Highest rate the calculator accepts. */
    maxRatePercent: 30,
  },
};

export const nav = [
  { label: "Inventory", href: "/?page=inventory", page: "inventory" },
  { label: "Services", href: "/#services", page: null },
  { label: "Sell or trade", href: "/?page=sell", page: "sell" },
  { label: "About", href: "/#about", page: null },
  { label: "Visit", href: "/#visit", page: null },
] as const;

export const HERO_PHOTO: Photo = {
  id: "photo-1740775525864-d8cc2ec1983e",
  alt: "Overhead view of a showroom floor with a grey Porsche 911 on red wheels among other sports cars",
  ratio: 1.5,
  focus: "50% 55%",
  credit: "Unsplash",
};

export const SELL_PHOTO: Photo = {
  id: "photo-1770901157799-75ac60e5758e",
  alt: "A hand holding a Porsche key behind a black Porsche 911 in the snow",
  ratio: 0.75,
  focus: "50% 45%",
};

export const STORY_PHOTO: Photo = {
  id: "photo-1599912027667-755b68b4dd3b",
  alt: "Wood-trimmed dashboard and centre console of a luxury car",
  ratio: 0.8,
  focus: "50% 40%",
};

