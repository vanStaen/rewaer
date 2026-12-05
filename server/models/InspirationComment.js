import { sequelize, DataTypes } from "../lib/sequelizedb.js";
import { User } from "./User.js";
import { Inspiration } from "./Inspiration.js";

/**
 * A comment on an inspiration, written by the owner of the moodboard or by
 * the visitor who sent the inspiration. Deleted with the inspiration.
 */
export const InspirationComment = sequelize.sequelize.define(
  "inspirationcomment",
  {
    id: {
      type: DataTypes.INTEGER,
      field: "id",
      autoIncrement: true,
      primaryKey: true,
    },
    text: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
  },
);

Inspiration.hasMany(InspirationComment, {
  as: "comments",
  foreignKey: { name: "inspirationId", allowNull: false },
  onDelete: "CASCADE",
});
InspirationComment.belongsTo(Inspiration, {
  foreignKey: { name: "inspirationId", allowNull: false },
  onDelete: "CASCADE",
});
InspirationComment.belongsTo(User, {
  as: "author",
  foreignKey: { name: "authorId", allowNull: false },
  onDelete: "CASCADE",
});
