import { site } from "../data/site";

const price = new Intl.NumberFormat("bg-BG", { style: "currency", currency: site.currency, maximumFractionDigits: 0 });
const km = new Intl.NumberFormat("bg-BG");

const exact = new Intl.NumberFormat("bg-BG", { style: "currency", currency: site.currency, minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const formatPrice = (n: number) => price.format(n);
/** With cents, for amounts where they matter (monthly payments). */
export const formatPriceExact = (n: number) => exact.format(n);
/** A plain number as the site prints it: "7,9", "145 000". */
export const formatNumber = (n: number) => km.format(n);
export const formatKm = (n: number) => `${km.format(n)} km`;
