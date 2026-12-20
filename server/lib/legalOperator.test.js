import { LEGAL_OPERATOR as SERVER_OPERATOR } from "./legalOperator.js";
import { LEGAL_OPERATOR } from "../../src/lib/data/legal";

describe("LEGAL_OPERATOR", () => {
  it("is the same in the emails as in the Impressum", () => {
    const { name, street, city, country, email } = LEGAL_OPERATOR;
    expect(SERVER_OPERATOR).toEqual({ name, street, city, country, email });
  });
});
