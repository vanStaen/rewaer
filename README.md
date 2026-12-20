# REWAER

## INSTALL/RUN LOCALLY

Node.js (incl `npm`) will be needed. [https://nodejs.org/en/download/]

Run `npm install` to fetch and install all dependencies listed in the `package.json` file.

- Use `npm run dev` to start the frontend (webpack dev server, port 3003) and the backend (nodemon, port 5001) together, with `DEV_AUTH_BYPASS` on.
- `npm run dev:frontend` and `npm run dev:backend` start them one at a time. To test the real login (session cookie), start the backend without the bypass: `NODE_ENV=development node server/index.js`.
- Open the app on http://localhost:3003/ only: the dev server forwards the API requests to the backend (`devProxy.cjs`), so the page and the API share one origin, as in production.

Use Node 22 (pinned in `.nvmrc`): run `nvm use` in the project folder before `npm i`.

### Builds

- `npm run build` builds the web app into `build/`, served by the Express server at the site root.
- `npm run build:native` builds the bundle for the native iOS app (Capacitor, served from `capacitor://localhost`) into `build-native/` (git-ignored). It calls the production API (`https://rewaer.com`), loads its files relative to `index.html` and sets `process.env.NATIVE`, so web-only features (such as the "Download App" button) are hidden. To try it in a browser from a sub-path: `mkdir -p /tmp/www && rm -rf /tmp/www/app && cp -r build-native /tmp/www/app && npx http-server /tmp/www -p 8080`, then open http://localhost:8080/app/index.html.

### iOS app (Capacitor)

The iOS app wraps the native bundle with [Capacitor](https://capacitorjs.com) 8 (which runs on Node 22). The Xcode project lives in `ios/` and is committed; the web files copied into it (`ios/App/App/public`) are not. The configuration is in `capacitor.config.ts` (app ID `com.rewaer.app`, `webDir: "build-native"`).

- `npm run ios:sync` builds `build-native/` and copies it, with the plugins, into `ios/` (`cap sync ios`). Run it after every change to the web code or to the Capacitor packages.
- `npm run ios:open` opens the project in Xcode (macOS only). Run the app from there in a simulator or on a device. Native dependencies come from Swift Package Manager, so there is no `pod install`.

Building, signing and uploading the app needs a Mac with Xcode and an Apple Developer account. The website is not affected: Heroku still serves `build/` from `npm run build`.

#### Push notifications

The app asks for permission once the user is logged in and sends its device token to `POST /notification/device` (forgotten again on logout). The server pushes new messages and the notifications addressed to the user (friend requests, followers, likes, shares, inspirations, looks made for them) straight to Apple (APNs, `server/lib/apns.js`); news of friends and dislikes stay in the bell only. Without the variables below nothing is pushed.

- `APNS_KEY`: the content of the APNs auth key (`.p8`) from the Apple Developer account, on one line with `\n` for the line breaks
- `APNS_KEY_ID`: the ID of that key
- `APNS_TEAM_ID`: the Team ID of the Apple Developer account
- `APNS_BUNDLE_ID` (optional): defaults to `com.rewaer.app`

The same key works for builds run from Xcode (sandbox) and TestFlight / App Store builds (production): the server tries the sandbox when production refuses a token. Test on a real iPhone: the simulator only gets pushes on some Mac and Xcode setups.

## ACCESS/DEPLOY

The app can be accessed (after being started) on http://localhost:3003/ locally.

You can access the deployed version under: https://rewaer.com/

### Debug

To access Heroku's log, run `heroku logs --tail` in the terminal.
The logs saved by the index.js page can be seen at https://rewaer.herokuapp.com/log

### How to deploy

To upload to Heroku, use the CLI tool. To install it: `brew tap heroku/brew && brew install heroku` in the terminal. You can check you have it using `heroku --version`. You will need Git too (`git --version`).

For existing repositories, simply add the Heroku remote to git with `heroku git:remote -a rewaer`.

Use `heroku login` to log in to your account. Then `git push heroku master` to deploy the app. `heroku open` to open the app in your browser.

Use the custom script `npm run deploy` to run all of the above commands at once.

#### Heroku CLI slow?

Delete the .netrc file in the home folder (and maybe restart your IDE).
`cmd+shift+.` to show hidden files on Mac.

## IMAGES

### Upload

The object files are saved in AWS S3 buckets. The library `multer` is used to upload those.
Each file is saved in a folder named after the id of the user who uploaded it (`<userId>/<uuid>`).

| Bucket      | Environment variable  | Content                                                   |
| ----------- | --------------------- | --------------------------------------------------------- |
| `items`     | `S3_BUCKET_ITEMS`     | Item pictures                                             |
| `looks`     | `S3_BUCKET_LOOKS`     | Look pictures                                             |
| `users`     | `S3_BUCKET_USERS`     | Avatars                                                   |
| `moodboard` | `S3_BUCKET_MOODBOARD` | Inspiration pictures (default: `rewaer-moodboard-bucket`) |

### Manipulation

To generate the image's thumbnail, the library _JIMP_ ("JavaScript Image Manipulation Program") is being used. It can also be used to crop, rotate, flip and mirror images. See documentation for more: https://www.npmjs.com/package/jimp.

## DATABASE BACKUPS

In the admin page, under **Danger zone > Database backups**:

- **Back up the database now** saves every table of the database in one JSON file, in the `rewaer` folder of the S3 bucket `cvs-database-backups` (`rewaer/<date>T<time>Z.json`, in UTC). Every backup is kept, as a history.
- **Restore the backup** replaces all the content of the database with the chosen backup, in a single transaction (nothing changes if it fails). The current content is saved first, in a backup of its own (`..._before-restore.json`).
- **Automatic backup**: the server checks once a day (and at each start) that the newest backup is less than 3 months old, and makes a new one if not, or if there is no backup yet.
- **Delete** deletes the chosen backup from S3, for good, after a confirmation.

The AWS user of `AWS_ACCESS_KEY` needs `s3:ListBucket`, `s3:GetObject`, `s3:PutObject` and `s3:DeleteObject` on that bucket. Optional: `S3_BUCKET_BACKUPS` (another bucket) and `S3_BACKUP_REGION` (default `eu-central-1`).

## Email

### Email API : SendGrid

Mails are sent via the SendGrid API. To integrate the API into node, the package `@sendgrid/mail` is used. See its use in the Mail Service (API/Service). More in the documentation under https://app.sendgrid.com/

Some details about the pricing and availability of Sendgrid: https://elements.heroku.com/addons/sendgrid (free up to 12,000 emails per month).

Track email sent: https://app.sendgrid.com/email_activity
