// Validation of the enquiry dialog (src/components/Inquiry.tsx).
import { describe, expect, it } from "vitest";
import { vehicles } from "../src/data/vehicles";
import { validateInquiry, type InquiryValues } from "../src/lib/inquiry";

const TODAY = "2026-12-10"; // a Thursday
const MONDAY = "2026-12-14";
const SATURDAY = "2026-12-12";
const SUNDAY = "2026-12-13";
const CAR = vehicles[0]!.slug;

const values = (over: Partial<InquiryValues> = {}): InquiryValues => ({
  vehicle: "", name: "Maria Petrova", email: "maria@example.bg", phone: "", date: "", time: "", car: "", year: "", mileage: "", message: "", photos: [],
  ...over,
});

describe("vehicle enquiry", () => {
  it("cannot be sent without a car", () => {
    expect(validateInquiry("vehicle", values(), TODAY)).toEqual({ vehicle: "Please select a vehicle." });
  });

  it("cannot be sent for a car that is not in the inventory", () => {
    expect(validateInquiry("vehicle", values({ vehicle: "no-such-car" }), TODAY)).toEqual({ vehicle: "Please select a vehicle." });
  });

  it("is valid with a car, a name and an email", () => {
    expect(validateInquiry("vehicle", values({ vehicle: CAR }), TODAY)).toEqual({});
  });
});

describe("visit booking", () => {
  const visit = (over: Partial<InquiryValues>) => validateInquiry("visit", values({ date: MONDAY, time: "11:00", ...over }), TODAY);

  it("does not need a car (general visit)", () => {
    expect(visit({})).toEqual({});
    expect(visit({ vehicle: CAR })).toEqual({});
  });

  it("needs a date that is today or later, and a time", () => {
    expect(visit({ date: "", time: "" })).toEqual({ date: "Please choose a date.", time: "Please choose a time." });
    expect(visit({ date: "2026-12-09" })).toEqual({ date: "Please choose today or a later date." });
    expect(visit({ date: TODAY })).toEqual({});
    expect(visit({ date: "2027-02-31" }).date).toBe("Please choose a date.");
    expect(visit({ date: "31/12/2027" }).date).toBe("Please choose a date.");
  });

  it("refuses a time outside that day's opening hours (Saturday 10:00 – 16:00)", () => {
    expect(visit({ date: SATURDAY, time: "09:30" }).time).toMatch(/Saturday/);
    expect(visit({ date: SATURDAY, time: "16:30" }).time).toMatch(/10:00 – 16:00/);
    expect(visit({ date: SATURDAY, time: "15:00" })).toEqual({});
    expect(visit({ date: MONDAY, time: "16:30" })).toEqual({});
  });

  it("refuses a time that is not one of the offered slots", () => {
    expect(visit({ time: "03:00" }).time).toBeTruthy();
  });

  it("accepts any offered slot on a by-appointment day (Sunday)", () => {
    expect(visit({ date: SUNDAY, time: "09:30" })).toEqual({});
  });
});

describe("other forms keep their rules", () => {
  it("valuation needs make and model, a plausible year, mileage, and at most 10 image files", () => {
    expect(validateInquiry("sell", values(), TODAY)).toEqual({
      car: "Please enter the make and model.",
      year: "Please enter a valid year.",
      mileage: "Please enter the mileage in km.",
    });
    const ok = values({ car: "Porsche Cayenne S", year: "2019", mileage: "84000" });
    expect(validateInquiry("sell", ok, TODAY)).toEqual({});
    expect(validateInquiry("sell", { ...ok, year: "2028" }, TODAY).year).toBeTruthy();
    expect(validateInquiry("sell", { ...ok, year: "2027" }, TODAY)).toEqual({});
    expect(validateInquiry("sell", { ...ok, photos: Array.from({ length: 11 }, () => ({ type: "image/jpeg" })) }, TODAY).photos).toMatch(/up to 10/);
    expect(validateInquiry("sell", { ...ok, photos: [{ type: "application/pdf" }] }, TODAY).photos).toMatch(/image files/);
  });

  it("photo request needs only an email", () => {
    expect(validateInquiry("photos", values({ name: "", vehicle: CAR }), TODAY)).toEqual({});
    expect(validateInquiry("photos", values({ name: "", email: "nope", vehicle: CAR }), TODAY)).toEqual({
      email: "Please enter a valid email address, like name@domain.bg.",
    });
  });

  it("find-me-a-car needs a description", () => {
    expect(validateInquiry("search", values(), TODAY)).toEqual({ message: "Tell us briefly what you are looking for." });
  });

  it("phone is optional but must look like a number when given", () => {
    expect(validateInquiry("search", values({ message: "An estate", phone: "abc" }), TODAY).phone).toBeTruthy();
    expect(validateInquiry("search", values({ message: "An estate", phone: "+359 88 123 4567" }), TODAY)).toEqual({});
  });
});

describe("error order", () => {
  it("lists errors in the order the fields appear, so focus goes to the first one on screen", () => {
    expect(Object.keys(validateInquiry("vehicle", values({ name: "", email: "" }), TODAY))).toEqual(["vehicle", "name", "email"]);
    expect(Object.keys(validateInquiry("sell", values({ name: "", email: "" }), TODAY))).toEqual(["car", "year", "mileage", "name", "email"]);
    expect(Object.keys(validateInquiry("visit", values({ name: "", phone: "x" }), TODAY))).toEqual(["name", "phone", "date", "time"]);
  });
});
