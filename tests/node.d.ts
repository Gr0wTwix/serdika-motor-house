// The few Node built-ins the tests use, typed by hand so the project needs no @types/node
// (the app itself never runs in Node). Replace with @types/node if the tests grow.
declare module "node:fs" {
  interface Bytes {
    subarray(start: number, end: number): Bytes;
    toString(encoding: "latin1" | "utf8"): string;
    readUInt32BE(offset: number): number;
  }
  export function readFileSync(path: string | URL, encoding: "utf8"): string;
  export function readFileSync(path: string | URL): Bytes;
  export function existsSync(path: string | URL): boolean;
  export function readdirSync(path: string): string[];
  export function statSync(path: string): { isDirectory(): boolean };
}

declare module "node:path" {
  export function join(...parts: string[]): string;
}
