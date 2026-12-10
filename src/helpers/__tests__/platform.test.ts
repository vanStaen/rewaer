import { isNativeApp, isNativeBuild } from "../platform";
import type { WindowWithCapacitor } from "@type/platformTypes";

const win = window as WindowWithCapacitor;

describe("isNativeApp", () => {
  afterEach(() => {
    delete win.Capacitor;
  });

  it("is false in a plain browser", () => {
    expect(isNativeApp()).toBe(false);
  });

  it("is true when Capacitor reports a native platform", () => {
    win.Capacitor = { isNativePlatform: () => true };
    expect(isNativeApp()).toBe(true);
  });

  it("is false when Capacitor runs on the web platform", () => {
    win.Capacitor = { isNativePlatform: () => false };
    expect(isNativeApp()).toBe(false);
  });

  it("is false when the global has no isNativePlatform", () => {
    win.Capacitor = {};
    expect(isNativeApp()).toBe(false);
  });

  it("is false when isNativePlatform throws", () => {
    win.Capacitor = {
      isNativePlatform: () => {
        throw new Error("boom");
      },
    };
    expect(isNativeApp()).toBe(false);
  });
});

describe("isNativeBuild", () => {
  const original = process.env.NATIVE;

  afterEach(() => {
    if (original === undefined) delete process.env.NATIVE;
    else process.env.NATIVE = original;
  });

  it("is false for the web build", () => {
    delete process.env.NATIVE;
    expect(isNativeBuild()).toBe(false);
  });

  it("is true for the native build", () => {
    process.env.NATIVE = "true";
    expect(isNativeBuild()).toBe(true);
  });
});
