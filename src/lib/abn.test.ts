import { describe, expect, it } from "vitest";
import { formatAbn, isValidAbn } from "./abn";

describe("ABN", () => {
  it("accepts a valid ABN with or without spaces", () => {
    expect(isValidAbn("51 824 753 556")).toBe(true); // the ATO's published example
    expect(isValidAbn("51824753556")).toBe(true);
  });
  it("rejects typos and wrong lengths", () => {
    expect(isValidAbn("51 824 753 557")).toBe(false);
    expect(isValidAbn("1234")).toBe(false);
    expect(isValidAbn("abc")).toBe(false);
  });
  it("formats as 11 111 111 111", () => {
    expect(formatAbn("51824753556")).toBe("51 824 753 556");
  });
});
