import { describe, expect, it } from "vitest";
import { updateTradeInput } from "../src/app/api/trades/validation";

const validReview = {
  title: "Pullback entry",
  date: "2026-07-25",
  direction: "long" as const,
  initialNotes: "",
  finalNotes: "",
  youtubeUrl: null,
  tags: [],
};

describe("trade update validation", () => {
  it("accepts empty note fields", () => {
    expect(updateTradeInput.parse(validReview)).toEqual(validReview);
  });

  it("normalizes tags to lowercase", () => {
    expect(
      updateTradeInput.parse({
        ...validReview,
        tags: [" Breakout ", "OPENING RANGE"],
      }).tags,
    ).toEqual(["breakout", "opening range"]);
  });

  it("limits each note field to 50,000 characters", () => {
    expect(
      updateTradeInput.safeParse({
        ...validReview,
        initialNotes: "x".repeat(50_001),
      }).success,
    ).toBe(false);
  });
});

describe("trade update youtubeUrl validation", () => {
  const parseUrl = (youtubeUrl: unknown) =>
    updateTradeInput.safeParse({ ...validReview, youtubeUrl });

  it("treats an empty string as no video", () => {
    const result = parseUrl("");
    expect(result.success).toBe(true);
    expect(result.data?.youtubeUrl).toBeNull();
  });

  it("rejects a non-URL string without throwing", () => {
    expect(parseUrl("not a url").success).toBe(false);
  });

  it("rejects a URL on another host", () => {
    expect(parseUrl("https://vimeo.com/123").success).toBe(false);
  });

  it("accepts youtube.com, www.youtube.com and youtu.be", () => {
    for (const url of [
      "https://youtube.com/watch?v=abc",
      "https://www.youtube.com/watch?v=abc",
      "https://youtu.be/abc",
    ]) {
      expect(parseUrl(url).data?.youtubeUrl).toBe(url);
    }
  });
});
