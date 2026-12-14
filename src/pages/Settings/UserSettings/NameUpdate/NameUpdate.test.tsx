import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { NameUpdate } from "./NameUpdate";
import { updateName } from "@stores/userStore/userApi";
import { userStore } from "@stores/userStore/userStore";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

jest.mock("@stores/userStore/userStore", () => ({
  userStore: {
    firstName: "Jane",
    lastName: "Doe",
    setFirstName: jest.fn(),
    setLastName: jest.fn(),
  },
}));

jest.mock("@stores/userStore/userApi", () => ({
  updateName: jest.fn(() => Promise.resolve(true)),
}));

describe("NameUpdate", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("prefills the current name and disables save until changed", () => {
    render(<NameUpdate onClose={jest.fn()} />);

    expect(screen.getByLabelText("login.firstName")).toHaveValue("Jane");
    expect(screen.getByLabelText("login.lastName")).toHaveValue("Doe");
    expect(
      screen.getByRole("button", { name: "itemDetail.save" }),
    ).toBeDisabled();
  });

  it("refuses an empty first name", () => {
    render(<NameUpdate onClose={jest.fn()} />);

    fireEvent.change(screen.getByLabelText("login.firstName"), {
      target: { value: "  " },
    });

    expect(screen.getByText("login.firstNameMissing")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "itemDetail.save" }),
    ).toBeDisabled();
  });

  it("saves the trimmed name and closes", async () => {
    const onClose = jest.fn();
    render(<NameUpdate onClose={onClose} />);

    fireEvent.change(screen.getByLabelText("login.firstName"), {
      target: { value: " Janet " },
    });
    fireEvent.change(screen.getByLabelText("login.lastName"), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByRole("button", { name: "itemDetail.save" }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(updateName).toHaveBeenCalledWith("Janet", "");
    expect(userStore.setFirstName).toHaveBeenCalledWith("Janet");
    expect(userStore.setLastName).toHaveBeenCalledWith("");
  });

  it("stays open when saving fails", async () => {
    (updateName as jest.Mock).mockRejectedValueOnce(new Error("nope"));
    const onClose = jest.fn();
    render(<NameUpdate onClose={onClose} />);

    fireEvent.change(screen.getByLabelText("login.firstName"), {
      target: { value: "Janet" },
    });
    fireEvent.click(screen.getByRole("button", { name: "itemDetail.save" }));

    await waitFor(() => expect(updateName).toHaveBeenCalled());
    expect(onClose).not.toHaveBeenCalled();
    expect(userStore.setFirstName).not.toHaveBeenCalled();
  });
});
