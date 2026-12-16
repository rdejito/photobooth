import { Component, createRef } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import ActionButton from "../atoms/ActionButton.jsx";
import { errorBoundaryStyles } from "../../theme/styles/errorBoundary.js";

/**
 * ErrorBoundary — last-resort guard around the app. Any render error in the
 * tree swaps the whole UI for a plain-language fallback with a reload
 * action, instead of whitescreening. Saved snapshots live in localStorage
 * and survive the reload.
 *
 * @param {object} props
 * @param {React.ReactNode} props.children - The app tree to guard.
 */
export default class ErrorBoundary extends Component {
  state = { error: null };

  headingRef = createRef();

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error("Little Moments hit an unexpected error:", error);
    // Move focus to the fallback heading so keyboard/screen-reader users
    // land on the announcement instead of a replaced, unfocused document.
    this.headingRef.current?.focus();
  }

  reload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <Box role="alert" sx={errorBoundaryStyles.container}>
        <Typography
          component="h1"
          ref={this.headingRef}
          tabIndex={-1}
          sx={errorBoundaryStyles.title}
        >
          Something went wrong
        </Typography>
        <Typography component="p" sx={errorBoundaryStyles.body}>
          The booth hit an unexpected problem. Reloading usually fixes it —
          your saved snapshots stay on this device.
        </Typography>
        <ActionButton onClick={this.reload}>Reload</ActionButton>
      </Box>
    );
  }
}
