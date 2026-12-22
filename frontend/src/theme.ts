import { extendTheme, type ThemeConfig } from '@chakra-ui/react';

// Color mode: the app starts dark (the landing page is designed dark-first)
// and remembers the visitor's choice in localStorage once they use the
// toggle in the Nav. Change `initialColorMode` to 'light' for a light
// default, or set `useSystemColorMode: true` to follow the visitor's OS.
const config: ThemeConfig = {
  initialColorMode: 'dark',
  useSystemColorMode: false,
};

// A Chakra "theme token" is just a named value (color, spacing, etc.) you
// can reference anywhere as e.g. bg="brand.600" instead of a raw hex code.
//
// A *semantic* token is a token with two values, one per color mode. Write
// bg="bg.surface" once and Chakra picks the white or the dark-grey value
// depending on the current mode, so components never need to know which
// mode is active. Use these (not raw "white" / "gray.600") for anything
// that has to work in both modes.
const theme = extendTheme({
  config,
  fonts: {
    // Fonts come from the @fontsource packages imported in main.tsx
    // (self-hosted, so no visitor IPs are sent to Google). If a font is
    // missing the next one in the list is used.
    heading: `'Anton', Impact, 'Arial Narrow Bold', sans-serif`,
    body: `'Inter Variable', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`,
    mono: `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace`,
  },
  colors: {
    // A Chakra color needs the FULL 50-900 scale. Solid buttons use
    // brand.500 in light mode but brand.200 in dark mode; with those shades
    // missing the dark-mode button had no background at all (it looked
    // dark/empty). 200 is the pale mint used elsewhere on dark backgrounds.
    brand: {
      50: '#eaf7ee',
      100: '#c9ebd3',
      200: '#d4f5c9',
      300: '#b4e8a4',
      400: '#4caf6e',
      500: '#1f7a3d',
      600: '#196632',
      700: '#14532d',
      800: '#0f3f23',
      900: '#0a2a18',
    },
    gold: {
      50: '#fdf3e0',
      500: '#e0a030',
    },
    sky: {
      50: '#eaf4fb',
      500: '#2b7fb8',
    },
    ink: {
      500: '#111111',
    },
    // The pale mint used for big headlines and accents on dark backgrounds.
    mint: {
      100: '#e9fbe3',
      200: '#d4f5c9',
      300: '#b4e8a4',
    },
    // The brighter green used for primary buttons on dark backgrounds.
    emerald: {
      500: '#16885f',
      600: '#117350',
    },
  },
  semanticTokens: {
    colors: {
      'bg.page': { default: '#f7f7f8', _dark: '#111311' },
      'bg.surface': { default: 'white', _dark: '#1a1d1a' },
      'bg.alt': { default: '#eef3ee', _dark: '#161916' },
      // The top nav bar: white in light mode, near-black in dark mode.
      'bg.nav': { default: 'white', _dark: '#0c0e0c' },
      'fg.main': { default: '#1a1a1a', _dark: '#eef3ee' },
      'fg.muted': { default: 'gray.600', _dark: '#a3ada3' },
      line: { default: 'gray.200', _dark: 'whiteAlpha.200' },
      // Headlines, eyebrow labels and links: deep green on light, mint on dark.
      accent: { default: 'brand.600', _dark: 'mint.200' },
    },
  },
  styles: {
    global: {
      body: {
        bg: 'bg.page',
        color: 'fg.main',
      },
    },
  },
  components: {
    Button: {
      defaultProps: {
        colorScheme: 'brand',
      },
    },
    // Anton only ships one weight; asking for "bold" would make the browser
    // fake it and smear the letters.
    Heading: {
      baseStyle: {
        fontWeight: 400,
        letterSpacing: '0.01em',
      },
    },
  },
});

export default theme;
