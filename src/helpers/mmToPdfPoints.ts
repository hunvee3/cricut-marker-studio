/** Millimeters to PDF points (1 pt = 1/72 in). */
export const MM_TO_PT = 72 / 25.4;

export const mmToPdfPoints = (mm: number): number => mm * MM_TO_PT;
