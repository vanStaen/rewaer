import React, { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Button, Input, Spin, Tag, Tooltip, message } from "antd";
import type { InputRef } from "antd";
import type { TextAreaRef } from "antd/es/input/TextArea";
import {
  RollbackOutlined,
  SaveOutlined,
  SendOutlined,
  UndoOutlined,
} from "@ant-design/icons";

import { Confirm } from "@components/Confirm/Confirm";

import {
  EmailPreview,
  EmailTemplate,
  EmailTemplateDraft,
  fetchEmailTemplates,
  previewEmailTemplate,
  resetEmailTemplate,
  saveEmailTemplate,
  sendTestEmail,
} from "../emailTemplates";
import { formatDate } from "../helpers/format";

const PREVIEW_DELAY_MS = 400;

const errorMessage = (e: unknown) =>
  e instanceof Error ? e.message : String(e);

const draftOf = (t: EmailTemplate): EmailTemplateDraft => ({
  subject: t.subject,
  body: t.body,
});

const isDirty = (t: EmailTemplate, draft?: EmailTemplateDraft) =>
  !!draft && (draft.subject !== t.subject || draft.body !== t.body);

type Field = "subject" | "body";

/**
 * Edit the templates of the emails sent to the users: subject and HTML body,
 * with a live preview using sample values. Unsaved drafts are kept when
 * going from one template to another.
 */
