import { notification } from "antd";

import { graphqlRequest } from "@helpers/api";

/** Partially updates the logged-in user: only the given fields are changed. */
export async function updateUser(
  userInput: Record<string, unknown>,
): Promise<boolean> {
  try {
    await graphqlRequest(
      `mutation ($userInput: UserInputData!) {
        updateUser(userInput: $userInput) { id }
      }`,
      { userInput },
    );
  } catch (err) {
    notification.error({
      message: `Unauthenticated!`,
      placement: "bottomRight",
    });
    throw err;
  }
  return true;
}

export const updateSettings = (emailSettings: any, profilSettings: any) =>
  updateUser({
    emailSettings: JSON.stringify(emailSettings),
    profilSettings: JSON.stringify(profilSettings),
  });

export const updateLanguage = (language: string) => updateUser({ language });

export const updateGender = (gender: number) => updateUser({ gender });

export const archiveAccount = (archived: boolean) => updateUser({ archived });

export const updateAvatar = (avatar: string) => updateUser({ avatar });

export const updateUserName = (userName: string, usernameChange: number) =>
  updateUser({ userName, usernameChange });
