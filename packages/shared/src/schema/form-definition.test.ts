import { describe, it, expect } from "vitest";
import { FORM_SCHEMA, getScreenById, getFirstScreen } from "./form-definition";

describe("FORM_SCHEMA — structural integrity", () => {
  it("has exactly 15 screens", () => {
    expect(FORM_SCHEMA.screens.length).toBe(15);
  });

  it("every screen has a unique id", () => {
    const ids = FORM_SCHEMA.screens.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("every screen has a screenNumber matching its 1-based index", () => {
    FORM_SCHEMA.screens.forEach((screen, idx) => {
      expect(screen.screenNumber).toBe(idx + 1);
    });
  });

  it("every screen with branches has at least one default branch", () => {
    FORM_SCHEMA.screens.forEach((screen) => {
      if (screen.branches && screen.branches.length > 0) {
        const hasDefault = screen.branches.some((b) => b.default === true);
        expect(hasDefault, `Screen ${screen.id} missing default branch`).toBe(
          true,
        );
      }
    });
  });

  it("every branch target resolves to a known screen id or end target", () => {
    const screenIds = new Set(FORM_SCHEMA.screens.map((s) => s.id));
    const validEndPrefixes = ["end:"];

    FORM_SCHEMA.screens.forEach((screen) => {
      screen.branches?.forEach((branch) => {
        const isScreenTarget = screenIds.has(branch.target);
        const isEndTarget = validEndPrefixes.some((p) =>
          branch.target.startsWith(p),
        );
        expect(
          isScreenTarget || isEndTarget,
          `Branch target "${branch.target}" in screen "${screen.id}" is invalid`,
        ).toBe(true);
      });

      if (screen.next) {
        const isScreenTarget = screenIds.has(screen.next);
        const isEndTarget = validEndPrefixes.some((p) =>
          screen.next!.startsWith(p),
        );
        expect(
          isScreenTarget || isEndTarget,
          `next "${screen.next}" in screen "${screen.id}" is invalid`,
        ).toBe(true);
      }
    });
  });

  it("radio and checkbox screens have at least 2 options", () => {
    FORM_SCHEMA.screens.forEach((screen) => {
      if (screen.type === "radio" || screen.type === "checkbox") {
        expect(
          screen.options?.length,
          `Screen ${screen.id} should have >= 2 options`,
        ).toBeGreaterThanOrEqual(2);
      }
    });
  });

  it("computed screens have a compute config", () => {
    FORM_SCHEMA.screens.forEach((screen) => {
      if (screen.type === "computed") {
        expect(screen.compute).toBeDefined();
        expect(screen.compute?.formula).toBeDefined();
        expect(screen.compute?.inputs.length).toBeGreaterThan(0);
      }
    });
  });

  it("number and radio screens have a key", () => {
    FORM_SCHEMA.screens.forEach((screen) => {
      if (
        screen.type === "number" ||
        screen.type === "radio" ||
        screen.type === "checkbox"
      ) {
        expect(screen.key, `Screen ${screen.id} missing key`).toBeDefined();
      }
    });
  });

  it("ends with an explicit final evaluation screen", () => {
    const finalScreen = FORM_SCHEMA.screens.at(-1);
    expect(finalScreen?.id).toBe("screen-15");
    expect(finalScreen?.type).toBe("result");
    expect(finalScreen?.next).toBe("end:final_evaluation");
  });
});

describe("FORM_SCHEMA — snapshot", () => {
  it("matches the expected JSON shape snapshot", () => {
    expect(FORM_SCHEMA).toMatchSnapshot();
  });
});

describe("getScreenById", () => {
  it("returns the correct screen for a valid id", () => {
    const screen = getScreenById("screen-1");
    expect(screen?.id).toBe("screen-1");
    expect(screen?.key).toBe("age");
  });

  it("returns undefined for an unknown id", () => {
    expect(getScreenById("screen-99")).toBeUndefined();
  });
});

describe("getFirstScreen", () => {
  it("returns screen-1", () => {
    const screen = getFirstScreen();
    expect(screen.id).toBe("screen-1");
    expect(screen.screenNumber).toBe(1);
  });
});
