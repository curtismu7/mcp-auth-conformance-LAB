// The Help dialog must describe the page as it is: the mode shows in a modal and the header chip, there is no banner.
import { describe, expect, it } from "vitest";
import { HELP_SECTIONS } from "../helpContent";

describe("help content", () => {
  it("does not mention a banner and names the modal and the mode chip", () => {
    const text = JSON.stringify(HELP_SECTIONS);
    expect(text).not.toMatch(/banner/i);
    expect(text).toMatch(/modal/i);
    expect(text).toMatch(/mode chip/i);
  });
});
