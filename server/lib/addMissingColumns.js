import { DataTypes } from "sequelize";

/** Columns added to existing tables after they were created */
export const ADDED_COLUMNS = {
  inspirations: {
    originalMediaId: { type: DataTypes.STRING, allowNull: true },
    items: { type: DataTypes.ARRAY(DataTypes.INTEGER), defaultValue: [] },
    looks: { type: DataTypes.ARRAY(DataTypes.INTEGER), defaultValue: [] },
    repostOfId: { type: DataTypes.INTEGER, allowNull: true },
    repostOfUserId: { type: DataTypes.INTEGER, allowNull: true },
    savedFromLookId: { type: DataTypes.INTEGER, allowNull: true },
    savedFromUserId: { type: DataTypes.INTEGER, allowNull: true },
  },
  contactmessages: {
    resolved: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    conversationId: { type: DataTypes.INTEGER, allowNull: true },
  },
  conversations: {
    archivedAt: { type: DataTypes.DATE, allowNull: true },
    archivedBy: { type: DataTypes.INTEGER, allowNull: true },
  },
  messages: {
    hiddenLinkPreviews: {
      type: DataTypes.ARRAY(DataTypes.TEXT),
      allowNull: false,
      defaultValue: [],
    },
  },
  users: {
    emojiUsage: { type: DataTypes.TEXT, allowNull: true, defaultValue: "{}" },
    archivedAt: { type: DataTypes.DATE, allowNull: true },
  },
  looks: {
    stylistId: { type: DataTypes.INTEGER, allowNull: true },
    stylistNote: { type: DataTypes.TEXT, allowNull: true },
  },
  suggestedlooks: {
    category: { type: DataTypes.STRING, allowNull: true },
    season: { type: DataTypes.STRING, allowNull: true },
    note: { type: DataTypes.TEXT, allowNull: true },
    hiddenByStylist: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
  },
  userreports: {
    elementType: { type: DataTypes.STRING, allowNull: true },
    elementId: { type: DataTypes.INTEGER, allowNull: true },
    elementText: { type: DataTypes.TEXT, allowNull: true },
    contentRemovedAt: { type: DataTypes.DATE, allowNull: true },
  },
};

/**
 * `sequelize.sync()` creates the missing tables, but does not add the
 * columns added to the models of existing tables: this adds them.
 * Idempotent: columns that already exist are left untouched. Returns the
 * added columns, as "table.column".
 */
export const addMissingColumns = async (
  queryInterface,
  addedColumns = ADDED_COLUMNS,
) => {
  const added = [];
  for (const [table, columns] of Object.entries(addedColumns)) {
    const existing = await queryInterface.describeTable(table);
    for (const [column, definition] of Object.entries(columns)) {
      if (!existing[column]) {
        await queryInterface.addColumn(table, column, definition);
        added.push(`${table}.${column}`);
      }
    }
  }
  return added;
};
