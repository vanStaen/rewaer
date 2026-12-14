import { sequelize, DataTypes } from "../lib/sequelizedb.js";
import { User } from "./User.js";

/**
 * A look a visitor (the stylist) put together for another user (`userId`),
 * out of the items of that user. It waits for the user to validate it
 * (status "pending"): accepted, it becomes one of their looks (`lookId`);
 * declined, it stays with the stylist only, as declined.
 */
export const Suggestedlook = sequelize.sequelize.define("suggestedlook", {
  id: {
    type: DataTypes.INTEGER,
    field: "id",
    autoIncrement: true,
    primaryKey: true,
  },
  title: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  // Category and season codes, as for the looks
  category: {
    type: DataTypes.STRING,
    defaultValue: null,
  },
  season: {
    type: DataTypes.STRING,
    defaultValue: null,
  },
  // A note of the stylist for the user
  note: {
    type: DataTypes.TEXT,
    defaultValue: null,
  },
  // Ids of the items of the user the look is made of, in order
  items: {
    type: DataTypes.ARRAY(DataTypes.INTEGER),
    defaultValue: [],
  },
  // "pending" (waiting for moderation), "accepted" or "declined"
  status: {
    type: DataTypes.STRING,
    defaultValue: "pending",
    allowNull: false,
  },
  // The look created when the user accepted it
  lookId: {
    type: DataTypes.INTEGER,
    defaultValue: null,
  },
  // Once accepted, the stylist hid it from the looks they sent
  hiddenByStylist: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    allowNull: false,
  },
});

User.hasMany(Suggestedlook, { foreignKey: "userId", onDelete: "CASCADE" });
Suggestedlook.belongsTo(User, {
  foreignKey: { name: "userId", allowNull: false },
  onDelete: "CASCADE",
});
Suggestedlook.belongsTo(User, {
  as: "stylist",
  foreignKey: { name: "stylistId", allowNull: false },
  onDelete: "CASCADE",
});
