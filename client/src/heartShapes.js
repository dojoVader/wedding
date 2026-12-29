// Line-drawn shapes on a 100 × 100 canvas, used on the invitation.
export const SHAPES = {
  // One pen stroke, with the ends crossing at the bottom
  heart: ['M46 92 C40 74 8 56 8 32 C8 12 36 6 48 34 C58 4 92 8 90 34 C88 58 58 72 40 96'],
  // A heart that ends in a small loop
  looped: ['M50 86 C24 66 6 48 12 28 C18 10 42 12 50 36 C56 12 84 8 90 28 C96 52 66 70 48 88 C40 98 28 94 34 86 C40 78 56 88 70 94'],
  // Two hearts, one inside the other
  double: [
    'M40 90 C34 70 4 56 6 32 C8 12 34 10 42 34 C50 10 78 12 78 34 C78 56 48 70 40 90',
    'M60 84 C56 70 34 62 36 46 C38 32 56 32 60 48 C66 32 86 34 86 48 C86 64 66 70 60 84',
  ],
  butterfly: [
    'M50 64 C36 28 8 22 8 42 C8 58 34 62 50 64 C64 62 92 54 92 36 C92 18 62 30 50 64 C40 66 22 74 28 84 C34 92 48 78 50 64 C54 78 68 88 74 78 C78 68 62 64 50 64',
  ],
}
