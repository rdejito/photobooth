import { fireEvent, render, screen } from "@testing-library/react";
import ErrorBoundary from "../molecules/ErrorBoundary.jsx";

function Thrower() {
  throw new Error("boom");
}

describe("ErrorBoundary", () => {
  const originalLocation = window.location;

  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(window, "location", {
      value: originalLocation,
      configurable: true,
    });
  });

  it("renders its children when nothing throws", () => {
    render(
      <ErrorBoundary>
        <p>booth contents</p>
      </ErrorBoundary>,
    );

    expect(screen.getByText("booth contents")).toBeTruthy();
  });

  it("shows a fallback with a reload action when a child throws", () => {
    const reload = vi.fn();
    Object.defineProperty(window, "location", {
      value: { ...originalLocation, reload },
      configurable: true,
    });

    render(
      <ErrorBoundary>
        <Thrower />
      </ErrorBoundary>,
    );

    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).toBeTruthy();
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(document.activeElement).toBe(heading);
    fireEvent.click(screen.getByRole("button", { name: /reload/i }));
    expect(reload).toHaveBeenCalledOnce();
  });
});
