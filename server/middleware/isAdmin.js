// The admin is the user with id 1. Must run after the isAuth middleware.
export const ADMIN_USER_ID = 1;

export const isAdminRequest = (req) =>
  !!req.isAuth && Number(req.userId) === ADMIN_USER_ID;

export default (req, res, next) => {
  if (!req.isAuth) {
    return res.status(401).json({ error: "Unauthorized!" });
  }
  if (!isAdminRequest(req)) {
    return res.status(403).json({ error: "Forbidden!" });
  }
  next();
};
