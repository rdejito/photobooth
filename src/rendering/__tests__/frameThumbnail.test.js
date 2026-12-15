import { getFrameThumbnail, clearFrameThumbnailCache } from "../frameThumbnail.js";

const THUMBNAIL = "data:image/jpeg;base64,thumb";

function createStubContext() {
  const gradient = { addColorStop: () => {} };
  return new Proxy(
    {},
    {
      get(target, property) {
        if (property === "measureText") return () => ({ width: 0 });
        if (property === "createLinearGradient" || property === "createRadialGradient") {
          return () => gradient;
        }
        if (property in target) return target[property];
        return vi.fn();
      },
      set(target, property, value) {
        target[property] = value;
        return true;
      },
    },
  );
}

function deferred() {
  let resolve;
  const promise = new Promise((settle) => {
    resolve = settle;
  });
  return { promise, resolve };
}

describe("frame thumbnails", () => {
  beforeEach(() => {
    clearFrameThumbnailCache();
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: { load: vi.fn(() => Promise.resolve([])) },
    });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(createStubContext);
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(THUMBNAIL);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders only after the frame's fonts have loaded", async () => {
    const fontsReady = deferred();
    document.fonts.load.mockImplementation(() => fontsReady.promise);

    const pending = getFrameThumbnail("pop");

    expect(HTMLCanvasElement.prototype.toDataURL).not.toHaveBeenCalled();

    fontsReady.resolve([]);

    await expect(pending).resolves.toBe(THUMBNAIL);
    expect(HTMLCanvasElement.prototype.toDataURL).toHaveBeenCalledTimes(1);
  });

  it("shares one render between concurrent requests", async () => {
    const fontsReady = deferred();
    document.fonts.load.mockImplementation(() => fontsReady.promise);

    const first = getFrameThumbnail("pop");
    const second = getFrameThumbnail("pop");

    fontsReady.resolve([]);
    await expect(Promise.all([first, second])).resolves.toEqual([THUMBNAIL, THUMBNAIL]);
    expect(HTMLCanvasElement.prototype.toDataURL).toHaveBeenCalledTimes(1);
  });

  it("reuses a rendered thumbnail without reloading fonts or redrawing", async () => {
    await getFrameThumbnail("pop");
    document.fonts.load.mockClear();
    HTMLCanvasElement.prototype.toDataURL.mockClear();

    await expect(getFrameThumbnail("pop")).resolves.toBe(THUMBNAIL);
    expect(document.fonts.load).not.toHaveBeenCalled();
    expect(HTMLCanvasElement.prototype.toDataURL).not.toHaveBeenCalled();
  });

  it("renders real thumbnails at 148px wide, preserving layout aspect", async () => {
    const sizes = [];
    HTMLCanvasElement.prototype.toDataURL.mockImplementation(function captureSize() {
      sizes.push([this.width, this.height]);
      return THUMBNAIL;
    });

    await getFrameThumbnail("classic", "single-horizontal");
    await getFrameThumbnail("classic", "single-vertical");
    await getFrameThumbnail("classic", "grid-2x2");

    // Design sizes 1280x360 / 340x1090 / 720x696 scaled to width 148 —
    // not the full-size design canvas the non-burst path used to produce.
    expect(sizes).toEqual([
      [148, 42],
      [148, 474],
      [148, 143],
    ]);
  });

  it("does not cache a failed render: a null context is retried next time", async () => {
    let available = false;
    HTMLCanvasElement.prototype.getContext.mockImplementation(() =>
      available ? createStubContext() : null,
    );

    await expect(getFrameThumbnail("classic")).resolves.toBe("");

    available = true;
    await expect(getFrameThumbnail("classic")).resolves.toBe(THUMBNAIL);
  });

  it("does not cache when only the output (thumbnail) context is unavailable", async () => {
    let outputAvailable = false;
    let contextCalls = 0;
    HTMLCanvasElement.prototype.getContext.mockImplementation(() => {
      contextCalls += 1;
      // First attempt: scratch context succeeds, output context fails.
      if (!outputAvailable && contextCalls === 2) return null;
      return createStubContext();
    });

    await expect(getFrameThumbnail("classic")).resolves.toBe("");

    outputAvailable = true;
    await expect(getFrameThumbnail("classic")).resolves.toBe(THUMBNAIL);
  });

  it("returns an empty string for an unknown frame or layout instead of throwing", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    await expect(getFrameThumbnail("does-not-exist")).resolves.toBe("");
    await expect(getFrameThumbnail("classic", "unsupported")).resolves.toBe("");
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it("renders again after the cache is cleared", async () => {
    await getFrameThumbnail("pop");
    clearFrameThumbnailCache();
    HTMLCanvasElement.prototype.toDataURL.mockClear();

    await expect(getFrameThumbnail("pop")).resolves.toBe(THUMBNAIL);
    expect(HTMLCanvasElement.prototype.toDataURL).toHaveBeenCalledTimes(1);
  });
});
