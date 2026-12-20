import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";

import { EmailVerified } from "./EmailVerified";
import { postEmailVerified } from "./postEmailVerified";

jest.mock("./postEmailVerified");
jest.mock("@img/open.jpg", () => "open.jpg");
jest.mock("@components/LanguageDropDown/LanguageDropDown", () => ({
  LanguageDropDown: () => null,
}));
jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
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
    (postEmailVerified as jest.Mock).mockReset();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("goes to the login page on its own after a successful verification", async () => {
    (postEmailVerified as jest.Mock).mockResolvedValue(true);
    const hrefBefore = window.location.href;
    await act(async () => renderPage());
    expect(postEmailVerified).toHaveBeenCalledWith("code-123");
    expect(screen.getByText("login.emailVerifiedTitle")).toBeInTheDocument();

    await act(async () => jest.advanceTimersByTime(10000));
    expect(screen.getByText("home page")).toBeInTheDocument();
    expect(window.location.href).toBe(hrefBefore);
  });

  it("replaces the verification link in the history", async () => {
    (postEmailVerified as jest.Mock).mockResolvedValue(true);
    await act(async () => renderPage());
    fireEvent.click(
      screen.getByRole("button", { name: "login.goToLoginPage" }),
    );
    expect(screen.getByText("home page")).toBeInTheDocument();
    fireEvent.click(screen.getByText("back"));
    expect(screen.getByText("previous page")).toBeInTheDocument();
    expect(postEmailVerified).toHaveBeenCalledTimes(1);
  });

  it("stops the timer once the user left the page", async () => {
    (postEmailVerified as jest.Mock).mockResolvedValue(true);
    await act(async () => renderPage());
    fireEvent.click(
      screen.getByRole("button", { name: "login.goToLoginPage" }),
    );
    fireEvent.click(screen.getByText("back"));
    await act(async () => jest.advanceTimersByTime(10000));
    // Not sent home a second time
    expect(screen.getByText("previous page")).toBeInTheDocument();
  });

  it("shows the picture next to the result", async () => {
    (postEmailVerified as jest.Mock).mockResolvedValue(true);
    const { container } = await act(async () => renderPage());
    const page = container.querySelector(".emailVerified") as HTMLElement;
    expect(page.style.getPropertyValue("--email-verified-image")).toBe(
      "url(open.jpg)",
    );
  });

  it("links to the login page when the verification failed", async () => {
    (postEmailVerified as jest.Mock).mockResolvedValue(false);
    await act(async () => renderPage());
    expect(screen.getByText("login.emailNotVerifiedTitle")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "login.goToLoginPage" }),
    );
    expect(screen.getByText("home page")).toBeInTheDocument();
  });

  it("says the verification failed when the request fails", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    (postEmailVerified as jest.Mock).mockRejectedValue(new Error("offline"));
    await act(async () => renderPage());
    expect(screen.getByText("login.emailNotVerifiedTitle")).toBeInTheDocument();
  });
});
