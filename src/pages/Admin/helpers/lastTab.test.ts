import { pickTab, readLastTab, saveLastTab } from "./lastTab";

const TABS = ["overview", "users", "actions"];

describe("pickTab", () => {
  it("opens the tab of the link", () => {
    expect(pickTab(["dev", ...TABS], "users", "actions")).toBe("users");
  });

  it("opens the Dev tab by default when it exists", () => {
    expect(pickTab(["dev", ...TABS], null, "actions")).toBe("dev");
  });

  it("opens the last tab opened when there is no Dev tab", () => {
    expect(pickTab(TABS, null, "actions")).toBe("actions");
  });

  it("opens the first tab when nothing valid is stored", () => {
    expect(pickTab(TABS, null, null)).toBe("overview");
    expect(pickTab(TABS, "unknown", "dev")).toBe("overview");
  });
});

describe("last tab storage", () => {
  beforeEach(() => localStorage.clear());

  it("keeps the last tab opened", () => {
    expect(readLastTab()).toBeNull();
    saveLastTab("users");
    expect(readLastTab()).toBe("users");
  });
});
