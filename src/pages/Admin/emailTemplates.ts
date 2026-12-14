import { apiFetch } from "@helpers/api";
import { apiErrorFromStatus } from "@helpers/errors";

export interface EmailTemplateVariable {
  name: string;
  description: string;
  // How it is written in the template, e.g. {{firstName}}
  snippet: string;
}

export interface EmailTemplate {
  key: string;
  label: string;
  description: string;
  hasSubject: boolean;
  variables: EmailTemplateVariable[];
  subject: string;
  body: string;
  defaultSubject: string;
  defaultBody: string;
  customized: boolean;
  updatedAt: string | null;
}

export interface EmailTemplateDraft {
  subject: string;
  body: string;
}

export interface EmailPreview {
  subject: string;
  html: string;
}

// Calls the admin API; rejects with the message of the server, if any
const request = async <T>(
  path: string,
  method: "GET" | "POST" | "DELETE",
  body?: unknown,
): Promise<T> => {
  const response = await apiFetch(
    `/admin/email-templates${path}`,
    method,
    body,
  );
  if (response.status === 200) return response.json();
  const data = await response.json().catch(() => null);
  if (data?.error) throw new Error(data.error);
  throw apiErrorFromStatus(response.status);
};

// The templates of the emails sent to the users. Admin only.
export const fetchEmailTemplates = () => request<EmailTemplate[]>("", "GET");

export const saveEmailTemplate = (key: string, draft: EmailTemplateDraft) =>
  request<EmailTemplate>(`/${key}`, "POST", draft);

export const resetEmailTemplate = (key: string) =>
  request<EmailTemplate>(`/${key}`, "DELETE");

export const previewEmailTemplate = (key: string, draft: EmailTemplateDraft) =>
  request<EmailPreview>(`/${key}/preview`, "POST", draft);

export const sendTestEmail = (key: string, draft: EmailTemplateDraft) =>
  request<{ sent: boolean; to: string }>(`/${key}/test`, "POST", draft);
