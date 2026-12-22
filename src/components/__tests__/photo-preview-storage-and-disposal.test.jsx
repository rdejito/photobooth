import { fireEvent, render, screen } from "@testing-library/react";
import PhotoPreview from "../organisms/PhotoPreview.jsx";
import BoothPage from "../../pages/BoothPage.jsx";

const defaultProps = {
  participants: [],
  participantVideosRef: { current: new Map() },
  canvasRef: { current: null },
  roomCode: "ABCD",
  connected: true,
  isHost: true,
  cameraEnabled: true,
  toggleCamera: () => {},
  canCapture: true,
  callStatus: "ready",
  frame: "classic",
  setFrame: () => {},
  layout: "single-horizontal",
  setLayout: () => {},
  countdown: null,
  showPreview: false,
  canCustomizePreview: true,
  photoPending: false,
  photoDataUrl: "",
  takePhoto: () => {},
  savePhoto: () => {},
  leaveRoom: () => {},
  hidePreview: () => {},
  galleryStatus: "",
  gallery: [],
  showGallery: false,
  setShowGallery: () => {},
  deletePhoto: () => {},
};

function renderPanel(overrides = {}) {
  return render(<BoothPage {...defaultProps} {...overrides} />);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("PhotoPreview dismissal and actions", () => {
  const previewProps = {
    canvasRef: { current: null },
    imageData: "data:image/png;base64,iVBORw0KGgo=",
    visible: true,
    canCustomize: false,
    photoPending: false,
    frame: "classic",
    setFrame: () => {},
    savePhoto: () => {},
    hidePreview: () => {},
  };

  it("names the preview dialog after its title", () => {
    render(<PhotoPreview {...previewProps} />);

    expect(
      screen.getByRole("dialog", { name: /latest group photo/i }),
    ).toBeInTheDocument();
  });

  it("marks only the host preview for the wide split view", () => {
    const { rerender } = render(<PhotoPreview {...previewProps} canCustomize />);

    expect(
      document.querySelector(".MuiDialog-root[data-customize='true']"),
    ).not.toBeNull();
    expect(document.querySelector("[data-split='true']")).not.toBeNull();
    expect(document.querySelector("[data-photo='true']")).not.toBeNull();

    rerender(<PhotoPreview {...previewProps} />);

    expect(document.querySelector("[data-split='true']")).toBeNull();
    expect(
      document.querySelector(".MuiDialog-root[data-customize='true']"),
    ).toBeNull();
  });

  it("lets a guest dismiss the preview without the host's discard confirm", () => {
    const hidePreview = vi.fn();
    render(<PhotoPreview {...previewProps} hidePreview={hidePreview} />);

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape", code: "Escape" });

    expect(
      screen.queryByRole("dialog", { name: /discard this photo/i }),
    ).not.toBeInTheDocument();
    expect(hidePreview).toHaveBeenCalled();
    expect(
      screen.queryByRole("button", { name: /save and share photo/i }),
    ).not.toBeInTheDocument();
  });

  it("closes a pending capture without warning, since there is nothing to lose", () => {
    const hidePreview = vi.fn();
    render(
      <PhotoPreview
        {...previewProps}
        canCustomize
        photoPending
        hidePreview={hidePreview}
      />,
    );

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape", code: "Escape" });

    expect(
      screen.queryByRole("dialog", { name: /discard this photo/i }),
    ).not.toBeInTheDocument();
    expect(hidePreview).toHaveBeenCalled();
  });

  it("downloads the current image under the shared filename", () => {
    let downloaded;
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function click() {
      downloaded = this;
    });
    render(<PhotoPreview {...previewProps} />);

    fireEvent.click(screen.getByRole("button", { name: /download photo/i }));

    expect(downloaded.href).toBe(previewProps.imageData);
    expect(downloaded.download).toMatch(/^little-moments-\d+\.jpg$/);
  });
});

describe("PhotoPreview storage warning and disposal", () => {
  it("confirms before discarding an unsaved host photo with Esc or backdrop", async () => {
    const hidePreview = vi.fn();
    render(
      <PhotoPreview
        canvasRef={{ current: null }}
        imageData="data:image/png;base64,iVBORw0KGgo="
        visible
        canCustomize
        photoPending={false}
        frame="classic"
        setFrame={() => {}}
        savePhoto={() => {}}
        hidePreview={hidePreview}
      />,
    );
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape", code: "Escape" });
    expect(screen.getByRole("dialog", { name: /discard this photo/i })).toBeInTheDocument();
    expect(hidePreview).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /^cancel$/i }));
    expect(hidePreview).not.toHaveBeenCalled();

    fireEvent.keyDown(await screen.findByRole("dialog", { name: /latest group photo/i }), {
      key: "Escape",
      code: "Escape",
    });
    fireEvent.click(screen.getByRole("button", { name: /^discard$/i }));
    expect(hidePreview).toHaveBeenCalledTimes(1);
  });

  it("routes Take another through the same discard confirmation as Esc", async () => {
    const hidePreview = vi.fn();
    render(
      <PhotoPreview
        canvasRef={{ current: null }}
        imageData="data:image/png;base64,iVBORw0KGgo="
        visible
        canCustomize
        photoPending={false}
        frame="classic"
        setFrame={() => {}}
        savePhoto={() => {}}
        hidePreview={hidePreview}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /take another/i }));
    expect(screen.getByRole("dialog", { name: /discard this photo/i })).toBeInTheDocument();
    expect(hidePreview).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /^cancel$/i }));
    expect(hidePreview).not.toHaveBeenCalled();

    fireEvent.click(await screen.findByRole("button", { name: /take another/i }));
    fireEvent.click(screen.getByRole("button", { name: /^discard$/i }));
    expect(hidePreview).toHaveBeenCalledTimes(1);
  });

  it("lets a guest use Take another without any confirmation", () => {
    const hidePreview = vi.fn();
    render(
      <PhotoPreview
        canvasRef={{ current: null }}
        imageData="data:image/png;base64,iVBORw0KGgo="
        visible
        canCustomize={false}
        photoPending={false}
        frame="classic"
        setFrame={() => {}}
        savePhoto={() => {}}
        hidePreview={hidePreview}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /take another/i }));

    expect(
      screen.queryByRole("dialog", { name: /discard this photo/i }),
    ).not.toBeInTheDocument();
    expect(hidePreview).toHaveBeenCalledTimes(1);
  });

  it("renders no broken image while the composed photo is not ready yet", () => {
    render(
      <PhotoPreview
        canvasRef={{ current: null }}
        imageData=""
        visible
        canCustomize={false}
        photoPending
        frame="classic"
        setFrame={() => {}}
        savePhoto={() => {}}
        hidePreview={() => {}}
      />,
    );

    expect(screen.queryByAltText(/latest group photobooth picture/i)).not.toBeInTheDocument();
  });

  it("shows the gallery storage warning in the photo preview", () => {
    renderPanel({
      showPreview: true,
      canCustomizePreview: true,
      photoDataUrl: "data:image/png;base64,iVBORw0KGgo=",
      galleryStatus: "Browser storage is full — this photo won't survive a reload.",
    });

    expect(screen.getByRole("status")).toHaveTextContent(/storage is full/i);
  });
});

