import React from "react";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  act,
} from "@testing-library/react";
import { BrowserRouter, MemoryRouter, Route, Routes } from "react-router-dom";
import { notification } from "antd";
import { NewPassword } from "./NewPassword";
import { postTokenVerify } from "./postTokenVerify";
import { postChangePassword } from "./postChangePassword";

// Mock external dependencies
jest.mock("./postTokenVerify");
jest.mock("./postChangePassword");
jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useParams: () => ({
    key: "test-token-123",
  }),
}));
jest.mock("@components/LanguageDropDown/LanguageDropDown", () => ({
  LanguageDropDown: () => null,
}));
jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));
jest.mock("antd", () => ({
  ...jest.requireActual("antd"),
  notification: {
    success: jest.fn(),
    warning: jest.fn(),
    error: jest.fn(),
  },
}));

const mockPostTokenVerify = postTokenVerify as jest.MockedFunction<
  typeof postTokenVerify
>;
const mockPostChangePassword = postChangePassword as jest.MockedFunction<
  typeof postChangePassword
>;
const mockNotification = notification as jest.Mocked<typeof notification>;

// Mock window.location
const mockLocation = {
  href: "",
  assign: jest.fn(),
  replace: jest.fn(),
  reload: jest.fn(),
};

const renderWithRouter = (component: React.ReactElement) => {
  return render(<BrowserRouter>{component}</BrowserRouter>);
};

