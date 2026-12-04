// Refuses requests of visitors that are not logged in. Must run after the
// isAuth middleware.
export default (req, res, next) => {
  if (!req.isAuth) {
    return res.status(401).json({ error: "Unauthorized!" });
  }
  next();
};
