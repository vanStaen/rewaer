import React from "react";
import { render, screen } from "@testing-library/react";

import { LoadingScreen } from "./LoadingScreen";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

describe("LoadingScreen", () => {
  it("tells screen readers that the app is loading", () => {
    render(<LoadingScreen />);
    expect(screen.getByRole("status")).toHaveTextContent("main.loadingApp");
  });

  it("shows the wordmark, drawn with a normalised path length", () => {
    const { container } = render(<LoadingScreen />);
    expect(container.querySelector("svg")).toHaveClass(
      "loadingScreen__wordmark",
    );
    expect(container.querySelector("path")).toHaveAttribute("pathLength", "1");
  });
});
