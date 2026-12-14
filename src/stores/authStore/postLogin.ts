import { fetchJson } from "@helpers/api";
import { getTokenStore, isTokenMode } from "@helpers/tokenStore";

export interface LoginResult {
  success?: boolean;
  error?: string;
}

interface LoginResponse extends LoginResult {
  accessToken?: string;
  refreshToken?: string;
}

/**
 * Logs in. On the web the server sets the session cookie; in the native app
 * (token mode) it returns tokens instead, which are kept in the token store
 * and never handed to the caller.
 */
export const postLogin = async (
  email: string | null,
  username: string | null,
  password: string,
  remind: boolean,
): Promise<LoginResult | null> => {
  const tokenAuth = isTokenMode();
  const data = await fetchJson<LoginResponse>(`/auth/login/`, "POST", {
    email,
    username,
    password,
    remind,
    ...(tokenAuth && { tokenAuth: true }),
  });
  if (!data) {
    return null;
  }
  if (tokenAuth && data.success) {
    if (!data.accessToken || !data.refreshToken) {
      return { success: false };
    }
    await getTokenStore().set({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
    });
  }
  return { success: data.success, error: data.error };
};
