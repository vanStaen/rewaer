import React from "react";
import type { ModalFuncProps } from "antd";
import {
  DeleteOutlined,
  ExclamationCircleOutlined,
  StopOutlined,
  UndoOutlined,
} from "@ant-design/icons";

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

export interface ConfirmDialogOptions {
  title: React.ReactNode;
  // Explanation under the title
  content?: React.ReactNode;
  // In the round badge above the title (a warning sign by default)
  icon?: React.ReactNode;
  okText: React.ReactNode;
  cancelText: React.ReactNode;
  // Destructive action (default): red badge and red confirm button. Else
  // green, for actions that can be undone
  danger?: boolean;
  onOk: () => unknown;
}

/**
 * The confirmation dialog of the app (the design of "delete item"), styled
 * by .rwConfirm in style/customAntd.less. Every confirmation goes through it,
 * directly or with the <Confirm> component. Pass the `confirm` function of
 * `Modal.useModal()`.
 */
export const confirmDialog = (
  confirm: (config: ModalFuncProps) => unknown,
  {
    title,
    content,
    icon = <ExclamationCircleOutlined />,
    okText,
    cancelText,
    danger = true,
    onOk,
  }: ConfirmDialogOptions,
): void => {
  confirm({
    className: danger ? "rwConfirm" : "rwConfirm rwConfirm--neutral",
    icon,
    title,
    content,
    okText,
    cancelText,
    okButtonProps: { danger },
    autoFocusButton: "cancel",
    centered: true,
    width: 400,
    onOk,
  });
};

// Shared confirmation dialog for delete / archive / restore, styled by
// .rwConfirm in style/customAntd.less. Pass the `confirm` function of
// `Modal.useModal()`. Texts come from `<type>.<action>Confirm` (title) and
// `<type>.<action>ConfirmText` (explanation).
export const confirmAction = (
  confirm: (config: ModalFuncProps) => unknown,
  { type, action, t, onOk }: ConfirmActionOptions,
): void => {
  confirmDialog(confirm, {
    icon: ICONS[action],
    title: t(`${type}.${action}Confirm`),
    content: t(`${type}.${action}ConfirmText`),
    okText: t(`main.${action}`),
    cancelText: t("main.cancel"),
    danger: action !== "restore",
    onOk,
  });
};
