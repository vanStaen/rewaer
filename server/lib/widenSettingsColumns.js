import { DataTypes } from "sequelize";

/** Columns holding the JSON of the user settings */
export const SETTINGS_COLUMNS = ["emailSettings", "profilSettings"];

/**
 * The settings columns used to be VARCHAR(255), which the settings JSON
 * outgrows (e.g. with the quick edit extra fields), making the update fail.
 * `sequelize.sync()` does not change existing columns, so this widens them to
 * TEXT. Idempotent: columns that already are TEXT are left untouched.
 */
export const widenSettingsColumns = async (queryInterface, tableName) => {
  const columns = await queryInterface.describeTable(tableName);
  const widened = [];
  for (const column of SETTINGS_COLUMNS) {
    const type = columns[column]?.type;
    if (type && type.toUpperCase() !== "TEXT") {
      await queryInterface.changeColumn(tableName, column, {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: "{}",
      });
      widened.push(column);
    }
  }
  return widened;
};