export const EmailsTab: React.FC = () => {
  const [templates, setTemplates] = useState<EmailTemplate[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, EmailTemplateDraft>>({});
  const [preview, setPreview] = useState<EmailPreview | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"save" | "reset" | "test" | null>(null);

  const subjectRef = useRef<InputRef>(null);
  const bodyRef = useRef<TextAreaRef>(null);
  const lastField = useRef<Field>("body");

  const load = useCallback(async () => {
    setError(null);
    try {
      const list = await fetchEmailTemplates();
      setTemplates(list);
      setSelectedKey((key) => key ?? list[0]?.key ?? null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const template = templates?.find((t) => t.key === selectedKey) ?? null;
  const draft = template ? (drafts[template.key] ?? draftOf(template)) : null;
  const dirty = template ? isDirty(template, drafts[template.key]) : false;

  // Live preview of the draft, a moment after the last change
  useEffect(() => {
    if (!template || !draft) return undefined;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const result = await previewEmailTemplate(template.key, draft);
        if (!cancelled) {
          setPreview(result);
          setPreviewError(null);
        }
      } catch (e) {
        if (!cancelled) setPreviewError(errorMessage(e));
      }
    }, PREVIEW_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [template?.key, draft?.subject, draft?.body]);

  const setDraft = (change: Partial<EmailTemplateDraft>) => {
    if (!template || !draft) return;
    setDrafts((current) => ({
      ...current,
      [template.key]: { ...draft, ...change },
    }));
  };

  const replaceTemplate = (updated: EmailTemplate) => {
    setTemplates(
      (list) => list?.map((t) => (t.key === updated.key ? updated : t)) ?? null,
    );
    setDrafts(({ [updated.key]: _removed, ...rest }) => rest);
  };

  // Insert a variable where the cursor was, in the subject or the body
  const insertVariable = (snippet: string) => {
    if (!template || !draft) return;
    const field: Field =
      lastField.current === "subject" && template.hasSubject
        ? "subject"
        : "body";
    const element =
      field === "subject"
        ? subjectRef.current?.input
        : bodyRef.current?.resizableTextArea?.textArea;
    const value = draft[field];
    const start = element?.selectionStart ?? value.length;
    const end = element?.selectionEnd ?? value.length;
    setDraft({ [field]: value.slice(0, start) + snippet + value.slice(end) });
    requestAnimationFrame(() => {
      if (!element) return;
      element.focus();
      element.setSelectionRange(start + snippet.length, start + snippet.length);
    });
  };

  const handleSave = async () => {
    if (!template || !draft) return;
    setBusy("save");
    try {
      replaceTemplate(await saveEmailTemplate(template.key, draft));
      message.success(`"${template.label}" saved`);
    } catch (e) {
      message.error(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const handleReset = async () => {
    if (!template) return;
    setBusy("reset");
    try {
      replaceTemplate(await resetEmailTemplate(template.key));
      message.success(`"${template.label}" is back to its default`);
    } catch (e) {
      message.error(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const handleTest = async () => {
    if (!template || !draft) return;
    setBusy("test");
    try {
      const { sent, to } = await sendTestEmail(template.key, draft);
      if (sent) message.success(`Test email sent to ${to}`);
      else message.error("The test email could not be sent");
    } catch (e) {
      message.error(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const handleDiscard = () => {
    if (!template) return;
    setDrafts(({ [template.key]: _removed, ...rest }) => rest);
  };

  if (error) {
    return (
      <Alert
        className="admin__error"
        type="error"
        showIcon
        message="The email templates could not be loaded"
        description={error}
        action={
          <Button size="small" onClick={load}>
            Retry
          </Button>
        }
      />
    );
  }

  if (!templates) {
    return (
      <div className="admin__loading">
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div className="emailsTab">
      <nav className="emailsTab__list" aria-label="Email templates">
        {templates.map((t) => (
          <button
            key={t.key}
            type="button"
            className={`emailsTab__listItem${
              t.key === selectedKey ? " emailsTab__listItem--selected" : ""
            }`}
            aria-current={t.key === selectedKey ? "true" : undefined}
            onClick={() => setSelectedKey(t.key)}
          >
            <span className="emailsTab__listLabel">{t.label}</span>
            <span className="emailsTab__listTags">
              {isDirty(t, drafts[t.key]) && <Tag color="warning">Unsaved</Tag>}
              {t.customized && <Tag color="success">Edited</Tag>}
            </span>
          </button>
        ))}
      </nav>

      {template && draft && (
        <div className="emailsTab__editor">
          <section className="emailsTab__card">
            <div className="emailsTab__heading">
              <h2 className="emailsTab__title">{template.label}</h2>
              <span className="emailsTab__muted">
                {template.customized
                  ? `Edited${
                      template.updatedAt
                        ? ` on ${formatDate(template.updatedAt)}`
                        : ""
                    }`
                  : "Default template"}
              </span>
            </div>
            <p className="emailsTab__description">{template.description}</p>

            {template.hasSubject && (
              <label className="emailsTab__field">
                <span className="emailsTab__label">Subject</span>
                <Input
                  ref={subjectRef}
                  value={draft.subject}
                  onFocus={() => (lastField.current = "subject")}
                  onChange={(e) => setDraft({ subject: e.target.value })}
                  maxLength={300}
                />
              </label>
            )}

            <label className="emailsTab__field">
              <span className="emailsTab__label">Body (HTML)</span>
              <Input.TextArea
                ref={bodyRef}
                className="emailsTab__body"
                value={draft.body}
                onFocus={() => (lastField.current = "body")}
                onChange={(e) => setDraft({ body: e.target.value })}
                autoSize={{ minRows: 12, maxRows: 30 }}
                spellCheck={false}
              />
            </label>

            <div className="emailsTab__variables">
              <span className="emailsTab__label">
                Variables (click to insert at the cursor)
              </span>
              <div className="emailsTab__chips">
                {template.variables.map((v) => (
                  <Tooltip key={v.name} title={v.description}>
                    <button
                      type="button"
                      className="emailsTab__chip"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => insertVariable(v.snippet)}
                    >
                      {v.snippet}
                    </button>
                  </Tooltip>
                ))}
              </div>
              <p className="emailsTab__hint">
                <code>{"{{name}}"}</code> is escaped,{" "}
                <code>{"{{{name}}}"}</code> is inserted as HTML,{" "}
                <code>{"{{#name}}...{{/name}}"}</code> shows its block only when
                the value is set.
              </p>
            </div>

            <div className="emailsTab__actions">
              <Button
                type="primary"
                icon={<SaveOutlined />}
                onClick={handleSave}
                disabled={!dirty}
                loading={busy === "save"}
              >
                Save
              </Button>
              <Button
                icon={<UndoOutlined />}
                onClick={handleDiscard}
                disabled={!dirty}
              >
                Discard changes
              </Button>
              <Button
                icon={<SendOutlined />}
                onClick={handleTest}
                loading={busy === "test"}
              >
                Send me a test
              </Button>
              {template.customized && (
                <Confirm
                  icon={<RollbackOutlined />}
                  title="Back to the default template?"
                  description="Your version of this email will be lost."
                  okText="Reset"
                  cancelText="Cancel"
                  onConfirm={handleReset}
                >
                  <Button
                    danger
                    icon={<RollbackOutlined />}
                    loading={busy === "reset"}
                  >
                    Reset to default
                  </Button>
                </Confirm>
              )}
            </div>
          </section>

          <section className="emailsTab__card emailsTab__preview">
            <div className="emailsTab__heading">
              <h2 className="emailsTab__title">Preview</h2>
              <span className="emailsTab__muted">With sample values</span>
            </div>
            {previewError && (
              <Alert type="warning" showIcon message={previewError} />
            )}
            {preview?.subject && (
              <p className="emailsTab__previewSubject">
                <span className="emailsTab__label">Subject</span>{" "}
                {preview.subject}
              </p>
            )}
            {preview ? (
              <iframe
                className="emailsTab__frame"
                title="Preview of the email"
                sandbox=""
                srcDoc={`<!DOCTYPE html><html><body style="font-family: Arial, sans-serif; font-size: 14px; color: #222; background: #fff; margin: 16px;">${preview.html}</body></html>`}
              />
            ) : (
              <div className="emailsTab__frame emailsTab__frame--loading">
                <Spin />
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
