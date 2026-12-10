import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { UserPageActions } from "./UserPageActions";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const renderActions = () =>
  render(
    <MemoryRouter initialEntries={["/looks/zoe"]}>
      <Routes>
        <Route
          path="looks/:userName"
          element={
            <UserPageActions
              userName="zoe"
              mineLabel="My looks"
              mineIcon={null}
              minePath="/looks"
            />
          }
        />
        <Route path="looks" element={<div>my looks</div>} />
        <Route path="user/:userName" element={<div>profile of zoe</div>} />
      </Routes>
    </MemoryRouter>,
  );

describe("UserPageActions", () => {
  it("goes back to the user's profile", () => {
    renderActions();
    fireEvent.click(screen.getByRole("button", { name: /userPage.profile/ }));
    expect(screen.getByText("profile of zoe")).toBeInTheDocument();
  });

  it("opens one's own page", () => {
    renderActions();
    fireEvent.click(screen.getByRole("button", { name: /My looks/ }));
    expect(screen.getByText("my looks")).toBeInTheDocument();
  });
});
