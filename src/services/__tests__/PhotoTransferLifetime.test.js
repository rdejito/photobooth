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

describe("PhotoTransfer lifetime", () => {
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

  it("does not refresh idle lifetime on a duplicate chunk", () => {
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

      vi.advanceTimersByTime(59_000);
      // A replayed duplicate must not extend the idle window.
      transfer.receive(connection, {
        type: "photo-chunk",
        id: "photo-1",
        index: 0,
        data: "data:image/png;base64,QUJD",
      });
      vi.advanceTimersByTime(1_001);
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
