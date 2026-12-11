import { sequelize, DataTypes } from "../lib/sequelizedb.js";

// A conversation between two users (userOneId < userTwoId).
// Between users who are not friends, the first message is a request: the
// conversation stays "pending" until the recipient accepts it. Once
// "accepted", it stays open even if the users are not friends anymore.
// Either user can archive it: it stays readable, but nobody can write in it
// anymore. Writing again starts a new conversation, so a pair of users has
// at most one conversation that is not archived.
export const Conversation = sequelize.sequelize.define("conversation", {
  id: {
    type: DataTypes.INTEGER,
    field: "id",
    autoIncrement: true,
    primaryKey: true,
  },
  userOneId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  userTwoId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  // Who wrote first (the one asking to talk, while pending)
  requesterId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  status: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "pending",
  },
  // When it was archived, null while it is open
  archivedAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  // Who archived it
  archivedBy: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
});
