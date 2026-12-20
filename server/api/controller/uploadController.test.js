/**
 * @jest-environment node
 */
import express from "express";

jest.mock("../../lib/S3/uploadFileToS3.js", () => ({
  uploadFileToS3: jest.fn(async () => "9/new"),
}));
jest.mock("../../lib/S3/deleteFileFromS3.js", () => ({
  deleteFileFromS3: jest.fn(async () => true),
}));
jest.mock("../../lib/S3/getUrlFromS3.js", () => ({
  getUrlFromS3: jest.fn(async (path) => `https://s3.test/${path}?sig=1`),
}));
jest.mock("../../lib/pictureAccess.js", () => ({
  ...jest.requireActual("../../lib/pictureAccess.js"),
  canGetPicture: jest.fn(),
}));
// pictureAccess.js loads the models: never the database here
jest.mock("../../models/Item.js", () => ({ Item: {} }));
jest.mock("../../models/Look.js", () => ({ Look: {} }));
jest.mock("../../models/Inspiration.js", () => ({ Inspiration: {} }));
jest.mock("../../models/User.js", () => ({ User: {} }));
jest.mock("../../models/Usersfriend.js", () => ({ Usersfriend: {} }));
jest.mock("../../api/service/moderationService.js", () => ({
  moderationService: {},
}));

const { canGetPicture } = require("../../lib/pictureAccess.js");
const { HttpError } = require("../../lib/httpError.js");
const { uploadFileToS3 } = require("../../lib/S3/uploadFileToS3.js");
const { deleteFileFromS3 } = require("../../lib/S3/deleteFileFromS3.js");
const { router } = require("./uploadController.js");

// A user id in the x-user header stands for a logged-in user (isAuth)
const startApp = () => {
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => {
    req.isAuth = !!req.headers["x-user"];
    req.userId = req.isAuth ? Number(req.headers["x-user"]) : undefined;
    next();
  });
  app.use("/upload", router);
  return new Promise((resolve) => {
    const server = app.listen(0, "127.0.0.1", () => resolve(server));
  });
};

let server;
let baseUrl;

const call = (method, path, body, userId) =>
  fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(userId ? { "x-user": String(userId) } : {}),
    },
    body: body && JSON.stringify(body),
  });

beforeAll(async () => {
  server = await startApp();
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

afterAll(() => new Promise((resolve) => server.close(resolve)));

beforeEach(() => jest.clearAllMocks());

describe("POST /upload/url", () => {
  it("gives a visitor the link to a picture they may see", async () => {
    canGetPicture.mockResolvedValue(true);
    const res = await call("POST", "/upload/url", {
      path: "7/abc_m",
      bucket: "items",
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      url: "https://s3.test/7/abc_m?sig=1",
    });
    expect(canGetPicture).toHaveBeenCalledWith("7/abc_m", undefined);
  });

  it("answers not found for a picture the user may not see", async () => {
    canGetPicture.mockResolvedValue(false);
    const res = await call(
      "POST",
      "/upload/url",
      { path: "7/abc", bucket: "items" },
      9,
    );
    expect(res.status).toBe(404);
    expect(canGetPicture).toHaveBeenCalledWith("7/abc", 9);
  });

  it("refuses an unknown bucket", async () => {
    const res = await call("POST", "/upload/url", {
      path: "7/abc",
      bucket: "cvs-database-backups",
    });
    expect(res.status).toBe(400);
    expect(canGetPicture).not.toHaveBeenCalled();
  });
});

describe("POST /upload", () => {
  it("refuses visitors before storing anything", async () => {
    const form = new FormData();
    form.append("bucket", "items");
    form.append("file", new Blob(["x"], { type: "image/png" }), "a.png");
    const res = await fetch(`${baseUrl}/upload`, {
      method: "POST",
      body: form,
    });
    expect(res.status).toBe(401);
    expect(uploadFileToS3).not.toHaveBeenCalled();
  });

  const upload = (form) =>
    fetch(`${baseUrl}/upload`, {
      method: "POST",
      headers: { "x-user": "9" },
      body: form,
    });

  const pictureForm = (bytes = 1) => {
    const form = new FormData();
    form.append("bucket", "items");
    form.append(
      "file",
      new Blob([new Uint8Array(bytes)], { type: "image/png" }),
      "a.png",
    );
    return form;
  };

  it("stores the picture and answers its path", async () => {
    const res = await upload(pictureForm());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ path: "9/new" });
    expect(uploadFileToS3).toHaveBeenCalledWith(
      expect.objectContaining({ originalname: "a.png" }),
      "items",
      9,
    );
  });

  it("tells a picture larger than 10 MB apart, as JSON", async () => {
    const res = await upload(pictureForm(10 * 1024 * 1024 + 1));
    expect(res.status).toBe(413);
    expect(await res.json()).toEqual({
      error: "The picture is larger than 10 MB",
      code: "fileTooLarge",
    });
    expect(uploadFileToS3).not.toHaveBeenCalled();
  });

  it("tells a request without a picture apart", async () => {
    const form = new FormData();
    form.append("bucket", "items");
    const res = await upload(form);
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ code: "noFile" });
    expect(uploadFileToS3).not.toHaveBeenCalled();
  });

  it("answers with the reason the storage gave", async () => {
    uploadFileToS3.mockRejectedValueOnce(
      new HttpError(
        415,
        "This file could not be read as a picture",
        "unsupportedFormat",
      ),
    );
    const res = await upload(pictureForm());
    expect(res.status).toBe(415);
    expect(await res.json()).toEqual({
      error: "This file could not be read as a picture",
      code: "unsupportedFormat",
    });
  });

  it("hides the details of a storage failure but keeps its code", async () => {
    uploadFileToS3.mockRejectedValueOnce(
      new HttpError(503, "S3 secret details", "storageFailed"),
    );
    const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation();
    const res = await upload(pictureForm());
    consoleErrorSpy.mockRestore();
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({
      error: "Server error",
      code: "storageFailed",
    });
  });
});

describe("DELETE /upload", () => {
  it("deletes a picture the user uploaded", async () => {
    const res = await call(
      "DELETE",
      "/upload",
      { path: "9/abc", bucket: "looks" },
      9,
    );
    expect(res.status).toBe(204);
    expect(deleteFileFromS3).toHaveBeenCalledWith("9/abc", "looks");
  });

  it("refuses the pictures of other users", async () => {
    const res = await call(
      "DELETE",
      "/upload",
      { path: "7/abc", bucket: "items" },
      9,
    );
    expect(res.status).toBe(403);
    expect(deleteFileFromS3).not.toHaveBeenCalled();
  });

  it("refuses visitors", async () => {
    const res = await call("DELETE", "/upload", {
      path: "7/abc",
      bucket: "items",
    });
    expect(res.status).toBe(401);
  });
});
