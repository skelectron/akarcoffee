/** Coffee constants shared by server and client code. */
export type Roast = "light" | "medium" | "medium-dark" | "dark";
export const ROASTS: Roast[] = ["light", "medium", "medium-dark", "dark"];
export const GRINDS = ["whole", "espresso", "moka", "filter", "french"] as const;
export type Grind = (typeof GRINDS)[number];
