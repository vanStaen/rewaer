import { Op } from "sequelize";

import { Item } from "../models/Item.js";
import { Look } from "../models/Look.js";
import { Inspiration } from "../models/Inspiration.js";
import { User } from "../models/User.js";
import { moderationService } from "../api/service/moderationService.js";
import { showsPrivateToFriendById } from "./privateSharing.js";
import { canGetPicture, isUploadOf, mediaIdOfPath } from "./pictureAccess.js";

jest.mock("../models/Item.js", () => ({ Item: { findAll: jest.fn() } }));
jest.mock("../models/Look.js", () => ({ Look: { findAll: jest.fn() } }));
jest.mock("../models/Inspiration.js", () => ({
  Inspiration: { findAll: jest.fn() },
}));
jest.mock("../models/User.js", () => ({ User: { findOne: jest.fn() } }));
jest.mock("../api/service/moderationService.js", () => ({
  moderationService: { isBlockedBetween: jest.fn() },
}));
jest.mock("./privateSharing.js", () => ({
  showsPrivateToFriendById: jest.fn(),
}));

const MEDIA = "7/abc";
const OWNER = 7;
const VIEWER = 9;

// The records using the picture, and the looks made of its items
const records = ({
  items = [],
  looks = [],
  inspirations = [],
  looksWithItem = [],
  avatarOf = null,
  owner = { id: OWNER, archived: false },
} = {}) => {
  Item.findAll.mockResolvedValue(items);
  Look.findAll.mockImplementation(async ({ where }) =>
    where.items ? looksWithItem : looks,
  );
  Inspiration.findAll.mockResolvedValue(inspirations);
  User.findOne.mockImplementation(async ({ where }) =>
    where.avatar ? avatarOf : owner,
  );
};

const item = (fields) => ({
  id: 1,
  userId: OWNER,
  active: true,
  private: false,
  sharedWith: [],
  ...fields,
});

describe("pictureAccess", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    moderationService.isBlockedBetween.mockResolvedValue(false);
    showsPrivateToFriendById.mockResolvedValue(false);
    records();
  });

  it("finds the original from any version of a picture", () => {
    expect(mediaIdOfPath("7/abc_m")).toBe(MEDIA);
    expect(mediaIdOfPath("7/abc_t")).toBe(MEDIA);
    expect(mediaIdOfPath("7/abc_b")).toBe(MEDIA);
    expect(mediaIdOfPath(MEDIA)).toBe(MEDIA);
  });

  it("knows the uploads of a user by their folder", () => {
    expect(isUploadOf("7/abc", 7)).toBe(true);
    expect(isUploadOf("70/abc", 7)).toBe(false);
    expect(isUploadOf("7/abc", undefined)).toBe(false);
  });

  it("gives users their own uploads, even before they are saved", async () => {
    expect(await canGetPicture("7/abc_t", OWNER)).toBe(true);
    expect(Item.findAll).not.toHaveBeenCalled();
  });

  it("gives visitors the pictures of public items", async () => {
    records({ items: [item()] });
    expect(await canGetPicture("7/abc_m", undefined)).toBe(true);
    expect(Item.findAll).toHaveBeenCalledWith({
      where: { [Op.or]: [{ mediaId: MEDIA }, { originalMediaId: MEDIA }] },
    });
  });

  it("refuses a private item to visitors and strangers", async () => {
    records({ items: [item({ private: true })] });
    expect(await canGetPicture(MEDIA, undefined)).toBe(false);
    expect(await canGetPicture(MEDIA, VIEWER)).toBe(false);
  });

  it("refuses a path no record uses", async () => {
    expect(await canGetPicture("8/unknown", VIEWER)).toBe(false);
  });

  it("gives a private item to friends when the owner shows them", async () => {
    records({ items: [item({ private: true })] });
    showsPrivateToFriendById.mockResolvedValue(true);
    expect(await canGetPicture(MEDIA, VIEWER)).toBe(true);
    expect(showsPrivateToFriendById).toHaveBeenCalledWith(OWNER, VIEWER);
  });

  it("gives an item to the users it is shared with", async () => {
    records({ items: [item({ private: true, sharedWith: [VIEWER] })] });
    expect(await canGetPicture(MEDIA, VIEWER)).toBe(true);
  });

  it("refuses the pictures of an archived owner or across a block", async () => {
    records({ items: [item()], owner: { id: OWNER, archived: true } });
    expect(await canGetPicture(MEDIA, VIEWER)).toBe(false);

    records({ items: [item()] });
    moderationService.isBlockedBetween.mockResolvedValue(true);
    expect(await canGetPicture(MEDIA, VIEWER)).toBe(false);
  });

  it("gives a private item shown in a public look", async () => {
    records({
      items: [item({ private: true })],
      looksWithItem: [item({ id: 5 })],
    });
    expect(await canGetPicture(MEDIA, undefined)).toBe(true);
    expect(Look.findAll).toHaveBeenCalledWith({
      where: { items: { [Op.overlap]: [1] } },
    });
  });

  it("gives public looks and refuses private ones", async () => {
    records({ looks: [item()] });
    expect(await canGetPicture(MEDIA, undefined)).toBe(true);
    records({ looks: [item({ private: true })] });
    expect(await canGetPicture(MEDIA, undefined)).toBe(false);
  });

  it("gives inspirations to the moodboard owner, the sender and, once public, everyone", async () => {
    const sent = { userId: OWNER, uploaderId: VIEWER, private: true };
    records({ inspirations: [sent] });
    expect(await canGetPicture(MEDIA, VIEWER)).toBe(true);
    expect(await canGetPicture(MEDIA, 11)).toBe(false);

    records({ inspirations: [{ ...sent, private: false }] });
    expect(await canGetPicture(MEDIA, 11)).toBe(true);
  });

  it("gives avatars of active accounts to everyone", async () => {
    records({ avatarOf: { id: OWNER, archived: false } });
    expect(await canGetPicture(MEDIA, undefined)).toBe(true);
    records({ avatarOf: { id: OWNER, archived: true } });
    expect(await canGetPicture(MEDIA, undefined)).toBe(false);
  });

  it("gives every picture to the admin", async () => {
    expect(await canGetPicture("8/unknown", 1)).toBe(true);
  });
});
