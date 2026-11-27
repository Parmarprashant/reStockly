// The ONE place that stores every colour in the app.
// Why: with all colours in a single file we can restyle the whole app by editing
// a few lines, and no screen can invent its own slightly-different green.
// Deep green = growth, money, stock. Saffron = a warm, familiar Indian accent.
// The text colours are picked to stay readable on a bright, sunny morning.

export const colors = {
  // Brand
  primary: '#0B6E4F', // deep green: main buttons and headers
  primaryDark: '#07523B', // darker green: gradient end and pressed states
  accent: '#FF9933', // warm saffron: small highlights

  // Surfaces
  background: '#F5F7F3', // soft off-white page background
  card: '#FFFFFF', // the white cards that sit on the background
  greenSoft: '#E3F1EA', // soft green tint: icon circles and the profile header
  border: '#E2E6E0', // faint line around inputs and cards

  // Text
  text: '#12241C', // near-black green: strong contrast on white
  textMuted: '#5A6B62', // secondary text, still readable outdoors

  // Status colours (used by StatusBadge and stock warnings)
  critical: '#D32F2F', // red: order today
  soon: '#E08A00', // amber: order in the next few days
  ok: '#2E7D32', // green: nothing to do

  // Helpers
  white: '#FFFFFF',
  dangerSurface: '#FDECEA' // pale red box behind an error message
};
