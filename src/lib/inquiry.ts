import { getVehicle } from "../data/vehicles";
import { hoursFor, hoursLabel, isByAppointment, isDate, visitSlotsFor } from "./visit";

export type InquiryMode = "visit" | "vehicle" | "sell" | "search" | "photos";

/** What the enquiry form holds when it is submitted; text values are already trimmed. */
export interface InquiryValues {
  vehicle: string;
  name: string;
  email: string;
  phone: string;
  date: string;
  time: string;
  car: string;
  year: string;
  mileage: string;
  message: string;
  /** Chosen files (valuation only). Only the MIME type is checked. */
  photos: { type: string }[];
}

export type InquiryErrors = Partial<Record<keyof InquiryValues, string>>;

/**
 * Checks an enquiry before it is "sent". Returns one message per invalid field, in the order
 * the fields appear in the form (the first one gets the focus); an empty object means valid.
 * `today` is the visitor's local date as "YYYY-MM-DD".
 */
export function validateInquiry(mode: InquiryMode, v: InquiryValues, today: string): InquiryErrors {
  const next: InquiryErrors = {};

  // A vehicle enquiry is about one car. A visit may be general, so the car stays optional there.
  if (mode === "vehicle" && !getVehicle(v.vehicle)) next.vehicle = "Please select a vehicle.";

  if (mode === "sell") {
    if (!v.car) next.car = "Please enter the make and model.";
    const year = Number(v.year);
    if (!year || year < 1950 || year > Number(today.slice(0, 4)) + 1) next.year = "Please enter a valid year.";
    if (!v.mileage || Number.isNaN(Number(v.mileage)) || Number(v.mileage) < 0) next.mileage = "Please enter the mileage in km.";
    if (v.photos.length > 10) next.photos = "Please choose up to 10 photos.";
    else if (v.photos.some((f) => !f.type.startsWith("image/"))) next.photos = "Please choose image files only.";
  }

  // The photo request is short: email and an optional note only.
  if (mode !== "photos" && !v.name) next.name = "Please enter your name.";
  if (!v.email) next.email = "Please enter your email address.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) next.email = "Please enter a valid email address, like name@domain.bg.";
  if (v.phone && !/^[+()\d\s-]{6,}$/.test(v.phone)) next.phone = "Use digits, spaces and an optional leading +.";

  if (mode === "visit") {
    const hours = hoursFor(v.date);
    if (!isDate(v.date)) next.date = "Please choose a date.";
    else if (v.date < today) next.date = "Please choose today or a later date.";
    else if (!hours) next.date = "The showroom is closed on that day. Please choose another date.";
    if (!v.time) next.time = "Please choose a time.";
    else if (!next.date && !visitSlotsFor(v.date).includes(v.time)) {
      next.time =
        hours && !isByAppointment(hours)
          ? `On that day we are open ${hoursLabel(hours)} (${hours.days}). Please choose one of the listed times.`
          : "Please choose one of the listed times.";
    }
  }

  if (mode === "search" && !v.message) next.message = "Tell us briefly what you are looking for.";
  return next;
}
