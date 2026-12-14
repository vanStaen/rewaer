import { addMissingColumns } from "./addMissingColumns.js";

const queryInterface = (tables) => ({
  describeTable: jest.fn(async (table) => tables[table]),
  addColumn: jest.fn(),
});

describe("addMissingColumns", () => {
  const COLUMNS = {
    inspirations: { originalMediaId: { type: "STRING", allowNull: true } },
  };

  it("adds the columns a table does not have", async () => {
    const qi = queryInterface({ inspirations: { id: {}, mediaId: {} } });
    expect(await addMissingColumns(qi, COLUMNS)).toEqual([
      "inspirations.originalMediaId",
    ]);
    expect(qi.addColumn).toHaveBeenCalledWith(
      "inspirations",
      "originalMediaId",
      COLUMNS.inspirations.originalMediaId,
    );
  });

  it("leaves the existing columns untouched", async () => {
    const qi = queryInterface({
      inspirations: { id: {}, originalMediaId: {} },
    });
    expect(await addMissingColumns(qi, COLUMNS)).toEqual([]);
    expect(qi.addColumn).not.toHaveBeenCalled();
  });
});
