import fs from "fs";

const deleteLocalFile = async (fileName) => {
  const root = "./public/uploads/";
  const path = root + fileName;

  try {
    fs.unlinkSync(path);
  } catch (err) {
    console.error("error", err);
  }
};

export default deleteLocalFile;
