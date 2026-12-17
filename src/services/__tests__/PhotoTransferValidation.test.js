import { PhotoTransfer } from "../PhotoTransfer.js";

function createTransfer() {
  const onPhoto = vi.fn();
  return {
    transfer: new PhotoTransfer({ onPhoto }),
    onPhoto,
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
    const { transfer, onPhoto } = createTransfer();

    receivePhoto(transfer, photo);

    expect(onPhoto).not.toHaveBeenCalled();
  });

  it("drops a photo-start whose id is not a non-empty string", () => {
    for (const id of [undefined, "", 42]) {
      const { transfer, onPhoto } = createTransfer();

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
    const { transfer, onPhoto } = createTransfer();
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
    expect(transfer.transfers.size).toBe(0);
  });

  it("drops a payload that is not an image data URL", () => {
    const { transfer, onPhoto } = createTransfer();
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

  it("ignores a chunk that arrives before its start", () => {
    const { transfer, onPhoto } = createTransfer();

    transfer.receive(connection, {
      type: "photo-chunk",
      id: "photo-1",
      index: 0,
      data: "data:image/png;base64,QUJD",
    });
    expect(transfer.transfers.size).toBe(0);

    receivePhoto(transfer);
    expect(onPhoto).toHaveBeenCalledOnce();
  });

  it("ignores a duplicate chunk index instead of overwriting", () => {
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
    transfer.receive(connection, {
      type: "photo-chunk",
      id: "photo-1",
      index: 0,
      data: "REVG",
    });
    transfer.receive(connection, {
      type: "photo-chunk",
      id: "photo-1",
      index: 1,
      data: "R0hJ",
    });

    expect(onPhoto).toHaveBeenCalledWith(
      expect.objectContaining({ dataUrl: "data:image/png;base64,QUJDR0hJ" }),
    );
  });

  it("ignores out-of-range and oversize chunks, then completes validly", () => {
    const { transfer, onPhoto } = createTransfer();
    transfer.receive(connection, {
      type: "photo-start",
      id: "photo-1",
      frame: "classic",
      layout: "single-horizontal",
      total: 1,
    });
    for (const message of [
      { index: -1, data: "QUJD" },
      { index: 1, data: "QUJD" },
      { index: 0, data: "x".repeat(12_001) },
    ]) {
      transfer.receive(connection, { type: "photo-chunk", id: "photo-1", ...message });
    }
    expect(onPhoto).not.toHaveBeenCalled();
    expect(transfer.transfers.size).toBe(1);

    transfer.receive(connection, {
      type: "photo-chunk",
      id: "photo-1",
      index: 0,
      data: "data:image/png;base64,QUJD",
    });
    expect(onPhoto).toHaveBeenCalledOnce();
  });

  it.each([0, -1, 1.5, "2", 351])("rejects a photo-start with total %s", (total) => {
    const { transfer, onPhoto } = createTransfer();

    receivePhoto(transfer, { total });

    expect(onPhoto).not.toHaveBeenCalled();
    expect(transfer.transfers.size).toBe(0);
  });

  it("accepts a start at the exact chunk-count boundary for the size cap", () => {
    const { transfer } = createTransfer();

    transfer.receive(connection, {
      type: "photo-start",
      id: "boundary",
      frame: "classic",
      layout: "single-horizontal",
      total: 350,
    });

    expect(transfer.transfers.size).toBe(1);
  });
});
