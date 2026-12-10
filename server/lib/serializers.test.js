import {
  serializeLook,
  serializeProfileElements,
  serializePublicItem,
  serializePublicLook,
} from "./serializers.js";

const look = {
  id: 9,
  userId: 2,
  title: "LetsGoToBerghain",
  mediaId: null,
  stylistId: 7,
  stylistNote: "With fishnets please",
  createdAt: new Date(0),
  updatedAt: new Date(0),
};

describe("the looks and items of a profile", () => {
  it("say whether they are private", () => {
    expect(
      serializeProfileElements("looks", [{ ...look, private: true }])[0]
        .private,
    ).toBe(true);
    expect(
      serializeProfileElements("items", [{ id: 3, private: false }])[0].private,
    ).toBe(false);
  });
});

describe("the looks and items of another user's wardrobe", () => {
  it("say whether they are private", () => {
    expect(serializePublicLook({ ...look, private: true }).private).toBe(true);
    expect(serializePublicLook(look).private).toBe(false);
    expect(serializePublicItem({ id: 3, private: true }).private).toBe(true);
    expect(serializePublicItem({ id: 3, private: null }).private).toBe(false);
  });
});

describe("the note a stylist left with a look", () => {
  it("is sent to the owner of the look", () => {
    expect(serializeLook(look).stylistNote).toBe("With fishnets please");
  });

  it("is never sent to others", () => {
    expect(serializePublicLook(look)).not.toHaveProperty("stylistNote");
    expect(serializeProfileElements("looks", [look])[0]).not.toHaveProperty(
      "stylistNote",
    );
  });
});
