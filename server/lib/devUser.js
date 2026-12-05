import fs from "fs";
import os from "os";
import path from "path";

// The user that local requests are authenticated as, when the dev auth
// bypass is on (see server/middleware/isAuth.js). It can be changed from the
// "Dev" tab of the admin page, and is kept in a temp file so that it survives
// the restarts of nodemon.
export const DEFAULT_DEV_USER_ID = "1";

export const DEV_USER_FILE = path.join(os.tmpdir(), "rewaer-dev-user.json");

const isValidId = (id) => /^[1-9]\d*$/.test(String(id));

const readStoredId = () => {
  try {
    const { userId } = JSON.parse(fs.readFileSync(DEV_USER_FILE, "utf8"));
    return isValidId(userId) ? String(userId) : null;
  } catch {
    return null;
  }
};

let devUserId = null;

export const getDevUserId = () => {
  if (devUserId === null) {
    devUserId = readStoredId() ?? DEFAULT_DEV_USER_ID;
  }
  return devUserId;
};

export const setDevUserId = (userId) => {
  if (!isValidId(userId)) {
    throw new Error(`Invalid user id: ${userId}`);
  }
  devUserId = String(userId);
  try {
    fs.writeFileSync(DEV_USER_FILE, JSON.stringify({ userId: devUserId }));
  } catch (err) {
    console.error("Could not save the dev user:", err);
  }
  return devUserId;
};

// For the tests
export const resetDevUserId = () => {
  devUserId = null;
};
