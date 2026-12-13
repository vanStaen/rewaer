import { sequelize, DataTypes } from "../lib/sequelizedb.js";

// A phone of a user that gets push notifications: the token Apple (APNs)
// gave the app on that phone. One user can have several phones, and a token
// belongs to the user last logged in on the phone.
export const Devicetoken = sequelize.sequelize.define(
  "devicetoken",
  {
    id: {
      type: DataTypes.INTEGER,
      field: "id",
      autoIncrement: true,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    token: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    // Only "ios" for now
    platform: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "ios",
    },
  },
  {
    indexes: [{ fields: ["userId"] }],
  },
);
