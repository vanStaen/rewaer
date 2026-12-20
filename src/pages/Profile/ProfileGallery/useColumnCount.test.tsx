import { countColumns } from "./useColumnCount";

/** An element laid out `width` px wide with the given computed style */
const layout = (width: number, style: Partial<CSSStyleDeclaration>) => {
  const element = document.createElement("div");
  Object.defineProperty(element, "clientWidth", { value: width });
  jest
    .spyOn(window, "getComputedStyle")
    .mockReturnValue(style as CSSStyleDeclaration);
  return element;
};

describe("countColumns", () => {
  afterEach(() => jest.restoreAllMocks());

  it("counts the tracks of a grid", () => {
    const element = layout(940, {
      display: "grid",
      gridTemplateColumns: "220px 220px 220px 220px",
    });
    expect(countColumns(element)).toBe(4);
  });

  it("counts the columns of a narrow multi-column layout", () => {
    // Two 260px columns fit in 640px, not three
    const element = layout(640, {
      display: "block",
      columnWidth: "260px",
      columnCount: "auto",
      columnGap: "24px",
    });
    expect(countColumns(element)).toBe(2);
  });

  it("caps the columns at the column count", () => {
    const element = layout(1200, {
      display: "block",
      columnWidth: "260px",
      columnCount: "2",
      columnGap: "12px",
    });
    expect(countColumns(element)).toBe(2);
  });

  it("uses the column count alone when no width is set", () => {
    const element = layout(360, {
      display: "block",
      columnWidth: "auto",
      columnCount: "2",
      columnGap: "12px",
    });
    expect(countColumns(element)).toBe(2);
  });

  it("can't tell before the element is laid out", () => {
    const element = layout(0, { display: "grid" });
    expect(countColumns(element)).toBeNull();
  });

  it("can't tell from an unresolved grid template", () => {
    const element = layout(940, {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
    });
    expect(countColumns(element)).toBeNull();
  });
});
