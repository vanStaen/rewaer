import React from "react";
import type { ModalFuncProps } from "antd";
import { DeleteOutlined, StopOutlined, UndoOutlined } from "@ant-design/icons";

export type ConfirmActionKind = "delete" | "archive" | "restore";

interface ConfirmActionOptions {
  // Translation namespace of the element: "items" or "looks"
  type: "items" | "looks";
  action: ConfirmActionKind;
  t: (key: string) => string;
  onOk: () => unknown;
}

const ICONS: Record<ConfirmActionKind, React.ReactNode> = {
  delete: <DeleteOutlined />,
  archive: <StopOutlined />,
  restore: <UndoOutlined />,
};

// Shared confirmation dialog for delete / archive / restore, styled by
// .rwConfirm in style/customAntd.less. Pass the `confirm` function of
// `Modal.useModal()`. Texts come from `<type>.<action>Confirm` (title) and
// `<type>.<action>ConfirmText` (explanation).
export const confirmAction = (
  confirm: (config: ModalFuncProps) => unknown,
  { type, action, t, onOk }: ConfirmActionOptions,
): void => {
  const danger = action !== "restore";
  confirm({
    className: danger ? "rwConfirm" : "rwConfirm rwConfirm--neutral",
    icon: ICONS[action],
    title: t(`${type}.${action}Confirm`),
    content: t(`${type}.${action}ConfirmText`),
    okText: t(`main.${action}`),
    cancelText: t("main.cancel"),
    okButtonProps: { danger },
    autoFocusButton: "cancel",
    centered: true,
    width: 400,
    onOk,
  });
};
