import React from "react";
import { render as rtlRender, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Welcome } from "./Welcome";

jest.mock("../../components/LoginForm/LoginForm", () => ({
  LoginForm: () => <div>LoginForm</div>,
}));

jest.mock("../../components/SignUpForm/SignUpForm", () => ({
  SignUpForm: ({ setShowLogin }: any) => (
    <div>
      SignUpForm
      <button onClick={() => setShowLogin(true)}>Back to Login</button>
    </div>
  ),
}));

jest.mock("../../components/SignUpForm/AlreadyMember", () => ({
  AlreadyMember: ({ showLogin, setShowLogin }: any) => (
    <button onClick={() => setShowLogin(!showLogin)}>
      {showLogin ? "Go to Sign Up" : "Go to Login"}
    </button>
  ),
}));

jest.mock("../../components/LanguageDropDown/LanguageDropDown", () => ({
  LanguageDropDown: () => <div>LanguageDropDown</div>,
}));

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

// The legal links are router links
const render = (ui: React.ReactElement) =>
  rtlRender(<MemoryRouter>{ui}</MemoryRouter>);

describe("Welcome", () => {
  it("renders LoginForm by default", () => {
    render(<Welcome />);
    expect(screen.getByText("LoginForm")).toBeInTheDocument();
    expect(screen.getByText("Go to Sign Up")).toBeInTheDocument();
    expect(screen.getByText("LanguageDropDown")).toBeInTheDocument();
    expect(screen.getByText("login.tagline")).toBeInTheDocument();
  });

  it("toggles to SignUpForm when AlreadyMember button is clicked", () => {
    render(<Welcome />);
    fireEvent.click(screen.getByText("Go to Sign Up"));
    expect(screen.getByText("SignUpForm")).toBeInTheDocument();
    expect(screen.getByText("Go to Login")).toBeInTheDocument();
  });

  it("renders SignUpForm when showLogin is false", () => {
    render(<Welcome showLogin={false} />);
    expect(screen.getByText("SignUpForm")).toBeInTheDocument();
  });

  it("goes back to LoginForm once signed up", () => {
    render(<Welcome showLogin={false} />);
    fireEvent.click(screen.getByText("Back to Login"));
    expect(screen.getByText("LoginForm")).toBeInTheDocument();
  });

  it("toggles back to LoginForm from SignUpForm", () => {
    render(<Welcome />);
    fireEvent.click(screen.getByText("Go to Sign Up"));
    fireEvent.click(screen.getByText("Go to Login"));
    expect(screen.getByText("LoginForm")).toBeInTheDocument();
  });

  it("links to the legal pages, for visitors too", () => {
    render(<Welcome />);
    expect(
      screen.getByRole("link", { name: "legal.nav.impressum" }),
    ).toHaveAttribute("href", "/impressum");
    expect(
      screen.getByRole("link", { name: "legal.nav.privacy" }),
    ).toHaveAttribute("href", "/privacy");
  });
});
