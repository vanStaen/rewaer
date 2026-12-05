import { widenSettingsColumns } from "./widenSettingsColumns.js";

const makeQueryInterface = (columns) => ({
  describeTable: jest.fn(() => Promise.resolve(columns)),
  changeColumn: jest.fn(() => Promise.resolve()),
});

describe("widenSettingsColumns", () => {
  it("widens the VARCHAR settings columns to TEXT", async () => {
    const queryInterface = makeQueryInterface({
      emailSettings: { type: "CHARACTER VARYING(255)" },
      profilSettings: { type: "CHARACTER VARYING(255)" },
      userName: { type: "CHARACTER VARYING(255)" },
    });
    const widened = await widenSettingsColumns(queryInterface, "users");

    expect(widened).toEqual(["emailSettings", "profilSettings"]);
    expect(queryInterface.changeColumn).toHaveBeenCalledTimes(2);
    expect(queryInterface.changeColumn).toHaveBeenCalledWith(
      "users",
      "profilSettings",
      expect.objectContaining({ allowNull: true, defaultValue: "{}" }),
    );
  });

  it("leaves TEXT columns untouched", async () => {
    const queryInterface = makeQueryInterface({
      emailSettings: { type: "TEXT" },
      profilSettings: { type: "text" },
    });
    expect(await widenSettingsColumns(queryInterface, "users")).toEqual([]);
    expect(queryInterface.changeColumn).not.toHaveBeenCalled();
  });
});
