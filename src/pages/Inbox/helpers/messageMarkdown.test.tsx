import React from "react";
import { render } from "@testing-library/react";

import { renderMessageMarkdown, stripMessageMarkdown } from "./messageMarkdown";

const html = (text: string) =>
  render(<div>{renderMessageMarkdown(text)}</div>).container.firstElementChild!
    .innerHTML;

describe("renderMessageMarkdown", () => {
  it("renders bold, italic and bold italic", () => {
    expect(html("a **bold text** b")).toBe("a <strong>bold text</strong> b");
    expect(html("*cat's meow*")).toBe("<em>cat's meow</em>");
    expect(html("***really important***")).toBe(
      "<strong><em>really important</em></strong>",
    );
    expect(html("**one** and *two*")).toBe(
      "<strong>one</strong> and <em>two</em>",
    );
  });

  it("puts each emoji in a span, to show it bigger", () => {
    const emoji = (e: string) =>
      `<span class="inboxMessage__emoji">${e}</span>`;
    expect(html("Nice 😍👍🏽 **so 🔥**")).toBe(
      `Nice ${emoji("😍")}${emoji("👍🏽")} <strong>so ${emoji("🔥")}</strong>`,
    );
    // Symbols shown as text stay text
    expect(html("© 2026 ™")).toBe("© 2026 ™");
  });

  it("leaves lone or spaced asterisks alone", () => {
    expect(html("2 * 3 * 4")).toBe("2 * 3 * 4");
    expect(html("a ** b")).toBe("a ** b");
    expect(html("*not\nacross lines*")).toBe("*not\nacross lines*");
  });

  it("turns > lines into one blockquote, with inline formatting", () => {
    expect(html("Hello\n> Dorothy *followed*\n> her\nBye")).toBe(
      "Hello" +
        '<blockquote class="inboxMessage__quote">Dorothy <em>followed</em>\nher</blockquote>' +
        "Bye",
    );
  });

  it("never renders HTML from the text", () => {
    expect(html("<b>hi</b>")).toBe("&lt;b&gt;hi&lt;/b&gt;");
  });
});

describe("stripMessageMarkdown", () => {
  it("removes the markers", () => {
    expect(stripMessageMarkdown("> ***wow*** **a** *b*")).toBe("wow a b");
  });
});
