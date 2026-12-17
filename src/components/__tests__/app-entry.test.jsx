import fs from "node:fs/promises";
import { render, screen } from "@testing-library/react";
import viteConfig from "../../../vite.config.js";

/**
 * Entry wiring smoke coverage: App renders the join screen with a mocked
 * room session, index.html carries the noscript/meta contract, and the Vite
 * config keeps its LAN host + vendor chunking decisions.
 */
vi.mock("../../services/PeerRoomSession.js", () => ({
  PeerRoomSession: class {
    constructor(options) {
      this.options = options;
      this.isHost = false;
      this.startHost = vi.fn();
      this.join = vi.fn();
      this.destroy = vi.fn();
    }
  },
}));

import App from "../../App.jsx";

describe("App entry", () => {
  beforeEach(() => {
    localStorage.clear();
    Object.defineProperty(window.navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [] }) },
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders the join screen at the root", () => {
    render(<App />);

    expect(screen.getByRole("heading", { name: /join or create a room/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /create a room/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/your room code/i)).toBeInTheDocument();
  });

  it("serves an index.html with noscript, description, and theme color", async () => {
    const html = await fs.readFile(`${process.cwd()}/index.html`, "utf8");

    expect(html).toContain("<noscript>");
    expect(html).toContain('name="description"');
    expect(html).toContain('name="theme-color"');
    expect(html).toContain('id="root"');
    expect(html).toContain("/src/main.jsx");
  });

  it("keeps the Vite LAN host and vendor chunking decisions", () => {
    expect(viteConfig.server.host).toBe(true);
    expect(viteConfig.build.chunkSizeWarningLimit).toBe(600);
    const manualChunks = viteConfig.build.rollupOptions.output.manualChunks;
    expect(manualChunks("/app/node_modules/react/index.js")).toBe("vendor");
    expect(manualChunks("/app/src/App.jsx")).toBeUndefined();
  });
});
