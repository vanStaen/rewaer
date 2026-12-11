import React from "react";
import { act, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import { observer } from "mobx-react";
import { observable, runInAction } from "mobx";

import { useRedirectIfLoggedOut } from "./useRedirectIfLoggedOut";

const mockAuth = observable({ hasAccess: true, isCheckingAccess: false });

jest.mock("@stores/authStore/authStore.js", () => ({
  get authStore() {
    return mockAuth;
  },
}));

const setAuth = (values: Partial<typeof mockAuth>) =>
  act(() => {
    runInAction(() => Object.assign(mockAuth, values));
  });

const PrivatePage: React.FC = observer(() => {
  useRedirectIfLoggedOut();
  return <p>private page</p>;
});

const BackButton: React.FC = () => {
  const navigate = useNavigate();
  return <button onClick={() => navigate(-1)}>back</button>;
};

const renderPrivatePage = () =>
  render(
    <MemoryRouter initialEntries={["/previous", "/looks"]} initialIndex={1}>
      <Routes>
        <Route
          path="/"
          element={
            <>
              <p>home page</p>
              <BackButton />
            </>
          }
        />
        <Route path="/previous" element={<p>previous page</p>} />
        <Route path="/looks" element={<PrivatePage />} />
      </Routes>
    </MemoryRouter>,
  );

describe("useRedirectIfLoggedOut", () => {
  beforeEach(() => setAuth({ hasAccess: true, isCheckingAccess: false }));

  it("keeps logged-in users on the page", () => {
    renderPrivatePage();
    expect(screen.getByText("private page")).toBeInTheDocument();
  });

  it("sends logged-out users home", () => {
    setAuth({ hasAccess: false });
    renderPrivatePage();
    expect(screen.getByText("home page")).toBeInTheDocument();
  });

  it("does not send anyone away while the access is being checked", () => {
    setAuth({ hasAccess: false, isCheckingAccess: true });
    renderPrivatePage();
    expect(screen.getByText("private page")).toBeInTheDocument();
  });

  it("sends users home once they log out", () => {
    renderPrivatePage();
    setAuth({ hasAccess: false });
    expect(screen.getByText("home page")).toBeInTheDocument();
  });

  it("replaces the history entry: back does not return to the page", () => {
    setAuth({ hasAccess: false });
    renderPrivatePage();
    act(() => screen.getByText("back").click());
    expect(screen.getByText("previous page")).toBeInTheDocument();
  });
});
