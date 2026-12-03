export interface Series {
  key: string;
  label: string;
  // A CSS color, usually one of the --viz-N variables
  color: string;
}

// Any record: the values are read by key
export type Row = object;

export const num = (row: Row, key: string): number =>
  Number((row as Record<string, unknown>)[key]) || 0;

export const str = (row: Row, key: string): string =>
  String((row as Record<string, unknown>)[key]);
