import { sequelize, DataTypes } from "../lib/sequelizedb.js";

// An email template customized by the admin. Templates that were never
// customized are not stored: their defaults (server/lib/emailTemplates.js)
// are used.
export const Emailtemplate = sequelize.sequelize.define("emailtemplate", {
  key: {
    type: DataTypes.STRING,
    primaryKey: true,
  },
  subject: {
    type: DataTypes.TEXT,
    allowNull: false,
    defaultValue: "",
  },
  body: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
});
