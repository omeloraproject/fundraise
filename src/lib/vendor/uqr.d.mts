/** The squares of a QR code, true for dark, with a blank border around them. */
export function encode(data: string, options?: { ecc?: "L" | "M" | "Q" | "H"; border?: number }): { size: number; data: boolean[][] };
