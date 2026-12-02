import React, { useEffect, useState } from "react";
import { Form, Input, Modal, Select } from "antd";
import { useTranslation } from "react-i18next";

import { Look } from "@type/lookTypes";
import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import { lookCategoryOptions, seasonOptions } from "../../helpers/lookLabels";
import { LookChanges } from "../../helpers/saveLookChanges";
import { useLookUpdater } from "../../hooks/useLookUpdater";

import "@pages/Items/ItemDetail/components/EditItemModal/EditItemModal.less";

interface EditLookModalProps {
  look: Look;
  open: boolean;
  language: Language;
  onClose: () => void;
}

interface EditLookFormValues {
  title: string;
  category?: string;
  season?: string;
}

const getInitialValues = (look: Look): EditLookFormValues => ({
  title: look.title ?? "",
  category: look.category ?? undefined,
  season: look.season || undefined,
});

/** Only keep the fields whose value actually changed */
const getChanges = (
  initial: EditLookFormValues,
  values: EditLookFormValues,
): LookChanges => {
  const changes: Record<string, unknown> = {};
  (Object.keys(values) as (keyof EditLookFormValues)[]).forEach((field) => {
    const value = values[field];
    const normalized = typeof value === "string" ? value.trim() : value;
    if ((normalized ?? "") !== (initial[field] ?? "")) {
      changes[field] = normalized ?? "";
    }
  });
  return changes as LookChanges;
};

export const EditLookModal: React.FC<EditLookModalProps> = ({
  look,
  open,
  language,
  onClose,
}) => {
  const { t } = useTranslation();
  const [form] = Form.useForm<EditLookFormValues>();
  const [isSaving, setIsSaving] = useState(false);
  const updateLook = useLookUpdater();

  useEffect(() => {
    if (open) form.setFieldsValue(getInitialValues(look));
  }, [open, look, form]);

  const handleSave = async () => {
    const values = await form.validateFields();
    const changes = getChanges(getInitialValues(look), values);
    if (Object.keys(changes).length === 0) {
      onClose();
      return;
    }
    setIsSaving(true);
    const saved = await updateLook(changes);
    setIsSaving(false);
    if (saved) onClose();
  };

  return (
    <Modal
      className="editItemModal"
      title={t("lookDetail.editLook")}
      open={open}
      centered
      onCancel={onClose}
      onOk={handleSave}
      okText={t("lookDetail.save")}
      cancelText={t("lookDetail.cancel")}
      confirmLoading={isSaving}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" requiredMark={false}>
        <Form.Item
          name="title"
          label={t("lookDetail.title")}
          rules={[
            {
              required: true,
              whitespace: true,
              message: t("lookDetail.titleRequired"),
            },
          ]}
        >
          <Input maxLength={120} />
        </Form.Item>
        <div className="editItemModal__grid">
          <Form.Item name="category" label={t("lookDetail.category")}>
            <Select
              allowClear
              placeholder={t("looks.selectCategory")}
              options={lookCategoryOptions(language)}
            />
          </Form.Item>
          <Form.Item name="season" label={t("lookDetail.season")}>
            <Select
              allowClear
              placeholder={t("looks.selectSeason")}
              options={seasonOptions(language)}
            />
          </Form.Item>
        </div>
      </Form>
    </Modal>
  );
};
