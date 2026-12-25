export const FILTERS = [
  { id: 'original', label: 'Original', css: 'none' },
  { id: 'bw', label: 'B&W', css: 'grayscale(1) contrast(1.08)' },
  {
    id: 'warm',
    label: 'Warm Film',
    css: 'sepia(0.24) saturate(1.18) contrast(1.05) brightness(1.03)',
  },
  {
    id: 'faded',
    label: 'Faded',
    css: 'contrast(0.86) saturate(0.78) brightness(1.09) sepia(0.1)',
  },
  {
    id: 'cool',
    label: 'Cool',
    css: 'saturate(1.08) contrast(1.04) brightness(1.02) hue-rotate(-12deg)',
  },
  {
    id: 'vintage',
    label: 'Vintage',
    css: 'sepia(0.52) contrast(0.95) saturate(0.85) brightness(1.02)',
  },
]
