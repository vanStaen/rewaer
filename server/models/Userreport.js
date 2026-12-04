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
});
