import { sequelize, DataTypes } from "../lib/sequelizedb.js";

// A conversation between two users (userOneId < userTwoId).
// Between users who are not friends, the first message is a request: the
// conversation stays "pending" until the recipient accepts it. Once
// "accepted", it stays open even if the users are not friends anymore.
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
});
