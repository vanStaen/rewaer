import React from "react";
import {
  CameraOutlined,
  CheckCircleOutlined,
  SkinOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { CreateLookMode } from "../helpers/getStatusMessageKey";

interface ModeSelectorProps {
  mode: CreateLookMode;
  onChange: (mode: CreateLookMode) => void;
}

export const ModeSelector: React.FC<ModeSelectorProps> = ({
  mode,
  onChange,
}) => {
  const { t } = useTranslation();

  const options: {
    value: CreateLookMode;
    icon: React.ReactNode;
    title: string;
    description: string;
  }[] = [
    {
      value: "photo",
      icon: <CameraOutlined />,
      title: t("createLook.fromPhoto"),
      description: t("createLook.fromPhotoDesc"),
    },
    {
      value: "items",
      icon: <SkinOutlined />,
      title: t("createLook.fromItems"),
      description: t("createLook.fromItemsDesc"),
    },
  ];

  return (
    <div
      className="createLook__modes"
      role="radiogroup"
      aria-label={t("createLook.howToCreate")}
    >
      {options.map((option) => {
        const isSelected = option.value === mode;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={isSelected}
            className={`createLook__mode${
              isSelected ? " createLook__mode--selected" : ""
            }`}
            onClick={() => onChange(option.value)}
            data-testid={`create-look-mode-${option.value}`}
          >
            <span className="createLook__modeIcon">{option.icon}</span>
            <span className="createLook__modeText">
              <span className="createLook__modeTitle">{option.title}</span>
              <span className="createLook__modeDesc">{option.description}</span>
            </span>
            <span className="createLook__modeCheck" aria-hidden="true">
              {isSelected ? (
                <CheckCircleOutlined />
              ) : (
                <span className="createLook__modeRadio" />
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
};
