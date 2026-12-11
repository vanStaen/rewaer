import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";

import { EmailVerified } from "./EmailVerified";
import { postEmailVerified } from "./postEmailVerified";

jest.mock("./postEmailVerified");
// Jest only maps .less files to a mock
jest.mock("./EmailVerified.css", () => ({}));
jest.mock("@components/LanguageDropDown/LanguageDropDown", () => ({
  LanguageDropDown: () => null,
}));
jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key) => key }),
}));

const BackButton = () => {
  const navigate = useNavigate();
  return <button onClick={() => navigate(-1)}>back</button>;
};

const renderPage = () =>
  render(
    <MemoryRouter
      initialEntries={["/previous", "/emailverify/code-123"]}
      initialIndex={1}
    >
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
        <Route path="/emailverify/:verifyCode" element={<EmailVerified />} />
      </Routes>
    </MemoryRouter>,
  );

describe("EmailVerified", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    postEmailVerified.mockReset();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("goes to the login page on its own after a successful verification", async () => {
    postEmailVerified.mockResolvedValue(true);
    const hrefBefore = window.location.href;
    await act(async () => renderPage());
    expect(postEmailVerified).toHaveBeenCalledWith("code-123");
    expect(screen.getByText("login.emailVerified")).toBeInTheDocument();

    await act(async () => jest.advanceTimersByTime(10000));
    expect(screen.getByText("home page")).toBeInTheDocument();
    expect(window.location.href).toBe(hrefBefore);
  });

  it("replaces the verification link in the history", async () => {
    postEmailVerified.mockResolvedValue(true);
    await act(async () => renderPage());
    fireEvent.click(screen.getByText("login.loginPage."));
    expect(screen.getByText("home page")).toBeInTheDocument();
    fireEvent.click(screen.getByText("back"));
    expect(screen.getByText("previous page")).toBeInTheDocument();
    expect(postEmailVerified).toHaveBeenCalledTimes(1);
  });

  it("stops the timer once the user left the page", async () => {
    postEmailVerified.mockResolvedValue(true);
    await act(async () => renderPage());
    fireEvent.click(screen.getByText("login.loginPage."));
    fireEvent.click(screen.getByText("back"));
    await act(async () => jest.advanceTimersByTime(10000));
    // Not sent home a second time
    expect(screen.getByText("previous page")).toBeInTheDocument();
  });

  it("links to the login page when the verification failed", async () => {
    postEmailVerified.mockResolvedValue(false);
    await act(async () => renderPage());
    expect(screen.getByText("login.emailNotVerified!")).toBeInTheDocument();
    fireEvent.click(screen.getByText("login.loginPage"));
    expect(screen.getByText("home page")).toBeInTheDocument();
  });
});
