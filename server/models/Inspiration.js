import { sequelize, DataTypes } from "../lib/sequelizedb.js";
import { User } from "./User.js";

/**
 * An inspiration of a moodboard: a picture, with an optional text and link,
 * and the items and looks of the owner it is linked to. `userId` is the owner of the moodboard, `uploaderId` the user who
 * added it: the owner, or a visitor who sent it to them.
 */
export const Inspiration = sequelize.sequelize.define("inspiration", {
  id: {
    type: DataTypes.INTEGER,
    field: "id",
    autoIncrement: true,
    primaryKey: true,
  },
  // Path of the picture in the moodboard bucket: "<uploaderId>/<uuid>"
  mediaId: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  // The picture as first added, kept while the picture is edited (rotated,
  // cropped…) so it can be restored. Null until the picture is edited.
  originalMediaId: {
    type: DataTypes.STRING,
    defaultValue: null,
  },
  // Ids of the items and looks of the owner of the moodboard the
  // inspiration is linked to
  items: {
    type: DataTypes.ARRAY(DataTypes.INTEGER),
    defaultValue: [],
  },
  looks: {
    type: DataTypes.ARRAY(DataTypes.INTEGER),
    defaultValue: [],
  },
  text: {
    type: DataTypes.TEXT,
    defaultValue: null,
  },
  link: {
    type: DataTypes.STRING(2048),
    defaultValue: null,
  },
  // Inspirations sent by visitors start private: the owner of the moodboard
  // can make them public, like their own
  private: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    allowNull: false,
  },
  // A repost: the inspiration of another moodboard it was taken from, and
  // the owner of that moodboard. Kept as plain ids, so the repost stays
  // when the inspiration it was taken from is deleted.
  repostOfId: {
    type: DataTypes.INTEGER,
    defaultValue: null,
  },
  repostOfUserId: {
    type: DataTypes.INTEGER,
    defaultValue: null,
  },
  // Saved from a look of another user: that look and its owner. Plain ids
  // too: the picture is a copy, which stays when the look is deleted.
  savedFromLookId: {
    type: DataTypes.INTEGER,
    defaultValue: null,
  },
  savedFromUserId: {
    type: DataTypes.INTEGER,
    defaultValue: null,
  },
});

User.hasMany(Inspiration, { foreignKey: "userId", onDelete: "CASCADE" });
Inspiration.belongsTo(User, { foreignKey: "userId" });
Inspiration.belongsTo(User, {
  as: "uploader",
  foreignKey: { name: "uploaderId", allowNull: false },
  onDelete: "CASCADE",
});
