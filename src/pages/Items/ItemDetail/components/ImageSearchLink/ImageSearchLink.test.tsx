import React from "react";
import { render, screen } from "@testing-library/react";

import { useMediaUrl } from "@hooks/useMediaUrl";

import { ImageSearchLink } from "./ImageSearchLink";

jest.mock("@hooks/useMediaUrl", () => ({ useMediaUrl: jest.fn() }));
jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const mockedUseMediaUrl = useMediaUrl as jest.Mock;

describe("ImageSearchLink", () => {
  it("links to a Google image search of the item picture", () => {
    mockedUseMediaUrl.mockReturnValue(["https://s3/pic_m?sig=1", false, false]);
    render(<ImageSearchLink mediaId="pic" />);

    const link = screen.getByRole("link", {
      name: "itemDetail.searchImageOnGoogle",
    });
    expect(link).toHaveAttribute(
      "href",
      "https://lens.google.com/uploadbyurl?url=https%3A%2F%2Fs3%2Fpic_m%3Fsig%3D1",
    );
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("shows nothing when the item has no picture", () => {
    mockedUseMediaUrl.mockReturnValue([null, false, false]);
    render(<ImageSearchLink mediaId={null} />);

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("never offers the search for a private item", () => {
    mockedUseMediaUrl.mockReturnValue([null, false, false]);
    render(<ImageSearchLink mediaId="pic" isPrivate />);

    expect(mockedUseMediaUrl).toHaveBeenLastCalledWith(null, "items", "m");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
