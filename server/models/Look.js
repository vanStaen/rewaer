import { sequelize, DataTypes } from "../lib/sequelizedb.js";
import { User } from "./User.js";

export const Look = sequelize.sequelize.define("look", {
  id: {
    type: DataTypes.INTEGER,
    field: "id",
    autoIncrement: true,
    primaryKey: true,
  },
  title: {
    type: DataTypes.STRING,
    required: false,
  },
  // null when the look was created from wardrobe items (no photo):
  // a patchwork of the item pictures is displayed instead.
  mediaId: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  originalMediaId: {
    type: DataTypes.STRING,
    required: false,
  },
  // Computed (not stored): mediaIds of the items, for looks without photo
  itemMediaIds: {
    type: DataTypes.VIRTUAL,
  },
  category: {
    type: DataTypes.STRING,
    defaultValue: null,
  },
  season: {
    type: DataTypes.STRING,
    defaultValue: null,
  },
  items: {
    type: DataTypes.ARRAY(DataTypes.INTEGER),
    defaultValue: [],
  },
  active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  private: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    required: true,
  },
  favorite: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  // The user who created the look for its owner, out of the owner's items
  // (a look suggested by a visitor, and accepted). A plain id, not an
  // association: the looks are already associated with their owner.
  stylistId: {
    type: DataTypes.INTEGER,
    defaultValue: null,
  },
  // The note the stylist left the owner with the look. Private: only the
  // owner gets it.
  stylistNote: {
    type: DataTypes.TEXT,
    defaultValue: null,
  },
  likes: {
    // array of user id
    type: DataTypes.ARRAY(DataTypes.INTEGER),
    defaultValue: [],
  },
  dislikes: {
    // array of user id
    type: DataTypes.ARRAY(DataTypes.INTEGER),
    defaultValue: [],
  },
});

User.hasMany(Look);
Look.belongsTo(User);
