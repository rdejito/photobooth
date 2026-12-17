import { clampTextToWidth, formatFrameDate, resolveFrameLabels } from "../frames/shared.js";

describe("frame date and event-name labels", () => {
  it("formats the capture time automatically", () => {
    const date = new Date("2026-03-09T15:30:00Z");
    const labels = resolveFrameLabels({ takenAt: date, eventName: "" });

    expect(labels.date).toBe(formatFrameDate(date));
    expect(labels.date).toMatch(/\d{2} \w{3} \d{4}/);
  });

  it("keeps the title constant across frames", () => {
    expect(resolveFrameLabels({}).title).toBe("Little Moments");
  });

  it("trims and exposes an event name when provided", () => {
    const labels = resolveFrameLabels({ eventName: "  Emma's birthday  " });

    expect(labels.event).toBe("Emma's birthday");
    expect(labels.hasEvent).toBe(true);
  });

  it("omits the event label cleanly when the field is empty or whitespace", () => {
    expect(resolveFrameLabels({ eventName: "" })).toMatchObject({ event: "", hasEvent: false });
    expect(resolveFrameLabels({ eventName: "   " })).toMatchObject({ event: "", hasEvent: false });
    expect(resolveFrameLabels({ eventName: null }).hasEvent).toBe(false);
    expect(resolveFrameLabels({ eventName: undefined }).hasEvent).toBe(false);
  });

  it("caps a peer-supplied event name at 40 characters", () => {
    const labels = resolveFrameLabels({
      eventName: "x".repeat(39) + " " + "overflow",
    });

    expect(labels.event).toBe("x".repeat(39));
    expect(labels.hasEvent).toBe(true);
  });

  it("falls back to the current date when no capture time is given", () => {
    const labels = resolveFrameLabels({});
    expect(labels.date).toBe(formatFrameDate(new Date()));
  });

  it("prints the local calendar date near midnight, not the UTC date", () => {
    // Just after local midnight: in UTC+ time zones this instant is still
    // the previous day in UTC, so a UTC-forced formatter would print Mar 8.
    const localJustAfterMidnight = new Date(2026, 2, 9, 0, 30);

    expect(formatFrameDate(localJustAfterMidnight)).toBe("09 Mar 2026");
  });

  it("accepts timestamp strings and safely handles invalid dates", () => {
    expect(resolveFrameLabels({ takenAt: "2026-03-09T15:30:00Z" }).date)
      .toBe(formatFrameDate(new Date("2026-03-09T15:30:00Z")));
    expect(resolveFrameLabels({ takenAt: "not a date" }).date).toBe("");
  });
});

describe("clampTextToWidth", () => {
  const context = { measureText: (text) => ({ width: String(text).length * 10 }) };

  it("returns the text unchanged when it fits", () => {
    expect(clampTextToWidth(context, "Emma's birthday", 200)).toBe("Emma's birthday");
    expect(clampTextToWidth(context, "", 0)).toBe("");
  });

  it("truncates with an ellipsis to the measured budget", () => {
    const clamped = clampTextToWidth(context, "x".repeat(40), 100);

    expect(clamped.endsWith("…")).toBe(true);
    expect(clamped.length * 10).toBeLessThanOrEqual(100);
    expect(clamped).toBe(`${"x".repeat(9)}…`);
  });

  it("trims trailing space before the ellipsis", () => {
    expect(clampTextToWidth(context, "ab cd ef gh", 60)).toBe("ab cd…");
  });

  it("returns empty when even the ellipsis does not fit", () => {
    expect(clampTextToWidth(context, "hello", 5)).toBe("");
  });
});
