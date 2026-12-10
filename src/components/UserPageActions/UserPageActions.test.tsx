import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { UserPageActions } from "./UserPageActions";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: { name?: string }) =>
      options?.name ? `${key} ${options.name}` : key,
  }),
}));

const renderActions = (name: string) =>
  render(
    <MemoryRouter initialEntries={["/looks/zoe"]}>
      <Routes>
        <Route
          path="looks/:userName"
          element={<UserPageActions userName="zoe" name={name} />}
        />
        <Route path="user/:userName" element={<div>profile of zoe</div>} />
      </Routes>
    </MemoryRouter>,
  );

describe("UserPageActions", () => {
  it("goes back to the user's profile, called by their first name", () => {
    renderActions("Zoé");
    fireEvent.click(
      screen.getByRole("button", { name: /userPage.profile Zoé/ }),
    );
    expect(screen.getByText("profile of zoe")).toBeInTheDocument();
  });

  it("uses the user name while the first name is unknown", () => {
    renderActions("");
    expect(
      screen.getByRole("button", { name: /userPage.profile zoe/ }),
    ).toBeInTheDocument();
  });
});
