import { sequelize, DataTypes } from "../lib/sequelizedb.js";

// A user (blocker) who blocked another user (blocked)
export const Usersblock = sequelize.sequelize.define("usersblock", {
  id: {
    type: DataTypes.INTEGER,
    field: "id",
    autoIncrement: true,
    primaryKey: true,
  },
  blockerId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  blockedId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
});
