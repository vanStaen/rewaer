import React from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";
import "@testing-library/jest-dom";
import { Avatar } from "./Avatar";

// Mock dependencies
jest.mock("../../../stores/userStore/userStore.js", () => ({
  userStore: {
    userName: "currentUser" as string | null,
    avatar: "avatar.jpg" as string | null,
    setAvatar: jest.fn(),
  },
}));
jest.mock("../../../stores/profileStore/profileStore", () => ({
  profileStore: {
    userName: "profileUser" as string | null,
    avatar: "profileAvatar.jpg" as string | null,
  },
}));
jest.mock("../../../helpers/picture/postPicture", () => ({
  postPicture: jest.fn(() => Promise.resolve({ path: "newAvatar.jpg" })),
}));
jest.mock("@stores/userStore/userApi", () => ({
  updateAvatar: jest.fn(() => Promise.resolve(true)),
}));
jest.mock("../../../hooks/useMediaUrl", () => ({
  useMediaUrl: jest.fn(() => ["mediaUrl.jpg", false, null]),
}));
jest.mock("@helpers/notifyError", () => ({ notifyError: jest.fn() }));
jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { changeLanguage: () => new Promise(() => {}) },
  }),
}));

describe("Avatar component", () => {
  it("renders error icon when mediaError is true", async () => {
    // Override useMediaUrl to simulate error
    const { useMediaUrl } = await import("../../../hooks/useMediaUrl");
    (useMediaUrl as jest.Mock).mockReturnValueOnce(["", false, true]);
    render(<Avatar />);
    expect(screen.getByTestId("CloseOutlined")).toBeInTheDocument();
  });

  it("renders edit button for own profile", async () => {
    const { userStore } =
      await import("../../../stores/userStore/userStore.js");
    const { profileStore } =
      await import("../../../stores/profileStore/profileStore");
    (userStore.userName as string | null) = "sameUser";
    (profileStore.userName as string | null) = "sameUser";
    render(<Avatar />);
    expect(screen.getByTestId("fileSelectLabel")).toBeInTheDocument();
  });

  it("opens the avatar in full screen, and closes it", async () => {
    render(<Avatar />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "profile.viewAvatar" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "profile.avatarOf" }),
    ).toHaveAttribute("src", "mediaUrl.jpg");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("can not be opened without an avatar", async () => {
    const { userStore } =
      await import("../../../stores/userStore/userStore.js");
    const { profileStore } =
      await import("../../../stores/profileStore/profileStore");
    const avatars = [userStore.avatar, profileStore.avatar];
    (userStore.avatar as string | null) = null;
    (profileStore.avatar as string | null) = null;
    render(<Avatar />);
    expect(
      screen.queryByRole("button", { name: "profile.viewAvatar" }),
    ).not.toBeInTheDocument();
    [userStore.avatar, profileStore.avatar] = avatars as never[];
  });

  it("calls upload logic when a file is selected", async () => {
    const { postPicture } =
      await import("../../../helpers/picture/postPicture");
    const { updateAvatar } = await import("@stores/userStore/userApi");
    const { userStore } =
      await import("../../../stores/userStore/userStore.js");
    const { profileStore } =
      await import("../../../stores/profileStore/profileStore");
    (userStore.userName as string | null) = "sameUser";
    (profileStore.userName as string | null) = "sameUser";
    render(<Avatar />);
    const input = screen.getByTestId("fileSelectInput");
    // Simulate file selection
    await act(async () => {
      fireEvent.change(input, {
        target: {
          files: [new File(["dummy"], "avatar.png", { type: "image/png" })],
        },
      });
      await Promise.resolve();
    });
    expect(postPicture).toHaveBeenCalledWith(expect.any(File), "users");
    expect(updateAvatar).toHaveBeenCalledWith("newAvatar.jpg");
  });

  it("does not change the avatar when the upload fails", async () => {
    const { postPicture } =
      await import("../../../helpers/picture/postPicture");
    const { updateAvatar } = await import("@stores/userStore/userApi");
    const { notifyError } = await import("@helpers/notifyError");
    const { userStore } =
      await import("../../../stores/userStore/userStore.js");
    const { profileStore } =
      await import("../../../stores/profileStore/profileStore");
    (userStore.userName as string | null) = "sameUser";
    (profileStore.userName as string | null) = "sameUser";
    (postPicture as jest.Mock).mockRejectedValueOnce(new Error("Wrong format"));
    (updateAvatar as jest.Mock).mockClear();
    const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation();
    render(<Avatar />);
    const input = screen.getByTestId("fileSelectInput");
    await act(async () => {
      fireEvent.change(input, {
        target: {
          files: [new File(["dummy"], "avatar.png", { type: "image/png" })],
        },
      });
      await Promise.resolve();
    });
    expect(updateAvatar).not.toHaveBeenCalled();
    expect(userStore.setAvatar).not.toHaveBeenCalledWith(undefined);
    expect(notifyError).toHaveBeenCalledWith(
      expect.any(Error),
      "profile.avatarUpdateFail",
    );
    consoleErrorSpy.mockRestore();
  });
});
