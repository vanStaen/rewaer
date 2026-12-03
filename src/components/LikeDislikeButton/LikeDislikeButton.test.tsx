import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";

import { LikeDislikeButton } from "./LikeDislikeButton";
import { reactToElement } from "./reactToElement";
import { postNotificationLikeDislike } from "./postNotificationLikeDislike";

jest.mock("./reactToElement", () => ({ reactToElement: jest.fn() }));
jest.mock("./postNotificationLikeDislike", () => ({
  postNotificationLikeDislike: jest.fn(),
}));
jest.mock("./ToolTipLike", () => ({ TooltipLike: () => null }));
jest.mock("../../stores/userStore/userStore.js", () => ({
  userStore: { id: 2 },
}));
jest.mock("../../stores/profileStore/profileStore", () => ({
  profileStore: { id: 9 },
}));

const mockReact = reactToElement as jest.MockedFunction<typeof reactToElement>;

const renderButton = (props = {}) =>
  render(
    <LikeDislikeButton
      id={5}
      type="look"
      mediaId="pic"
      arrayLikes={[3]}
      arrayDislikes={[]}
      {...props}
    />,
  );

const likeCount = () =>
  screen.getByTestId("likeButton").querySelector(".likeCount");
const dislikeCount = () =>
  screen.getByTestId("dislikeButton").querySelector(".likeCount");

describe("LikeDislikeButton", () => {
  beforeEach(() => jest.clearAllMocks());

  it("sends only the reaction, and shows what the server saved", async () => {
    // Someone else liked it meanwhile: the server knows it
    mockReact.mockResolvedValue({ likes: [3, 4, 2], dislikes: [] });
    const onChange = jest.fn();
    renderButton({ onChange });

    fireEvent.click(screen.getByTestId("likeButton"));
    expect(likeCount()).toHaveTextContent("2"); // optimistic

    await waitFor(() => expect(likeCount()).toHaveTextContent("3"));
    expect(mockReact).toHaveBeenCalledWith("look", 5, "like");
    expect(onChange).toHaveBeenCalledWith({ likes: [3, 4, 2], dislikes: [] });
    expect(postNotificationLikeDislike).toHaveBeenCalledWith(
      "look",
      true,
      "pic",
      9,
      5,
    );
  });

  it("removes the reaction when clicking again, without notification", async () => {
    mockReact.mockResolvedValue({ likes: [3], dislikes: [] });
    renderButton({ arrayLikes: [3, 2] });
    fireEvent.click(screen.getByTestId("likeButton"));
    await waitFor(() =>
      expect(mockReact).toHaveBeenCalledWith("look", 5, null),
    );
    await waitFor(() => expect(likeCount()).toHaveTextContent("1"));
    expect(postNotificationLikeDislike).not.toHaveBeenCalled();
  });

  it("switches a like to a dislike", async () => {
    mockReact.mockResolvedValue({ likes: [3], dislikes: [2] });
    renderButton({ type: "item", arrayLikes: [3, 2] });
    fireEvent.click(screen.getByTestId("dislikeButton"));
    expect(likeCount()).toHaveTextContent("1");
    expect(dislikeCount()).toHaveTextContent("1");
    await waitFor(() =>
      expect(mockReact).toHaveBeenCalledWith("item", 5, "dislike"),
    );
  });

  it("goes back to the previous state when saving fails", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    mockReact.mockRejectedValue(new Error("Forbidden"));
    const onChange = jest.fn();
    renderButton({ onChange });
    fireEvent.click(screen.getByTestId("likeButton"));
    expect(likeCount()).toHaveTextContent("2");
    await waitFor(() => expect(likeCount()).toHaveTextContent("1"));
    expect(onChange).not.toHaveBeenCalled();
    expect(postNotificationLikeDislike).not.toHaveBeenCalled();
  });

  it("ignores clicks while saving", async () => {
    let resolveReaction: (value: {
      likes: number[];
      dislikes: number[];
    }) => void = () => {};
    mockReact.mockReturnValue(
      new Promise((resolve) => {
        resolveReaction = resolve;
      }),
    );
    renderButton();
    fireEvent.click(screen.getByTestId("likeButton"));
    fireEvent.click(screen.getByTestId("dislikeButton"));
    expect(mockReact).toHaveBeenCalledTimes(1);
    resolveReaction({ likes: [3, 2], dislikes: [] });
    await waitFor(() => expect(likeCount()).toHaveTextContent("2"));
  });

  it("only shows the counts when read-only", () => {
    renderButton({ readOnly: true, arrayLikes: [3, 4], arrayDislikes: [5] });
    expect(likeCount()).toHaveTextContent("2");
    expect(dislikeCount()).toHaveTextContent("1");
    expect(screen.getByTestId("likeButton")).toHaveClass("iconGreen");
    expect(screen.getByTestId("dislikeButton")).toHaveClass("iconRed");
    fireEvent.click(screen.getByTestId("likeButton"));
    fireEvent.click(screen.getByTestId("dislikeButton"));
    expect(mockReact).not.toHaveBeenCalled();
    expect(likeCount()).toHaveTextContent("2");
    expect(dislikeCount()).toHaveTextContent("1");
  });

  it("hides a reaction with no count when read-only", () => {
    renderButton({ readOnly: true, arrayLikes: [3], arrayDislikes: [] });
    expect(screen.getByTestId("likeButton")).toBeInTheDocument();
    expect(screen.queryByTestId("dislikeButton")).not.toBeInTheDocument();
  });

  it("hides both reactions when there are none and read-only", () => {
    renderButton({ readOnly: true, arrayLikes: [], arrayDislikes: [] });
    expect(screen.queryByTestId("likeButton")).not.toBeInTheDocument();
    expect(screen.queryByTestId("dislikeButton")).not.toBeInTheDocument();
  });
});
