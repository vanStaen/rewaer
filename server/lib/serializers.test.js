import {
  serializeLook,
  serializeProfileElements,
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
