/**
 * The figures the books print for the student to trace in the air (workbook pp. 21, 23, 24),
 * after the neumes of the St. Gall manuscripts. Outlines follow the workbook scan.
 */
export const TRACES = {
  pes: { path: 'M12 46 C-2 66 2 84 22 82 C46 80 78 40 99 2', width: 100, height: 84 },
  clivis: { path: 'M2 59 C16 30 36 2 52 2 C72 2 66 24 48 52', width: 68, height: 60 },
  torculus: { path: 'M5 52 C-2 66 2 75 14 75 C44 75 66 2 96 2 C122 2 114 26 95 53', width: 114, height: 77 },
  porrectus: { path: 'M2 61 C14 34 32 2 46 2 C66 2 60 30 49 69 L97 24', width: 98, height: 70 },
} as const;

export type TraceName = keyof typeof TRACES;
