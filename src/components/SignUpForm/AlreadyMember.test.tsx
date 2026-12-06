import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { AlreadyMember } from "./AlreadyMember";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

describe("AlreadyMember", () => {
  it("offers to sign up from the login form", () => {
    const setShowLogin = jest.fn();
    render(<AlreadyMember showLogin={true} setShowLogin={setShowLogin} />);
    expect(screen.getByText(/login.newHere/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "login.signUp" }));
    expect(setShowLogin).toHaveBeenCalledWith(false);
  });

  it("offers to log in from the sign up form", () => {
    const setShowLogin = jest.fn();
    render(<AlreadyMember showLogin={false} setShowLogin={setShowLogin} />);
    expect(screen.getByText(/login.member/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "login.login" }));
    expect(setShowLogin).toHaveBeenCalledWith(true);
  });
});
