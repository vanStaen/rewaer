import isAdmin, { isAdminRequest } from "./isAdmin.js";

const response = () => {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
};

describe("isAdmin middleware", () => {
  it("rejects unauthenticated requests with a 401", () => {
    const res = response();
    const next = jest.fn();
    isAdmin({ isAuth: false }, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("rejects other users with a 403", () => {
    const res = response();
    const next = jest.fn();
    isAdmin({ isAuth: true, userId: 2 }, res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it.each([1, "1"])("lets the user 1 through (id %p)", (userId) => {
    const res = response();
    const next = jest.fn();
    isAdmin({ isAuth: true, userId }, res, next);
    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it("needs the request to be authenticated", () => {
    expect(isAdminRequest({ isAuth: false, userId: 1 })).toBe(false);
  });
});
