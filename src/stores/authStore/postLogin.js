import { fetchJson } from "@helpers/api";

export const postLogin = (email, username, password, remind) =>
  fetchJson(`/auth/login/`, "POST", { email, username, password, remind });