describe("NewPassword", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPostTokenVerify.mockResolvedValue(true);
    mockPostChangePassword.mockResolvedValue(true);
    mockLocation.href = "";
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("renders the component with correct form elements", () => {
    renderWithRouter(<NewPassword />);

    expect(screen.getByText("login.setNewPassword")).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("login.chooseNewPassword"),
    ).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("login.pleaseConfirmNewPassword"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /login.updatePassword/i }),
    ).toBeInTheDocument();
  });

  it("verifies token on component mount", async () => {
    renderWithRouter(<NewPassword />);

    await waitFor(() => {
      expect(mockPostTokenVerify).toHaveBeenCalledWith("test-token-123");
    });
  });

  it("says in the form that the link is not valid", async () => {
    mockPostTokenVerify.mockResolvedValue(false);

    renderWithRouter(<NewPassword />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "login.linkNotValid",
    );
  });

  it("shows no error while the link is valid", async () => {
    renderWithRouter(<NewPassword />);

    await waitFor(() => expect(mockPostTokenVerify).toHaveBeenCalled());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("disables submit button when token is invalid", async () => {
    mockPostTokenVerify.mockResolvedValue(false);

    renderWithRouter(<NewPassword />);

    await waitFor(() => {
      const submitButton = screen.getByRole("button", {
        name: "login.linkNotValidAnymore",
      });
      expect(submitButton).toBeDisabled();
      expect(submitButton).toHaveTextContent("login.linkNotValidAnymore");
    });
  });

  it("submits form with valid password", async () => {
    renderWithRouter(<NewPassword />);

    const passwordInput = screen.getByPlaceholderText(
      "login.chooseNewPassword",
    );
    const confirmInput = screen.getByPlaceholderText(
      "login.pleaseConfirmNewPassword",
    );
    const submitButton = screen.getByRole("button", {
      name: /login.updatePassword/i,
    });

    await act(async () => {
      fireEvent.change(passwordInput, { target: { value: "newPassword123" } });
      fireEvent.change(confirmInput, { target: { value: "newPassword123" } });
      fireEvent.click(submitButton);
    });

    await waitFor(() => {
      expect(mockPostChangePassword).toHaveBeenCalledWith(
        "test-token-123",
        "newPassword123",
      );
    });
  });

  it("shows success notification on successful password change", async () => {
    renderWithRouter(<NewPassword />);

    const passwordInput = screen.getByPlaceholderText(
      "login.chooseNewPassword",
    );
    const confirmInput = screen.getByPlaceholderText(
      "login.pleaseConfirmNewPassword",
    );
    const submitButton = screen.getByRole("button", {
      name: /login.updatePassword/i,
    });

    await act(async () => {
      fireEvent.change(passwordInput, { target: { value: "newPassword123" } });
      fireEvent.change(confirmInput, { target: { value: "newPassword123" } });
      fireEvent.click(submitButton);
    });

    await waitFor(() => {
      expect(mockNotification.success).toHaveBeenCalledWith({
        message: "login.passwordReseted",
        placement: "top",
      });
    });
  });

  it("disables the submit button in StrictMode too", async () => {
    mockPostTokenVerify.mockResolvedValue(false);

    render(
      <React.StrictMode>
        <BrowserRouter>
          <NewPassword />
        </BrowserRouter>
      </React.StrictMode>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "login.linkNotValidAnymore" }),
      ).toBeDisabled();
    });
  });

  it("links back to the login page, replacing the reset link", async () => {
    render(
      <MemoryRouter
        initialEntries={["/previous", "/recoverpwd/test-token-123"]}
        initialIndex={1}
      >
        <Routes>
          <Route path="/" element={<p>home page</p>} />
          <Route path="/previous" element={<p>previous page</p>} />
          <Route path="/recoverpwd/:key" element={<NewPassword />} />
        </Routes>
      </MemoryRouter>,
    );
    await waitFor(() => expect(mockPostTokenVerify).toHaveBeenCalled());

    fireEvent.click(
      screen.getByRole("button", { name: /login.goToLoginPage/ }),
    );
    expect(screen.getByText("home page")).toBeInTheDocument();
  });

  it("goes to the login page through the router after the change", async () => {
    jest.useFakeTimers();
    const hrefBefore = window.location.href;
    render(
      <MemoryRouter initialEntries={["/recoverpwd/test-token-123"]}>
        <Routes>
          <Route path="/" element={<p>home page</p>} />
          <Route path="/recoverpwd/:key" element={<NewPassword />} />
        </Routes>
      </MemoryRouter>,
    );

    await act(async () => {
      fireEvent.change(screen.getByPlaceholderText("login.chooseNewPassword"), {
        target: { value: "newPassword123" },
      });
      fireEvent.change(
        screen.getByPlaceholderText("login.pleaseConfirmNewPassword"),
        { target: { value: "newPassword123" } },
      );
      fireEvent.click(
        screen.getByRole("button", { name: /login.updatePassword/i }),
      );
    });
    await waitFor(() => expect(mockNotification.success).toHaveBeenCalled());
    expect(screen.queryByText("home page")).not.toBeInTheDocument();

    await act(async () => {
      jest.advanceTimersByTime(3000);
    });
    expect(screen.getByText("home page")).toBeInTheDocument();
    expect(window.location.href).toBe(hrefBefore);
  });

  it("shows warning notification on failed password change", async () => {
    mockPostChangePassword.mockResolvedValue(false);
    renderWithRouter(<NewPassword />);

    const passwordInput = screen.getByPlaceholderText(
      "login.chooseNewPassword",
    );
    const confirmInput = screen.getByPlaceholderText(
      "login.pleaseConfirmNewPassword",
    );
    const submitButton = screen.getByRole("button", {
      name: /login.updatePassword/i,
    });

    await act(async () => {
      fireEvent.change(passwordInput, { target: { value: "newPassword123" } });
      fireEvent.change(confirmInput, { target: { value: "newPassword123" } });
      fireEvent.click(submitButton);
    });

    await waitFor(() => {
      expect(mockNotification.warning).toHaveBeenCalledWith({
        message: "login.passwordNotChanged",
        placement: "top",
      });
    });
  });

  it("handles API error gracefully", async () => {
    const error = new Error("API Error");
    mockPostChangePassword.mockRejectedValue(error);
    const consoleSpy = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    renderWithRouter(<NewPassword />);

    const passwordInput = screen.getByPlaceholderText(
      "login.chooseNewPassword",
    );
    const confirmInput = screen.getByPlaceholderText(
      "login.pleaseConfirmNewPassword",
    );
    const submitButton = screen.getByRole("button", {
      name: /login.updatePassword/i,
    });

    await act(async () => {
      fireEvent.change(passwordInput, { target: { value: "newPassword123" } });
      fireEvent.change(confirmInput, { target: { value: "newPassword123" } });
      fireEvent.click(submitButton);
    });

    await waitFor(() => {
      expect(mockNotification.warning).toHaveBeenCalledWith({
        message: "API Error",
        placement: "top",
      });
      expect(consoleSpy).toHaveBeenCalledWith(error);
    });

    consoleSpy.mockRestore();
  });

  it("shows loading state during form submission", async () => {
    mockPostChangePassword.mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve(true), 100)),
    );

    renderWithRouter(<NewPassword />);

    const passwordInput = screen.getByPlaceholderText(
      "login.chooseNewPassword",
    );
    const confirmInput = screen.getByPlaceholderText(
      "login.pleaseConfirmNewPassword",
    );
    const submitButton = screen.getByRole("button", {
      name: /login.updatePassword/i,
    });

    await act(async () => {
      fireEvent.change(passwordInput, { target: { value: "newPassword123" } });
      fireEvent.change(confirmInput, { target: { value: "newPassword123" } });
      fireEvent.click(submitButton);
    });

    expect(
      screen.getByTestId("loading-icon") ||
        screen.getByRole("img", { hidden: true }),
    ).toBeInTheDocument();
  });

  it("validates password confirmation", async () => {
    renderWithRouter(<NewPassword />);

    const passwordInput = screen.getByPlaceholderText(
      "login.chooseNewPassword",
    );
    const confirmInput = screen.getByPlaceholderText(
      "login.pleaseConfirmNewPassword",
    );

    await act(async () => {
      fireEvent.change(passwordInput, { target: { value: "password123" } });
      fireEvent.change(confirmInput, {
        target: { value: "differentPassword" },
      });
      fireEvent.blur(confirmInput);
    });

    await waitFor(() => {
      expect(screen.getByText("login.passwordDoNotMatch")).toBeInTheDocument();
    });
  });

  it("requires password field", async () => {
    renderWithRouter(<NewPassword />);

    const submitButton = screen.getByRole("button", {
      name: /login.updatePassword/i,
    });

    await act(async () => {
      fireEvent.click(submitButton);
    });

    await waitFor(() => {
      expect(
        screen.getAllByText("login.pleaseInputNewPassword")[0],
      ).toBeInTheDocument();
    });
  });
});
