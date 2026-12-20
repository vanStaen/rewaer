import path from "path";
import express from "express";
import cors from "cors";
import { fileURLToPath } from "url";

import db from "./models/index.js";
import { User } from "./models/User.js";
import { widenSettingsColumns } from "./lib/widenSettingsColumns.js";
import { addMissingColumns } from "./lib/addMissingColumns.js";
import { addMissingIndexes } from "./lib/addMissingIndexes.js";
import { attachContactConversations } from "./lib/attachContactConversations.js";
import { scheduleArchivedAccountsPurge } from "./lib/purgeArchivedAccounts.js";
import { scheduleAutoBackup } from "./lib/autoBackup.js";
import { Contactmessage } from "./models/Contactmessage.js";
import { Contactconversation } from "./models/Contactconversation.js";
import isAuth, { rejectInvalidBearer } from "./middleware/isAuth.js";
import cookieSession from "./middleware/cookieSession.js";
import redirectTraffic from "./middleware/redirectTraffic.js";
import maintenanceGuard from "./middleware/maintenanceGuard.js";
import { getSpaStatus } from "./lib/spaStatus.js";
import { corsOptionsFor } from "./lib/corsOptions.js";

import { router as AuthRouter } from "./api/controller/authController.js";
import { router as UserRouter } from "./api/controller/userController.js";
import { router as ItemRouter } from "./api/controller/itemController.js";
import { router as LookRouter } from "./api/controller/lookController.js";
import { router as InspirationRouter } from "./api/controller/inspirationController.js";
import { router as MailRouter } from "./api/controller/mailController.js";
import { router as UploadRouter } from "./api/controller/uploadController.js";
import { router as PictureRouter } from "./api/controller/pictureController.js";
import { router as SocialRouter } from "./api/controller/socialController.js";
import { router as NotificationRouter } from "./api/controller/notificationController.js";
import { router as SearchRouter } from "./api/controller/searchController.js";
import { router as MessageRouter } from "./api/controller/messageController.js";
import { router as ContactRouter } from "./api/controller/contactController.js";
import { router as AdminRouter } from "./api/controller/adminController.js";
import { router as DevRouter } from "./api/controller/devController.js";
import { router as HealthcheckRouter } from "./api/healthcheck.js";
import { router as MaintenanceRouter } from "./api/controller/maintenanceController.js";
import { router as EmailPreferencesRouter } from "./api/controller/emailPreferencesController.js";

import "./lib/loadEnv.js";

const PORT = process.env.PORT || 5001;

// Init Express
const app = express();

// Redirect trafic to root and https
app.set("trust proxy", true);
app.use(redirectTraffic);

// Body Parser Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Session Cookie Middleware
app.use(cookieSession);

// Authorization Middleware
app.use(isAuth);

// Allow cross origin request
app.use(function (req, res, next) {
  cors(corsOptionsFor(req))(req, res, next);
});

// Token mode: an invalid Bearer token is answered with a 401 (with the CORS
// headers, so that the native app can read it)
app.use(rejectInvalidBearer);

// Offline for maintenance: the API of the app answers 503 to everybody but
// the admin. Logging in (/auth), the admin API and the status stay open.
app.use(
  [
    "/user",
    "/item",
    "/look",
    "/inspiration",
    "/mail",
    "/upload",
    "/picture",
    "/social",
    "/notification",
    "/search",
    "/message",
  ],
  maintenanceGuard,
);

// Router to API endpoints
app.use("/auth", AuthRouter);
app.use("/user", UserRouter);
app.use("/item", ItemRouter);
app.use("/look", LookRouter);
// (not /moodboard: that is the path of the Moodboard page)
app.use("/inspiration", InspirationRouter);
app.use("/mail", MailRouter);
app.use("/upload", UploadRouter);
app.use("/picture", PictureRouter);
app.use("/social", SocialRouter);
app.use("/notification", NotificationRouter);
app.use("/search", SearchRouter);
app.use("/message", MessageRouter);
app.use("/contactmessage", ContactRouter);
app.use("/admin", AdminRouter);
// Development only: choose the user local requests are authenticated as
app.use("/dev", DevRouter);
app.use("/healthcheck", HealthcheckRouter);
app.use("/maintenance", MaintenanceRouter);
// No login: the link in the emails (the page is /email-preferences/:token)
app.use("/emailpreferences", EmailPreferencesRouter);

// Start DB
db.sequelize
  .sync()
  .then(() =>
    widenSettingsColumns(
      User.sequelize.getQueryInterface(),
      User.getTableName(),
    ),
  )
  .then((widened) => {
    if (widened.length) {
      console.log(`Widened user settings columns to TEXT: ${widened}`);
    }
    return addMissingColumns(User.sequelize.getQueryInterface());
  })
  .then((added) => {
    if (added.length) {
      console.log(`Added missing columns: ${added}`);
    }
    return addMissingIndexes(User.sequelize.getQueryInterface());
  })
  .then((added) => {
    if (added.length) {
      console.log(`Added missing indexes: ${added}`);
    }
    return attachContactConversations(Contactmessage, Contactconversation);
  })
  .then((created) => {
    if (created) {
      console.log(`Put contact messages in ${created} conversations`);
    }
    // Once the archivedAt column exists
    scheduleArchivedAccountsPurge();
    // Once the tables exist
    scheduleAutoBackup();
  })
  .catch((error) => console.error("Database setup failed:", error));

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Set up for React
app.use(express.static(path.join(__dirname, "../build")));
app.get("*", (req, res) => {
  // The app renders its 404 page, the status tells it to crawlers too
  res.status(getSpaStatus(req.path));
  res.sendFile(path.join(__dirname, "../build", "index.html"));
});

// Listen on a port
app.listen(PORT, () => console.log(`Server started on port ${PORT}`));
