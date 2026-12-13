import { StrictMode } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { usePhotoGallery } from "../usePhotoGallery.js";

const STORAGE_KEY = "photobooth-gallery";

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("usePhotoGallery loading", () => {
  it.each([
    ["null", "null"],
    ["an object", JSON.stringify({ photos: [] })],
  ])("ignores stored JSON that is %s", (_label, stored) => {
    localStorage.setItem(STORAGE_KEY, stored);

    const { result } = renderHook(() => usePhotoGallery());

    expect(result.current.gallery).toEqual([]);
    act(() => {
      result.current.addPhoto("data:image/png;base64,photo", "classic");
    });
    expect(result.current.gallery).toHaveLength(1);
  });
});

describe("usePhotoGallery persistence", () => {
  it("reloads a saved photo with its frame and layout", () => {
    const first = renderHook(() => usePhotoGallery());
    act(() => {
      first.result.current.addPhoto(
        "data:image/png;base64,photo",
        "classic",
        "grid-2x2",
      );
    });
    first.unmount();

    const second = renderHook(() => usePhotoGallery());

    expect(second.result.current.gallery).toEqual([
      expect.objectContaining({
        dataUrl: "data:image/png;base64,photo",
        frame: "classic",
        layout: "grid-2x2",
      }),
    ]);
  });

  it("keeps a deleted photo out of storage", () => {
    const first = renderHook(() => usePhotoGallery());
    let photo;
    act(() => {
      photo = first.result.current.addPhoto("data:image/png;base64,photo", "classic");
    });
    act(() => {
      first.result.current.deletePhoto(photo.id);
    });
    first.unmount();

    const second = renderHook(() => usePhotoGallery());

    expect(second.result.current.gallery).toEqual([]);
  });

  it("defaults a gallery entry to the horizontal layout", () => {
    const { result } = renderHook(() => usePhotoGallery());

    let photo;
    act(() => {
      photo = result.current.addPhoto("data:image/png;base64,photo", "classic");
    });

    expect(photo).toMatchObject({
      dataUrl: "data:image/png;base64,photo",
      frame: "classic",
      layout: "single-horizontal",
    });
  });

  it("recovers from malformed stored JSON", () => {
    localStorage.setItem(STORAGE_KEY, "{not json");
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const { result } = renderHook(() => usePhotoGallery());

    expect(result.current.gallery).toEqual([]);
    expect(warnSpy).toHaveBeenCalled();
  });

  it("leaves unreadable stored bytes untouched until the gallery changes", () => {
    const raw = "{not json";
    localStorage.setItem(STORAGE_KEY, raw);
    vi.spyOn(console, "warn").mockImplementation(() => {});

    const { result, unmount } = renderHook(() => usePhotoGallery());

    expect(result.current.storageStatus).toMatch(/left untouched/i);
    expect(localStorage.getItem(STORAGE_KEY)).toBe(raw);
    unmount();
    expect(localStorage.getItem(STORAGE_KEY)).toBe(raw);
  });

  it("leaves unreadable bytes untouched under StrictMode effect replay", () => {
    const raw = "{not json";
    localStorage.setItem(STORAGE_KEY, raw);
    vi.spyOn(console, "warn").mockImplementation(() => {});

    const { result } = renderHook(() => usePhotoGallery(), { wrapper: StrictMode });

    // StrictMode replays effects in development: the replayed run must not
    // burn the skip-first-write guard and overwrite the unreadable bytes.
    expect(localStorage.getItem(STORAGE_KEY)).toBe(raw);
    expect(result.current.storageStatus).toMatch(/left untouched/i);
  });
});

describe("usePhotoGallery loading robustness", () => {
  it("survives a throwing storage read instead of crashing render", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("Blocked", "SecurityError");
    });
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const { result } = renderHook(() => usePhotoGallery());

    expect(result.current.gallery).toEqual([]);
    expect(result.current.storageStatus).toMatch(/left untouched/i);
    expect(warnSpy).toHaveBeenCalled();
  });

  it("drops malformed stored entries and keeps valid ones", () => {
    const valid = {
      id: 2,
      dataUrl: "data:image/jpeg;base64,photo",
      frame: "classic",
      layout: "grid-2x2",
      takenAt: "12/11/2026",
    };
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([null, 42, "photo", {}, { id: 1 }, { dataUrl: "x" }, valid]),
    );

    const { result } = renderHook(() => usePhotoGallery());

    expect(result.current.gallery).toEqual([valid]);
    act(() => {
      result.current.deletePhoto(valid.id);
    });
    expect(result.current.gallery).toEqual([]);
  });
});

describe("usePhotoGallery storage status", () => {
  it("reports a full browser storage instead of failing silently", async () => {
    const { result } = renderHook(() => usePhotoGallery());
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Quota exceeded", "QuotaExceededError");
    });

    act(() => {
      result.current.addPhoto("data:image/png;base64,photo", "classic");
    });

    await waitFor(() => {
      expect(result.current.storageStatus).toMatch(/storage is full/i);
    });
    expect(result.current.gallery).toHaveLength(1);
  });

  it("recovers the status when a later write succeeds after quota errors", async () => {
    const { result } = renderHook(() => usePhotoGallery());
    let quotaFull = true;
    const original = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function setItem(key, value) {
      if (quotaFull) throw new DOMException("Quota exceeded", "QuotaExceededError");
      return original.call(this, key, value);
    });

    let photo;
    act(() => {
      photo = result.current.addPhoto("data:image/png;base64,photo", "classic");
    });
    await waitFor(() => {
      expect(result.current.storageStatus).toMatch(/storage is full/i);
    });

    quotaFull = false;
    act(() => {
      result.current.deletePhoto(photo.id);
    });

    await waitFor(() => {
      expect(result.current.storageStatus).toBe("");
    });
    expect(result.current.gallery).toEqual([]);
  });
});
