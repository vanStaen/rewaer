import React from "react";
import { Spin } from "antd";

import "./SavingOverlay.less";

interface SavingOverlayProps {
  /** Shown under the spinner and read by screen readers */
  label: string;
}

/**
 * Covers the page with a translucent layer and a spinner while something is
 * being saved, so the form stays visible underneath until the next page is
 * ready to be shown.
 */
export const SavingOverlay: React.FC<SavingOverlayProps> = ({ label }) => (
  <div
    className="savingOverlay"
    role="status"
    aria-live="polite"
    data-testid="saving-overlay"
  >
    <Spin size="large" />
    <span className="savingOverlay__label">{label}</span>
  </div>
);
