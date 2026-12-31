import { createSystem, defaultConfig, defineConfig } from "@chakra-ui/react";
import { checkboxAnatomy, progressAnatomy, tableAnatomy } from "@chakra-ui/react/anatomy";

const FONT_STACK =
  'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

const config = defineConfig({
  globalCss: {
    // Keeps digits the same width so amounts line up in cards and tables.
    "table, dl": { fontVariantNumeric: "tabular-nums" },
  },
  theme: {
    tokens: {
      fonts: {
        body: { value: FONT_STACK },
        heading: { value: FONT_STACK },
      },
      colors: {
        brand: {
          50: { value: "#ecfdf5" },
          100: { value: "#d1fae5" },
          200: { value: "#a7f3d0" },
          300: { value: "#6ee7b7" },
          400: { value: "#34d399" },
          500: { value: "#10b981" },
          600: { value: "#059669" },
          700: { value: "#047857" },
          800: { value: "#065f46" },
          900: { value: "#064e3b" },
          950: { value: "#022c22" },
        },
      },
    },
    semanticTokens: {
      colors: {
        brand: {
          contrast: { value: { _light: "white", _dark: "{colors.gray.900}" } },
          fg: { value: { _light: "{colors.brand.700}", _dark: "{colors.gray.300}" } },
          subtle: { value: { _light: "{colors.brand.50}", _dark: "{colors.gray.800}" } },
          muted: { value: { _light: "{colors.brand.100}", _dark: "{colors.gray.700}" } },
          emphasized: { value: { _light: "{colors.brand.200}", _dark: "{colors.gray.600}" } },
          solid: { value: { _light: "{colors.brand.700}", _dark: "{colors.gray.200}" } },
          focusRing: { value: { _light: "{colors.brand.600}", _dark: "{colors.gray.400}" } },
          border: { value: { _light: "{colors.brand.200}", _dark: "{colors.gray.600}" } },
        },
        // Dark surfaces get lighter as they come forward: canvas, panel, hover.
        bg: {
          DEFAULT: { value: { _light: "{colors.white}", _dark: "#111111" } },
          canvas: { value: { _light: "#f5f7f6", _dark: "#111111" } },
          panel: { value: { _light: "{colors.white}", _dark: "#171717" } },
          subtle: { value: { _light: "#f8faf9", _dark: "#1c1c1c" } },
          muted: { value: { _light: "#eff3f1", _dark: "#242424" } },
          emphasized: { value: { _light: "#e2e8e5", _dark: "#2e2e2e" } },
        },
        fg: {
          DEFAULT: { value: { _light: "#14201c", _dark: "#f4f4f5" } },
          subtle: { value: { _light: "{colors.gray.500}", _dark: "{colors.gray.400}" } },
        },
        border: {
          DEFAULT: { value: { _light: "#dfe6e3", _dark: "#2e2e2e" } },
          muted: { value: { _light: "#e9eeec", _dark: "#242424" } },
          subtle: { value: { _light: "#e6ebe9", _dark: "#262626" } },
          emphasized: { value: { _light: "#c6d0cc", _dark: "#3f3f46" } },
        },
      },
      shadows: {
        panel: {
          value: {
            _light: "0 1px 2px rgba(16, 40, 32, 0.05), 0 4px 16px rgba(16, 40, 32, 0.04)",
            _dark: "0 1px 2px rgba(0, 0, 0, 0.3)",
          },
        },
      },
    },
    recipes: {
      button: {
        variants: { variant: { solid: { colorPalette: "brand" } } },
      },
      skeleton: {
        // The default sweep takes 5s, too slow to notice on short loads.
        base: { "--duration": "2.5s" },
        defaultVariants: { variant: "shine" },
      },
    },
    slotRecipes: {
      checkbox: {
        slots: checkboxAnatomy.keys(),
        base: { root: { colorPalette: "brand" } },
      },
      progress: {
        slots: progressAnatomy.keys(),
        base: { root: { colorPalette: "brand" } },
      },
      table: {
        slots: tableAnatomy.keys(),
        // Tables sit on panels; the default row background is the page one.
        variants: { variant: { line: { row: { bg: "bg.panel" } } } },
      },
    },
  },
});

export const system = createSystem(defaultConfig, config);
