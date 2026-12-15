import React, { useEffect, useState } from "react";
import { Checkbox, Input, Modal, Select, notification } from "antd";
import { useTranslation } from "react-i18next";

import { ReportedElement, postReport } from "@helpers/moderationApi";
import {
  REPORT_DETAILS_MAX_LENGTH,
  REPORT_DETAILS_MIN_LENGTH,
  REPORT_REASONS,
  ReportReason,
} from "./reportReasons";

import "./ReportUserModal.less";

interface ReportUserModalProps {
  open: boolean;
  /** Left out for a content whose author's id isn't known here */
  userId?: number;
  userName: string;
  /** The content reported, when the report is not about the user */
  element?: ReportedElement;
  /** Whether the reported user is already blocked */
  isBlocked: boolean;
  onClose: () => void;
  /** Called after a successful report, with the wish to block the user */
  onReported: (alsoBlock: boolean) => void;
}

/**
 * Report of a user, or of one of their contents: a reason (legal categories), an explanation, and the
 * statement that the report is made in good faith.
 */
export const ReportUserModal: React.FC<ReportUserModalProps> = ({
  open,
  userId,
  userName,
  element,
  isBlocked,
  onClose,
  onReported,
}) => {
  const { t } = useTranslation();
  const [reason, setReason] = useState<ReportReason | undefined>();
  const [details, setDetails] = useState("");
  const [goodFaith, setGoodFaith] = useState(false);
  const [alsoBlock, setAlsoBlock] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Start with an empty form each time the modal opens
  useEffect(() => {
    if (open) {
      setReason(undefined);
      setDetails("");
      setGoodFaith(false);
      setAlsoBlock(false);
      setError(null);
    }
  }, [open]);

  const detailsLength = details.trim().length;
  const canSend =
    !!reason &&
    detailsLength >= REPORT_DETAILS_MIN_LENGTH &&
    detailsLength <= REPORT_DETAILS_MAX_LENGTH &&
    goodFaith &&
    !sending;

  const handleSend = async () => {
    if (!canSend || !reason) return;
    setSending(true);
    setError(null);
    try {
      await postReport(userId, reason, details.trim(), element);
      notification.success({
        message: t("report.sent"),
        description: t("report.sentDescription"),
        placement: "bottomRight",
      });
      onReported(alsoBlock);
    } catch (e) {
      const status = (e as { status?: number }).status;
      setError(
        status === 409 ? t("report.alreadyReported") : t("report.failed"),
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal
      className="reportUserModal"
      open={open}
      title={
        element
          ? t(`report.titleElement.${element.type}`, { userName })
          : t("report.title", { userName })
      }
      okText={t("report.send")}
      cancelText={t("report.cancel")}
      okButtonProps={{ disabled: !canSend, danger: true }}
      confirmLoading={sending}
      onOk={handleSend}
      onCancel={onClose}
      destroyOnHidden
    >
      <p className="reportUserModal__intro">{t("report.intro")}</p>

      <label className="reportUserModal__label" htmlFor="report-reason">
        {t("report.reason")}
      </label>
      <Select
        id="report-reason"
        className="reportUserModal__select"
        placeholder={t("report.reasonPlaceholder")}
        value={reason}
        onChange={(value) => setReason(value)}
        options={REPORT_REASONS.map((key) => ({
          value: key,
          label: t(`report.reasons.${key}`),
        }))}
      />
      {reason && (
        <p className="reportUserModal__hint">
          {t(`report.reasonsHint.${reason}`)}
        </p>
      )}

      <label className="reportUserModal__label" htmlFor="report-details">
        {t("report.details")}
      </label>
      <Input.TextArea
        id="report-details"
        value={details}
        onChange={(e) => setDetails(e.target.value)}
        placeholder={t("report.detailsPlaceholder")}
        autoSize={{ minRows: 4, maxRows: 10 }}
        maxLength={REPORT_DETAILS_MAX_LENGTH}
        showCount
      />
      {details.length > 0 && detailsLength < REPORT_DETAILS_MIN_LENGTH && (
        <p className="reportUserModal__hint reportUserModal__hint--warning">
          {t("report.detailsTooShort", { min: REPORT_DETAILS_MIN_LENGTH })}
        </p>
      )}

      <Checkbox
        className="reportUserModal__checkbox"
        checked={goodFaith}
        onChange={(e) => setGoodFaith(e.target.checked)}
      >
        {t("report.goodFaith")}
      </Checkbox>
      {!isBlocked && (
        <Checkbox
          className="reportUserModal__checkbox"
          checked={alsoBlock}
          onChange={(e) => setAlsoBlock(e.target.checked)}
        >
          {t("report.alsoBlock", { userName })}
        </Checkbox>
      )}

      {error && (
        <p className="reportUserModal__error" role="alert">
          {error}
        </p>
      )}
    </Modal>
  );
};
