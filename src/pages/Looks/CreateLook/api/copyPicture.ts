/**
 * Copies a picture from one bucket to another (server side) and returns
 * the path of the copy. Used to turn an item photo into a look cover.
 */
export async function copyPicture(
  path: string,
  fromBucket: "items" | "looks",
  toBucket: "items" | "looks",
): Promise<string> {
  const response = await fetch(process.env.API_URL + `/picture/copy`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ path, fromBucket, toBucket }),
  });
  if (response.status !== 200 && response.status !== 201) {
    throw new Error("Picture could not be copied");
  }
  const data = await response.json();
  return data.newPath;
}
