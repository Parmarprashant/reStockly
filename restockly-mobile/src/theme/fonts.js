// The ONE place that stores text sizes and weights.
// Why: body text is never smaller than 16 so it stays readable in sunlight, and
// using only four sizes keeps every screen looking consistent.

export const fonts = {
  title: 28,
  heading: 20,
  body: 17,
  small: 14
};

export const weights = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700'
};
