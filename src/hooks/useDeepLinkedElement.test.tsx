import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";

import { useDeepLinkedElement } from "./useDeepLinkedElement";

type Element = { id: number; title: string };

const LocationDisplay = () => (
  <div data-testid="location">{useLocation().pathname}</div>
);

const Page: React.FC<{
  elements: Element[];
  isLoading: boolean;
  select: (el: Element) => void;
}> = ({ elements, isLoading, select }) => {
  useDeepLinkedElement({ elements, isLoading, select, basePath: "/items" });
  return <LocationDisplay />;
};

const renderAt = (
  path: string,
  elements: Element[],
  isLoading: boolean,
  select: jest.Mock,
) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="items/"
          element={
            <Page elements={elements} isLoading={isLoading} select={select} />
          }
        />
        <Route
          path="items/:id"
          element={
            <Page elements={elements} isLoading={isLoading} select={select} />
          }
        />
      </Routes>
    </MemoryRouter>,
  );

const elements = [
  { id: 1, title: "BlackShirt" },
  { id: 2, title: "RedChucks" },
];

describe("useDeepLinkedElement", () => {
  it("selects the element of /items/:id and goes back to the list path", () => {
    const select = jest.fn();
    renderAt("/items/2", elements, false, select);
    expect(select).toHaveBeenCalledWith(elements[1]);
    expect(screen.getByTestId("location")).toHaveTextContent(/^\/items$/);
  });

  it("waits for the elements to be loaded", () => {
    const select = jest.fn();
    renderAt("/items/2", [], true, select);
    expect(select).not.toHaveBeenCalled();
    expect(screen.getByTestId("location")).toHaveTextContent("/items/2");
  });

  it("does nothing on the list path", () => {
    const select = jest.fn();
    renderAt("/items", elements, false, select);
    expect(select).not.toHaveBeenCalled();
  });
});
