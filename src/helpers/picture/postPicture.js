export const postPicture = async (file, bucket) => {
  const data = new FormData();
  data.append("file", file);
  data.append("bucket", bucket);
  const response = await fetch(process.env.API_URL + "/upload", {
    method: "POST",
    body: data,
  });
  return response.json();
};
