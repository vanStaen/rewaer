import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { TooltipLike } from "./ToolTipLike";
import { getUserAvatarFromId } from "./getUserAvatarFromId.js";
import { getPictureUrl } from "@helpers/picture/getPictureUrl";

jest.mock("./LikeDislikeButton.css", () => ({}));
jest.mock("./getUserAvatarFromId.js", () => ({
  getUserAvatarFromId: jest.fn(),
}));
jest.mock("@helpers/picture/getPictureUrl", () => ({
  getPictureUrl: jest.fn(),
}));

const renderTooltip = (userIds) =>
  render(
    <MemoryRouter>
      <TooltipLike userIds={userIds} />
    </MemoryRouter>,
  );

describe("TooltipLike", () => {
  beforeEach(() => jest.clearAllMocks());

  it("resolves the avatar key to a picture URL", async () => {
    getUserAvatarFromId.mockResolvedValue({
      avatar: "avatar-key",
      userName: "alice",
    });
    getPictureUrl.mockResolvedValue("https://example.com/alice.jpg");

    const { container } = renderTooltip([101]);

    await waitFor(() =>
      expect(screen.getByRole("img")).toHaveAttribute(
        "src",
        "https://example.com/alice.jpg",
      ),
    );
    expect(getPictureUrl).toHaveBeenCalledWith("avatar-key", "users", "t");
    expect(container.querySelector(".ant-avatar-square")).toBeInTheDocument();
  });

  it("shows a fallback avatar when the user has no avatar", async () => {
    getUserAvatarFromId.mockResolvedValue({ avatar: null, userName: "bob" });

    const { container } = renderTooltip([102]);

    await waitFor(() =>
      expect(container.querySelector(".anticon-user")).toBeInTheDocument(),
    );
    expect(getPictureUrl).not.toHaveBeenCalled();
  });

  it("shows a fallback avatar instead of spinning when loading fails", async () => {
    getUserAvatarFromId.mockRejectedValue(new Error("network"));
    jest.spyOn(console, "error").mockImplementation(() => {});

    const { container } = renderTooltip([103]);

    await waitFor(() =>
      expect(container.querySelector(".anticon-user")).toBeInTheDocument(),
    );
    expect(container.querySelector(".ant-spin")).not.toBeInTheDocument();
  });
});
