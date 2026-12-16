import { downloadDataUrl, littleMomentsFilename } from "../download.js";

describe("littleMomentsFilename", () => {
  it("builds the app-wide photo filename", () => {
    expect(littleMomentsFilename("abc-123")).toBe("little-moments-abc-123.jpg");
  });
});

describe("downloadDataUrl", () => {
  it("clicks a temporary anchor with the data URL and filename", () => {
    const dataUrl = "data:image/png;base64,iVBORw0KGgo=";
    let element;
    let wasConnectedDuringClick;
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(function click() {
        element = this;
        wasConnectedDuringClick = this.isConnected;
      });

    downloadDataUrl(dataUrl, littleMomentsFilename("snap-7"));

    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(element.href).toBe(dataUrl);
    expect(element.download).toBe("little-moments-snap-7.jpg");
    // Some browsers ignore clicks on detached anchors, so the anchor is
    // attached for the click and removed afterwards.
    expect(wasConnectedDuringClick).toBe(true);
    expect(document.body.contains(element)).toBe(false);
  });

  it("removes the anchor and propagates when click() throws", () => {
    let element;
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function click() {
      element = this;
      throw new Error("click failed");
    });

    expect(() =>
      downloadDataUrl("data:image/png;base64,iVBORw0KGgo=", "x.jpg"),
    ).toThrow("click failed");
    expect(document.body.contains(element)).toBe(false);
  });

  it("does nothing for an empty data URL", () => {
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    downloadDataUrl("", "little-moments-x.jpg");
    downloadDataUrl(undefined, "little-moments-x.jpg");

    expect(clickSpy).not.toHaveBeenCalled();
  });
});