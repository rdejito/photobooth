import { PhotoTransfer } from "../PhotoTransfer.js";

function createTransfer() {
  const onPhoto = vi.fn();
  const onHostPhoto = vi.fn();
  return {
    transfer: new PhotoTransfer({ onPhoto, onHostPhoto }),
    onPhoto,
    onHostPhoto,
  };
}

const connection = { peer: "guest-1" };

function receivePhoto(transfer, photo = {}) {
  const id = photo.id || "photo-1";
  transfer.receive(connection, {
    type: "photo-start",
    id,
    frame: "classic",
    layout: "single-horizontal",
    total: 1,
    ...photo,
  });
  transfer.receive(connection, {
    type: "photo-chunk",
    id,
    index: 0,
    data: "data:image/png;base64,QUJD",
  });
}

describe("PhotoTransfer input bounds", () => {
  it.each([
    ["an unknown frame", { frame: "constructor" }],
    ["an unknown layout", { layout: "constructor" }],
  ])("drops a transfer carrying %s", (_label, photo) => {
    const { transfer, onPhoto, onHostPhoto } = createTransfer();

    receivePhoto(transfer, photo);

    expect(onPhoto).not.toHaveBeenCalled();
    expect(onHostPhoto).not.toHaveBeenCalled();
  });

  it("drops a photo-start whose id is not a non-empty string", () => {
    for (const id of [undefined, "", 42]) {
      const { transfer, onPhoto, onHostPhoto } = createTransfer();

      transfer.receive(connection, {
        type: "photo-start",
        id,
        frame: "classic",
        layout: "single-horizontal",
        total: 1,
      });
      transfer.receive(connection, {
        type: "photo-chunk",
        id,
        index: 0,
        data: "data:image/png;base64,QUJD",
      });

      expect(onPhoto).not.toHaveBeenCalled();
      expect(onHostPhoto).not.toHaveBeenCalled();
    }
  });

  it.each([
    ["an invalid alphabet character", "AB!C"],
    ["padding in the middle", "AB=C"],
    ["excess padding", "A==="],
    ["a length that is not a multiple of four", "ABCDE"],
    ["an empty payload", ""],
    ["trailing garbage", "QUJD###"],
  ])("drops a completed payload with %s", (_label, payload) => {
    const { transfer, onPhoto, onHostPhoto } = createTransfer();
    transfer.receive(connection, {
      type: "photo-start",
      id: "photo-1",
      frame: "classic",
      layout: "single-horizontal",
      total: 1,
    });

    transfer.receive(connection, {
      type: "photo-chunk",
      id: "photo-1",
      index: 0,
      data: `data:image/png;base64,${payload}`,
    });

    expect(onPhoto).not.toHaveBeenCalled();
    expect(onHostPhoto).not.toHaveBeenCalled();
    expect(transfer.transfers.size).toBe(0);
  });

  it("drops a payload that is not an image data URL", () => {
    const { transfer, onPhoto, onHostPhoto } = createTransfer();
    transfer.receive(connection, {
      type: "photo-start",
      id: "photo-1",
      frame: "classic",
      layout: "single-horizontal",
      total: 1,
    });

    transfer.receive(connection, {
      type: "photo-chunk",
      id: "photo-1",
      index: 0,
      data: "data:text/html;base64,PHNjcmlwdD4=",
    });

    expect(onPhoto).not.toHaveBeenCalled();
    expect(onHostPhoto).not.toHaveBeenCalled();
  });

  it("drops a transfer with an overlong id or capture id", () => {
    for (const photo of [{ id: "p".repeat(65) }, { captureId: "c".repeat(65) }]) {
      const { transfer, onPhoto } = createTransfer();

      receivePhoto(transfer, photo);

      expect(onPhoto).not.toHaveBeenCalled();
      expect(transfer.transfers.size).toBe(0);
    }
  });

  it("truncates an overlong event name to the render cap", () => {
    const { transfer, onPhoto } = createTransfer();

    receivePhoto(transfer, { eventName: "e".repeat(100) });

    expect(onPhoto).toHaveBeenCalledWith(
      expect.objectContaining({ eventName: "e".repeat(40) }),
    );
  });

  it("expires a transfer idle past the TTL and drops its late chunks", () => {
    vi.useFakeTimers();
    try {
      const { transfer, onPhoto } = createTransfer();
      transfer.receive(connection, {
        type: "photo-start",
        id: "photo-1",
        frame: "classic",
        layout: "single-horizontal",
        total: 2,
      });
      transfer.receive(connection, {
        type: "photo-chunk",
        id: "photo-1",
        index: 0,
        data: "data:image/png;base64,QUJD",
      });

      vi.advanceTimersByTime(60_001);
      transfer.receive(connection, {
        type: "photo-chunk",
        id: "photo-1",
        index: 1,
        data: "REVG",
      });

      expect(onPhoto).not.toHaveBeenCalled();
      expect(transfer.transfers.size).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps a progressing transfer alive even past the TTL window", () => {
    vi.useFakeTimers();
    try {
      const { transfer, onPhoto } = createTransfer();
      transfer.receive(connection, {
        type: "photo-start",
        id: "photo-1",
        frame: "classic",
        layout: "single-horizontal",
        total: 3,
      });
      transfer.receive(connection, {
        type: "photo-chunk",
        id: "photo-1",
        index: 0,
        data: "data:image/png;base64,QUJD",
      });
      vi.advanceTimersByTime(59_000);
      transfer.receive(connection, {
        type: "photo-chunk",
        id: "photo-1",
        index: 1,
        data: "REVG",
      });
      vi.advanceTimersByTime(59_000);
      transfer.receive(connection, {
        type: "photo-chunk",
        id: "photo-1",
        index: 2,
        data: "R0hJ",
      });

      expect(onPhoto).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  });

  it("ignores a restart of an in-flight transfer id", () => {
    const { transfer, onPhoto } = createTransfer();
    transfer.receive(connection, {
      type: "photo-start",
      id: "photo-1",
      frame: "classic",
      layout: "single-horizontal",
      total: 1,
    });
    transfer.receive(connection, {
      type: "photo-start",
      id: "photo-1",
      frame: "film",
      layout: "grid-2x2",
      total: 2,
    });
    transfer.receive(connection, {
      type: "photo-chunk",
      id: "photo-1",
      index: 0,
      data: "data:image/png;base64,QUJD",
    });

    expect(onPhoto).toHaveBeenCalledWith(
      expect.objectContaining({ frame: "classic", layout: "single-horizontal" }),
    );
    expect(transfer.transfers.size).toBe(0);
  });

});
