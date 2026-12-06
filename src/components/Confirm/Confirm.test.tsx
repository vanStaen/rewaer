import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

import { Confirm } from "./Confirm";

describe("Confirm", () => {
  it("asks in the dialog of the app before running the action", async () => {
    const onConfirm = jest.fn();
    const onClick = jest.fn();
    render(
      <Confirm
        title="Delete it?"
        description="This can't be undone."
        okText="Delete"
        cancelText="Cancel"
        onConfirm={onConfirm}
      >
        <button type="button" onClick={onClick}>
          Delete
        </button>
      </Confirm>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    // The click of the child still runs
    expect(onClick).toHaveBeenCalled();
    expect((await screen.findAllByText("Delete it?")).length).toBeGreaterThan(
      0,
    );
    expect(document.querySelector(".rwConfirm")).not.toBeNull();
    expect(onConfirm).not.toHaveBeenCalled();

    const dialog = document.querySelector(".rwConfirm") as HTMLElement;
    fireEvent.click(
      Array.from(dialog.querySelectorAll("button")).find(
        (b) => b.textContent === "Delete",
      )!,
    );
    await waitFor(() => expect(onConfirm).toHaveBeenCalled());
  });

  it("uses the green variant for actions that can be undone", async () => {
    render(
      <Confirm
        title="Restore it?"
        okText="Restore"
        cancelText="Cancel"
        danger={false}
        onConfirm={jest.fn()}
      >
        <button type="button">Restore</button>
      </Confirm>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Restore" }));
    await screen.findAllByText("Restore it?");
    expect(document.querySelector(".rwConfirm--neutral")).not.toBeNull();
  });
});
