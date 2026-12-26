import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

export const aureviaTheme = defineTheme({
  name: 'aurevia',
  extends: neutralTheme,
  tokens: {
    '--color-background-body': '#F8F7F2',
    '--color-background-surface': '#FFFFFF',
    '--color-background-card': '#FFFFFF',
    '--color-background-muted': '#F1ECE2',
    '--color-accent': '#D4AF37',
    '--color-on-accent': '#0B1F44',
    '--color-text-primary': '#0B1F44',
    '--color-text-secondary': '#6B7280',
    '--color-text-accent': '#0B1F44',
    '--color-border': '#C9B08A',
    '--color-border-emphasized': '#C9B08A',
    '--color-border-control': '#6B7280',
  },
  typography: {
    scale: {base: 16, ratio: 1.2},
    body: {family: 'Montserrat', fallbacks: 'Arial, sans-serif'},
    heading: {
      family: 'Playfair Display',
      fallbacks: 'Georgia, serif',
      weight: 'medium',
      weights: {1: 'medium', 2: 'medium'},
    },
    code: {family: 'monospace', fallbacks: 'monospace'},
  },
});
