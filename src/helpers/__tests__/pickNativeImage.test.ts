import { ActionSheet } from "@capacitor/action-sheet";
import { Camera } from "@capacitor/camera";

import { pickNativeImage } from "@helpers/picture/pickNativeImage";
import { notifyError } from "@helpers/notifyError";

jest.mock("@capacitor/action-sheet", () => ({
  ActionSheet: { showActions: jest.fn() },
  ActionSheetButtonStyle: { Cancel: "CANCEL" },
}));
jest.mock("@capacitor/camera", () => ({
  Camera: { takePhoto: jest.fn(), chooseFromGallery: jest.fn() },
  EncodingType: { JPEG: 0 },
  MediaTypeSelection: { Photo: 0 },
}));
jest.mock("@helpers/notifyError", () => ({ notifyError: jest.fn() }));
jest.mock("i18next", () => ({ t: (key: string) => key }));

const showActions = ActionSheet.showActions as jest.Mock;
const takePhoto = Camera.takePhoto as jest.Mock;
const chooseFromGallery = Camera.chooseFromGallery as jest.Mock;
const mockNotifyError = notifyError as jest.Mock;

const WEB_PATH = "capacitor://localhost/_capacitor_file_/tmp/photo.jpg";

/** fetch of the photo the plugin saved on the device */
const mockPhotoFetch = (ok = true) => {
  const fetchMock = jest.fn().mockResolvedValue({
    ok,
    blob: () => Promise.resolve(new Blob(["jpeg"], { type: "image/jpeg" })),
  });
  global.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
};

describe("pickNativeImage", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, "error").mockImplementation(() => undefined);
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("offers the camera, the photo library and cancel", async () => {
    showActions.mockResolvedValue({ index: 2, canceled: false });
    await pickNativeImage();
    expect(showActions).toHaveBeenCalledWith({
      options: [
        { title: "main.takePhoto" },
        { title: "main.chooseFromLibrary" },
        { title: "main.cancel", style: "CANCEL" },
      ],
    });
  });

  it("returns a JPEG file taken with the camera", async () => {
    showActions.mockResolvedValue({ index: 0, canceled: false });
    takePhoto.mockResolvedValue({ webPath: WEB_PATH });
    const fetchMock = mockPhotoFetch();
    const file = await pickNativeImage();
    expect(fetchMock).toHaveBeenCalledWith(WEB_PATH);
    expect(file).toBeInstanceOf(File);
    expect(file?.type).toBe("image/jpeg");
    expect(file?.name).toMatch(/\.jpg$/);
    expect(takePhoto).toHaveBeenCalledWith(
      expect.objectContaining({ saveToGallery: false }),
    );
    expect(chooseFromGallery).not.toHaveBeenCalled();
  });

  it("returns the photo chosen from the library", async () => {
    showActions.mockResolvedValue({ index: 1, canceled: false });
    chooseFromGallery.mockResolvedValue({ results: [{ webPath: WEB_PATH }] });
    mockPhotoFetch();
    const file = await pickNativeImage();
    expect(file?.type).toBe("image/jpeg");
    expect(chooseFromGallery).toHaveBeenCalledWith(
      expect.objectContaining({ allowMultipleSelection: false }),
    );
    expect(takePhoto).not.toHaveBeenCalled();
  });

  it("returns null when the action sheet is cancelled", async () => {
    showActions.mockResolvedValue({ index: -1, canceled: true });
    expect(await pickNativeImage()).toBeNull();
    expect(takePhoto).not.toHaveBeenCalled();
    expect(chooseFromGallery).not.toHaveBeenCalled();
  });

  it("returns null without an error when the camera is cancelled", async () => {
    showActions.mockResolvedValue({ index: 0, canceled: false });
    takePhoto.mockRejectedValue({ code: "OS-PLUG-CAMR-0006" });
    expect(await pickNativeImage()).toBeNull();
    expect(mockNotifyError).not.toHaveBeenCalled();
  });

  it("returns null without an error when the library is cancelled", async () => {
    showActions.mockResolvedValue({ index: 1, canceled: false });
    chooseFromGallery.mockRejectedValue({ code: "OS-PLUG-CAMR-0020" });
    expect(await pickNativeImage()).toBeNull();
    expect(mockNotifyError).not.toHaveBeenCalled();
  });

  it("tells the user when access to the camera was denied", async () => {
    showActions.mockResolvedValue({ index: 0, canceled: false });
    const error = { code: "OS-PLUG-CAMR-0003" };
    takePhoto.mockRejectedValue(error);
    expect(await pickNativeImage()).toBeNull();
    expect(mockNotifyError).toHaveBeenCalledWith(
      error,
      "main.photoAccessDenied",
    );
  });

  it("tells the user when the photo cannot be read", async () => {
    showActions.mockResolvedValue({ index: 0, canceled: false });
    takePhoto.mockResolvedValue({ webPath: WEB_PATH });
    mockPhotoFetch(false);
    expect(await pickNativeImage()).toBeNull();
    expect(mockNotifyError).toHaveBeenCalledWith(
      expect.any(Error),
      "main.photoPickFail",
    );
  });
});
