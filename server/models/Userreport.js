import { sequelize, DataTypes } from "../lib/sequelizedb.js";

// A report sent by a user (reporter) about another user (reported)
export const Userreport = sequelize.sequelize.define("userreport", {
  id: {
    type: DataTypes.INTEGER,
    field: "id",
    autoIncrement: true,
    primaryKey: true,
  },
  reporterId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  reportedId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  // One of REPORT_REASONS (server/lib/reportReasons.js)
  reason: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  // Explanation written by the reporter
  details: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  // open | resolved | dismissed
  status: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "open",
  },
  // The reported content, when the report is about one rather than the
  // user: one of REPORT_ELEMENT_TYPES (server/lib/reportedElements.js)
  elementType: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  elementId: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  // Copy of its text when reported, kept if the content is deleted
  elementText: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  // When an admin deleted the reported content
  contentRemovedAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
});
