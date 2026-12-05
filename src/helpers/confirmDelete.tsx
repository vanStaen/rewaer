import React from "react";
import type { ModalFuncProps } from "antd";
import { DeleteOutlined } from "@ant-design/icons";

interface ConfirmDeleteOptions {
  title: string;
  content: string;
  okText: string;
  cancelText: string;
  onOk: () => unknown;
}

// Shared destructive confirmation (styled by .rwConfirm in style/customAntd.less).
// Pass the `confirm` function of `Modal.useModal()`.
export const confirmDelete = (
  confirm: (config: ModalFuncProps) => unknown,
  { title, content, okText, cancelText, onOk }: ConfirmDeleteOptions,
): void => {
  confirm({
    className: "rwConfirm",
    icon: <DeleteOutlined />,
    title,
    content,
    okText,
    cancelText,
    okButtonProps: { danger: true },
    autoFocusButton: "cancel",
    centered: true,
    width: 400,
    onOk,
  });
};
