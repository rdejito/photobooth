import { createTheme } from "@mui/material/styles";

const muiTheme = createTheme({
  palette: {
    primary: {
      light: "#fda4af",
      main: "#be185d",
      dark: "#9d174d",
      contrastText: "#ffffff",
    },
    text: {
      primary: "#111827",
    },
  },
  typography: {
    fontFamily: '"Inter", "Segoe UI", sans-serif',
    body1: {
      lineHeight: 1.5,
      fontWeight: 400,
    },
  },
  shape: {
    borderRadius: 16,
  },
  components: {
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          textTransform: "none",
        },
      },
    },
    MuiCssBaseline: {
      styleOverrides: {
        // The booth is a locked 100dvh dark screen; a light document behind it
        // shows through on iOS overscroll/toolbar resize as a pale band.
        //
        // Never put `overflow` here. The root element's overflow is propagated
        // to the viewport, and mobile WebKit/Blink react by no longer treating
        // the document as a normal scrolling page — the join screen can freeze
        // completely. Containment belongs on the panels that scroll instead
        // (see styles/boothIntro.js and styles/boothTemplate.js).
        html: {
          background: "#171423",
        },
        body: {
          margin: 0,
          minHeight: "100vh",
          color: "#fffaf7",
          background: "#171423",
          fontSynthesis: "none",
          textRendering: "optimizeLegibility",
          WebkitFontSmoothing: "antialiased",
          MozOsxFontSmoothing: "grayscale",
        },
        "button, input, textarea, select": { font: "inherit" },
        "#root": { minHeight: "100vh" },
        // Our own thin scrollbar everywhere, replacing the browser's chunky
        // default: Firefox via scrollbar-width/color, WebKit/Chromium via
        // the ::-webkit-scrollbar pseudos. The thumb stays functional (it
        // is restyled, not removed) in the palette's peach accent.
        "*": {
          scrollbarWidth: "thin",
          scrollbarColor: "rgba(233,167,127,0.45) transparent",
        },
        "*::-webkit-scrollbar": { width: 8, height: 8 },
        "*::-webkit-scrollbar-track": { backgroundColor: "transparent" },
        "*::-webkit-scrollbar-thumb": {
          backgroundColor: "rgba(233,167,127,0.45)",
          borderRadius: "99px",
        },
        "*::-webkit-scrollbar-thumb:hover": {
          backgroundColor: "rgba(233,167,127,0.72)",
        },
        "*::-webkit-scrollbar-corner": { backgroundColor: "transparent" },
      },
    },
  },
});

export default muiTheme;
