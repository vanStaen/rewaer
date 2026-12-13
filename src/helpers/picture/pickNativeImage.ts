import i18n from "i18next";

import { notifyError } from "@helpers/notifyError";

// Error codes of @capacitor/camera (CameraErrorCode). Kept here as strings so
// that this module does not load the plugin until a picture is picked.
const CANCELLED_CODES = ["OS-PLUG-CAMR-0006", "OS-PLUG-CAMR-0020"];
const ACCESS_DENIED_CODES = ["OS-PLUG-CAMR-0003", "OS-PLUG-CAMR-0005"];

// Photos above this quality easily go past the 10 MB upload limit of the API
const JPEG_QUALITY = 85;

const errorCode = (error: unknown): string | undefined => {
  if (typeof error !== "object" || error === null) return undefined;
  const { code } = error as { code?: unknown };
  return typeof code === "string" ? code : undefined;
};

/**
 * Reads the picture the camera plugin saved on the device (served by the
 * native shell at `webPath`) into a File the upload code can send.
 */
const toFile = async (webPath: string): Promise<File> => {
  // Local file of the native shell, not an API call: apiFetch does not apply
  const response = await fetch(webPath);
  if (!response.ok) throw new Error("Could not read the picture");
  const blob = await response.blob();
  const type = blob.type || "image/jpeg";
  const extension = type === "image/png" ? "png" : "jpg";
  return new File([blob], `photo-${Date.now()}.${extension}`, { type });
};

/**
 * Lets the user take a photo with the native camera or choose one from their
 * photo library (iOS / Android app only). Resolves with the picture, or null
 * when the user cancels. Failures are shown to the user and resolve to null.
 */
export const pickNativeImage = async (): Promise<File | null> => {
  try {
    const { ActionSheet, ActionSheetButtonStyle } =
      await import("@capacitor/action-sheet");
    const { Camera, EncodingType, MediaTypeSelection } =
      await import("@capacitor/camera");

    const { index, canceled } = await ActionSheet.showActions({
      options: [
        { title: i18n.t("main.takePhoto") },
        { title: i18n.t("main.chooseFromLibrary") },
        { title: i18n.t("main.cancel"), style: ActionSheetButtonStyle.Cancel },
      ],
    });
    if (canceled || (index !== 0 && index !== 1)) return null;

    let webPath: string | undefined;
    if (index === 0) {
      const photo = await Camera.takePhoto({
        quality: JPEG_QUALITY,
        encodingType: EncodingType.JPEG,
        correctOrientation: true,
        saveToGallery: false,
      });
      webPath = photo.webPath;
    } else {
      const { results } = await Camera.chooseFromGallery({
        mediaType: MediaTypeSelection.Photo,
        allowMultipleSelection: false,
        quality: JPEG_QUALITY,
        correctOrientation: true,
      });
      webPath = results[0]?.webPath;
    }
    if (!webPath) return null;
    return await toFile(webPath);
  } catch (error) {
    const code = errorCode(error);
    if (code && CANCELLED_CODES.includes(code)) return null;
    console.error(error);
    notifyError(
      error,
      i18n.t(
        code && ACCESS_DENIED_CODES.includes(code)
          ? "main.photoAccessDenied"
          : "main.photoPickFail",
      ),
    );
    return null;
  }
};
