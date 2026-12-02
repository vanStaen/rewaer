import React, { useEffect, useState } from "react";
import { Form, Input, Modal, Select } from "antd";
import { useTranslation } from "react-i18next";

import { Item, ItemInput } from "@type/itemTypes";
import {
  Language,
  colorOptions,
  getCategoryData,
  patternOptions,
  toSelectOptions,
} from "../../helpers/itemLabels";
import { useItemUpdater } from "../../hooks/useItemUpdater";

import "./EditItemModal.less";

interface EditItemModalProps {
  item: Item;
  open: boolean;
  language: Language;
  gender?: number | null;
  onClose: () => void;
}

interface EditItemFormValues {
  title: string;
  brand?: string;
  material?: string;
  category?: string;
  colors?: string[];
  pattern?: string;
  size?: string;
}

const getInitialValues = (item: Item): EditItemFormValues => ({
  title: item.title ?? "",
  brand: item.brand ?? undefined,
  material: item.material ?? undefined,
  category: item.category ?? undefined,
  colors: item.colors ?? [],
  pattern: item.pattern ?? undefined,
  size: item.size ?? undefined,
});

/** Only keep the fields whose value actually changed */
const getChanges = (
  initial: EditItemFormValues,
  values: EditItemFormValues,
): ItemInput => {
  const changes: Record<string, unknown> = {};
  (Object.keys(values) as (keyof EditItemFormValues)[]).forEach((field) => {
    const value = values[field];
    const normalized = typeof value === "string" ? value.trim() : value;
    if (
      JSON.stringify(normalized ?? "") !== JSON.stringify(initial[field] ?? "")
    ) {
      changes[field] = normalized ?? "";
    }
  });
  return changes as ItemInput;
};

export const EditItemModal: React.FC<EditItemModalProps> = ({
  item,
  open,
  language,
  gender,
  onClose,
}) => {
  const { t } = useTranslation();
  const [form] = Form.useForm<EditItemFormValues>();
  const [isSaving, setIsSaving] = useState(false);
  const updateItem = useItemUpdater();

  useEffect(() => {
    if (open) form.setFieldsValue(getInitialValues(item));
  }, [open, item, form]);

  const handleSave = async () => {
    const values = await form.validateFields();
    const changes = getChanges(getInitialValues(item), values);
    if (Object.keys(changes).length === 0) {
      onClose();
      return;
    }
    setIsSaving(true);
    const saved = await updateItem(changes);
    setIsSaving(false);
    if (saved) onClose();
  };

  return (
    <Modal
      className="editItemModal"
      title={t("itemDetail.editItem")}
      open={open}
      centered
      onCancel={onClose}
      onOk={handleSave}
      okText={t("itemDetail.save")}
      cancelText={t("itemDetail.cancel")}
      confirmLoading={isSaving}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" requiredMark={false}>
        <Form.Item
          name="title"
          label={t("itemDetail.title")}
          rules={[
            {
              required: true,
              whitespace: true,
              message: t("itemDetail.titleRequired"),
            },
          ]}
        >
          <Input maxLength={100} />
        </Form.Item>
        <div className="editItemModal__grid">
          <Form.Item name="category" label={t("itemDetail.category")}>
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              options={toSelectOptions(getCategoryData(gender), language)}
            />
          </Form.Item>
          <Form.Item name="brand" label={t("itemDetail.brand")}>
            <Input maxLength={100} />
          </Form.Item>
          <Form.Item name="colors" label={t("itemDetail.color")}>
            <Select
              mode="multiple"
              allowClear
              optionFilterProp="label"
              options={colorOptions(language)}
            />
          </Form.Item>
          <Form.Item name="pattern" label={t("itemDetail.pattern")}>
            <Select allowClear options={patternOptions(language)} />
          </Form.Item>
          <Form.Item name="size" label={t("itemDetail.size")}>
            <Input maxLength={20} />
          </Form.Item>
          <Form.Item name="material" label={t("itemDetail.material")}>
            <Input
              maxLength={100}
              placeholder={t("itemDetail.materialPlaceholder")}
            />
          </Form.Item>
        </div>
      </Form>
    </Modal>
  );
};
