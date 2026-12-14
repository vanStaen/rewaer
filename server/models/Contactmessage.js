import { sequelize, DataTypes } from "../lib/sequelizedb.js";

// A message of the contact conversation with "rewaer": the team, answering
// from the admin page. A thread is either a logged-in user's (userId) or a
// visitor's (visitorEmail, answered by email), split in conversations.
export const Contactmessage = sequelize.sequelize.define("contactmessage", {
  id: {
    type: DataTypes.INTEGER,
    field: "id",
    autoIncrement: true,
    primaryKey: true,
  },
  // The user of the thread, or null for a visitor
  userId: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  visitorName: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  visitorEmail: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  text: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  // Written by the team (an answer), else by the user or visitor
  fromAdmin: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  },
  // Read by whom it was written to: the team, or the user for an answer
  read: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  },
  // The conversation of the message (see Contactconversation)
  conversationId: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  // Before the conversations: marked as resolved by the team. Only read to
  // split the older messages in conversations (attachContactConversations)
  resolved: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  },
});
