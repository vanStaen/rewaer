import React, { useCallback, useState } from "react";
import { notification } from "antd";
import { useTranslation } from "react-i18next";

import { ReportUserModal } from "@pages/Profile/ReportUser/ReportUserModal";
import { ReportedElement, postBlock } from "@helpers/moderationApi";
import { notifyError } from "@helpers/notifyError";
import { userStore } from "@stores/userStore/userStore.js";

/** A content to report, and who wrote it */
export interface ReportTarget {
  /** Left out when not known: the server finds the author of the content */
  userId?: number | string | null;
  userName: string;
  element: ReportedElement;
}

/**
 * Report of a content (a comment, a message, a look, ...): `openReport`
 * opens the report form, `reportModal` is to render once. The reporter can
 * block the author at the same time.
 */
export const useReportContent = () => {
  const { t } = useTranslation();
  const [target, setTarget] = useState<ReportTarget | null>(null);

  const openReport = useCallback((next: ReportTarget) => setTarget(next), []);

  const handleReported = async (alsoBlock: boolean) => {
    const reported = target;
    setTarget(null);
    if (!alsoBlock || !reported?.userId) return;
    try {
      await postBlock(Number(reported.userId));
      notification.success({
        message: t("report.blocked", { userName: reported.userName }),
        placement: "bottomRight",
      });
      await userStore.fetchBlockedUsers?.();
    } catch (error) {
      notifyError(error);
    }
  };

  const reportModal = target ? (
    <ReportUserModal
      open
      userId={target.userId ? Number(target.userId) : undefined}
      userName={target.userName}
      element={target.element}
      // Blocking at the same time needs the id of the author
      isBlocked={!target.userId}
      onClose={() => setTarget(null)}
      onReported={handleReported}
    />
  ) : null;

  return { openReport, reportModal };
};
