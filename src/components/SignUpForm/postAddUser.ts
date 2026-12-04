import { apiJson } from "@helpers/api";

/**
 * Signs up a new user. Throws an ApiError with the message of the server
 * (e.g. email already used) when the account cannot be created.
 */
export const postAddUser = (
  firstName: string,
  lastName: string,
  userName: string,
  email: string,
  password: string,
  language: string,
  honeypot: string,
): Promise<{ id: string }> =>
  apiJson<{ id: string }>("/user", "POST", {
    firstName,
    lastName,
    userName,
    email,
    password,
    language,
    honeypot,
  });
