/**
 * MUI styles for the ErrorBoundary fallback screen: a full-viewport,
 * centered message in the booth's dark shell colors.
 */
export const errorBoundaryStyles = {
  container: {
    minHeight: "100dvh",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    padding: 3,
    textAlign: "center",
    background: "#171423",
    color: "#fffaf7",
    fontFamily: '"Avenir Next", Avenir, "Segoe UI", sans-serif',
  },
  title: {
    fontSize: "1.75rem",
    fontWeight: 700,
  },
  body: {
    maxWidth: 420,
    color: "rgba(255,250,247,0.75)",
  },
};
