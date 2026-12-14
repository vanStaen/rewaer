import { getImageSearchUrl } from "./getImageSearchUrl";

describe("getImageSearchUrl", () => {
  it("builds a Google Lens link with the encoded picture URL", () => {
    expect(
      getImageSearchUrl("https://bucket.s3.aws.com/a_m?X-Amz-Signature=1&b=2"),
    ).toBe(
      "https://lens.google.com/uploadbyurl?url=https%3A%2F%2Fbucket.s3.aws.com%2Fa_m%3FX-Amz-Signature%3D1%26b%3D2",
    );
  });
});
