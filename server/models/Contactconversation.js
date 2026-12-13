import { sequelize, DataTypes } from "../lib/sequelizedb.js";

// A conversation with "rewaer" (the team), like the conversations between
// users: of a logged-in user (userId) or of a visitor (visitorEmail). The
// team can mark it as resolved: it stays readable, but nobody writes in it
// anymore. Writing again starts a new conversation, so a user or a visitor
// has at most one conversation that is not resolved.
export const Contactconversation = sequelize.sequelize.define(
  "contactconversation",
  {
    id: {
      type: DataTypes.INTEGER,
      field: "id",
      autoIncrement: true,
      primaryKey: true,
    },
    // The user of the conversation, or null for a visitor
    userId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    // The visitor of the conversation (answered by email), or null
    visitorEmail: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    // When the team marked it as resolved, null while it is open
    resolvedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
);
