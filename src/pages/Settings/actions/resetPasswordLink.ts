import { notification } from "antd";
import i18n from "i18next";

import { postSendRecoverLink } from "@components/PasswordRecover/postSendRecoverLink.js";
import { userStore } from "@stores/userStore/userStore.js";

export async function resetPasswordLink(): Promise<void> {
  try {
    await postSendRecoverLink(userStore.email);
    notification.success({
      message: i18n.t("login.recoverEmailSent"),
      placement: "bottomRight",
    });
  } catch (error: any) {
    notification.warning({
      message: error.message,
      placement: "bottomRight",
    });
  }
}
