/** The IP of a request (behind the Heroku router: X-Forwarded-For) */
export const clientIp = (req) => {
  const forwarded = req.headers?.["x-forwarded-for"];
  const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded) || req.ip;
  return ip ? String(ip).split(",")[0].trim() : "unknown";
};
