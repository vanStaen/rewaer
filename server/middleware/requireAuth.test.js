import requireAuth from "./requireAuth.js";

const res = () => {
  const r = {};
  r.status = jest.fn(() => r);
  r.json = jest.fn(() => r);
  return r;
};

describe("requireAuth", () => {
  it("lets logged in users through", () => {
    const next = jest.fn();
    requireAuth({ isAuth: true, userId: 1 }, res(), next);
    expect(next).toHaveBeenCalled();
  });

  it("answers 401 to visitors", () => {
    const next = jest.fn();
    const response = res();
    requireAuth({ isAuth: false }, response, next);
    expect(next).not.toHaveBeenCalled();
    expect(response.status).toHaveBeenCalledWith(401);
    expect(response.json).toHaveBeenCalledWith({ error: "Unauthorized!" });
  });
});
