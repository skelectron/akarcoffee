/** Env value without a stray BOM or surrounding whitespace/newlines (easy to pick up when pasting or piping). */
export const env = (name: string) => (process.env[name] ?? "").replace(/^﻿/, "").trim();
