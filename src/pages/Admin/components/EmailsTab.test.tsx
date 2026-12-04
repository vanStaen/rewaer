import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

import { EmailsTab } from "./EmailsTab";
import {
  EmailTemplate,
  fetchEmailTemplates,
  previewEmailTemplate,
  resetEmailTemplate,
  saveEmailTemplate,
} from "../emailTemplates";

jest.mock("../emailTemplates", () => ({
  fetchEmailTemplates: jest.fn(),
  previewEmailTemplate: jest.fn(),
  saveEmailTemplate: jest.fn(),
  resetEmailTemplate: jest.fn(),
  sendTestEmail: jest.fn(),
}));

const mocked = <T extends (...args: any[]) => any>(fn: T) =>
  fn as unknown as jest.MockedFunction<T>;

const template = (over: Partial<EmailTemplate> = {}): EmailTemplate => ({
  key: "friendRequest",
  label: "Friend request",
  description: "Sent on a friend request.",
  hasSubject: true,
  variables: [
    { name: "userName", description: "Sender", snippet: "{{userName}}" },
  ],
  subject: "New request from {{userName}}",
  body: "Hello!",
  defaultSubject: "New request from {{userName}}",
  defaultBody: "Hello!",
  customized: false,
  updatedAt: null,
  ...over,
});

beforeEach(() => {
  jest.clearAllMocks();
  mocked(fetchEmailTemplates).mockResolvedValue([
    template(),
    template({ key: "layout", label: "Layout", hasSubject: false }),
  ]);
  mocked(previewEmailTemplate).mockResolvedValue({
    subject: "New request from alice",
    html: "<p>Hello!</p>",
  });
});

describe("EmailsTab", () => {
  it("lists the templates and previews the selected one", async () => {
    render(<EmailsTab />);

    expect(
      await screen.findByRole("heading", { name: "Friend request" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Layout/ })).toBeInTheDocument();
    expect(
      await screen.findByTitle("Preview of the email"),
    ).toBeInTheDocument();
    expect(previewEmailTemplate).toHaveBeenCalledWith("friendRequest", {
      subject: "New request from {{userName}}",
      body: "Hello!",
    });
  });

  it("inserts a variable and saves the edited template", async () => {
    mocked(saveEmailTemplate).mockImplementation(async (key, draft) =>
      template({ ...draft, customized: true }),
    );
    render(<EmailsTab />);

    const body = await screen.findByLabelText("Body (HTML)");
    const save = screen.getByRole("button", { name: /Save/ });
    expect(save).toBeDisabled();

    fireEvent.change(body, { target: { value: "Hi " } });
    fireEvent.click(screen.getByRole("button", { name: "{{userName}}" }));
    expect(body).toHaveValue("Hi {{userName}}");
    expect(screen.getByText("Unsaved")).toBeInTheDocument();

    fireEvent.click(save);
    await waitFor(() =>
      expect(saveEmailTemplate).toHaveBeenCalledWith("friendRequest", {
        subject: "New request from {{userName}}",
        body: "Hi {{userName}}",
      }),
    );
    expect(
      await screen.findByText("Edited", { selector: ".ant-tag" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Unsaved")).not.toBeInTheDocument();
  });

  it("resets a customized template", async () => {
    mocked(fetchEmailTemplates).mockResolvedValue([
      template({ customized: true, body: "Mine" }),
    ]);
    mocked(resetEmailTemplate).mockResolvedValue(template());
    render(<EmailsTab />);

    fireEvent.click(
      await screen.findByRole("button", { name: /Reset to default/ }),
    );
    fireEvent.click(await screen.findByRole("button", { name: "Reset" }));

    await waitFor(() =>
      expect(screen.getByLabelText("Body (HTML)")).toHaveValue("Hello!"),
    );
    expect(resetEmailTemplate).toHaveBeenCalledWith("friendRequest");
  });

  it("hides the subject of the layout", async () => {
    render(<EmailsTab />);
    fireEvent.click(await screen.findByRole("button", { name: /Layout/ }));
    expect(screen.queryByLabelText("Subject")).not.toBeInTheDocument();
  });
});
