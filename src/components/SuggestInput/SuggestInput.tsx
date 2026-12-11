import React, { useMemo } from "react";
import { AutoComplete, Input } from "antd";

import { getSuggestions } from "@helpers/getSuggestions";

import "./SuggestInput.less";

interface SuggestInputProps {
  id: string;
  value: string;
  /** Values typed before, offered as the user types */
  suggestions: (string | null | undefined)[];
  onChange: (value: string) => void;
  maxLength?: number;
  placeholder?: string;
  className?: string;
  "aria-required"?: React.AriaAttributes["aria-required"];
}

/** Text input that suggests values the user already used */
export const SuggestInput: React.FC<SuggestInputProps> = ({
  id,
  value,
  suggestions,
  onChange,
  maxLength,
  placeholder,
  className,
  "aria-required": ariaRequired,
}) => {
  const options = useMemo(
    () =>
      getSuggestions(suggestions, value).map((suggestion) => ({
        value: suggestion,
      })),
    [suggestions, value],
  );

  return (
    <AutoComplete
      // Goes on the inner input, so that the field's label points to it
      id={id}
      value={value}
      options={options}
      onChange={(next) => onChange(String(next ?? ""))}
      popupMatchSelectWidth
      className="suggestInput"
    >
      <Input
        size="large"
        maxLength={maxLength}
        placeholder={placeholder}
        aria-required={ariaRequired}
        className={className}
      />
    </AutoComplete>
  );
};
