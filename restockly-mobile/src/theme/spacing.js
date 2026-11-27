// The ONE place that stores spacing and corner sizes.
// Why: using only a few numbers (4, 8, 12, 16, 24, 32) keeps the layout calm and
// even. If every screen invented its own gaps, the app would look messy.

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32
};

// Corner sizes. Cards and buttons use a friendly, rounded look.
export const radius = {
  input: 16,
  button: 16,
  card: 18,
  tile: 20,
  pill: 999
};
