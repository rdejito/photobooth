vi.mock("../../rendering/frameThumbnail.js", () => ({
  getFrameThumbnail: vi.fn(() => Promise.resolve("data:image/jpeg;base64,thumb")),
  clearFrameThumbnailCache: vi.fn(),
}));

import { render, waitFor } from "@testing-library/react";
import FramePicker from "../organisms/FramePicker.jsx";
import { getFrameThumbnail } from "../../rendering/frameThumbnail.js";

describe("FramePicker thumbnails", () => {
  beforeEach(() => {
    getFrameThumbnail.mockClear();
  });

  it("renders thumbnails for the selected layout", async () => {
    render(<FramePicker frame="classic" setFrame={() => {}} layout="grid-2x2" />);

    await waitFor(() => {
      expect(getFrameThumbnail).toHaveBeenCalledWith("classic", "grid-2x2");
    });
  });

  it("defaults to the horizontal layout when none is given", async () => {
    render(<FramePicker frame="classic" setFrame={() => {}} />);

    await waitFor(() => {
      expect(getFrameThumbnail).toHaveBeenCalledWith("classic", "single-horizontal");
    });
  });
});
