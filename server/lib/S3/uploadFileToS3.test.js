/**
 * @jest-environment node
 */
const mockSend = jest.fn();
jest.mock("@aws-sdk/client-s3", () => ({
  S3Client: jest.fn(() => ({ send: mockSend })),
  PutObjectCommand: jest.fn((input) => input),
}));
jest.mock("../processImageSharp.js", () => ({
  stripImageMetadata: jest.fn(),
  resizeImageFromBuffer: jest.fn(),
  blurImage: jest.fn(),
}));

const {
  stripImageMetadata,
  resizeImageFromBuffer,
  blurImage,
} = require("../processImageSharp.js");
const { uploadFileToS3 } = require("./uploadFileToS3.js");

const file = { buffer: Buffer.from("picture") };

describe("uploadFileToS3", () => {
  let consoleErrorSpy;

  beforeEach(() => {
    jest.clearAllMocks();
    consoleErrorSpy = jest.spyOn(console, "error").mockImplementation();
    stripImageMetadata.mockResolvedValue({
      buffer: Buffer.from("stripped"),
      mimetype: "image/png",
    });
    resizeImageFromBuffer.mockResolvedValue(Buffer.from("resized"));
    blurImage.mockResolvedValue(Buffer.from("blurred"));
    mockSend.mockResolvedValue({});
  });

  afterEach(() => consoleErrorSpy.mockRestore());

  it("stores the original and its versions and returns its path", async () => {
    const path = await uploadFileToS3(file, "items", 9);
    expect(path).toMatch(/^9\/[0-9a-f-]{36}$/);
    expect(mockSend).toHaveBeenCalledTimes(4);
  });

  it("throws unsupportedFormat when the picture cannot be read", async () => {
    stripImageMetadata.mockRejectedValue(
      new Error("Input buffer contains unsupported image format"),
    );
    await expect(uploadFileToS3(file, "items", 9)).rejects.toMatchObject({
      status: 415,
      code: "unsupportedFormat",
    });
    expect(mockSend).not.toHaveBeenCalled();
  });

  it("throws storageFailed when S3 refuses the picture", async () => {
    mockSend.mockRejectedValue(new Error("AccessDenied"));
    await expect(uploadFileToS3(file, "items", 9)).rejects.toMatchObject({
      status: 503,
      code: "storageFailed",
    });
  });

  it("throws storageFailed when the resized versions cannot be made", async () => {
    resizeImageFromBuffer.mockResolvedValue(undefined);
    await expect(uploadFileToS3(file, "items", 9)).rejects.toMatchObject({
      code: "storageFailed",
    });
    expect(blurImage).not.toHaveBeenCalled();
  });

  it("throws invalidBucket for an unknown bucket", async () => {
    await expect(uploadFileToS3(file, "backups", 9)).rejects.toMatchObject({
      status: 400,
      code: "invalidBucket",
    });
    expect(stripImageMetadata).not.toHaveBeenCalled();
  });
});
