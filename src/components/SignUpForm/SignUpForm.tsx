import React, { useState } from "react";
import { Form, Input, Button, Checkbox, notification } from "antd";
import {
  UserOutlined,
  MailOutlined,
  LockOutlined,
  IdcardOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { postUsernameTaken } from "./postUsernameTaken";
import { checkUsernameforbidden } from "./checkUsernameforbidden";
import { postVerifyEmailLink } from "../LoginForm/postVerifyEmailLink";
import { postAddUser } from "./postAddUser";

import "../AuthForm/AuthForm.less";

export interface SignUpFormProps {
  setShowLogin: (show: boolean) => void;
}

interface SignUpFormValues {
  firstname: string;
  lastname: string;
  username: string;
  email: string;
  password: string;
  confirm: string;
  agreement: boolean;
  honeypot?: string;
}

// eslint-disable-next-line no-useless-escape
const REGEX_EMAIL = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;

// Wait for the user to stop typing before checking the username
const USERNAME_VALIDATE_DEBOUNCE_MS = 300;

export const SignUpForm: React.FC<SignUpFormProps> = ({ setShowLogin }) => {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const { t, i18n } = useTranslation();
  const language = i18n.language.slice(0, 2);

  // Returns the reason why a username can't be used, or null if it can.
  // The checks done locally come first, so the server is only asked about
  // usernames that could be valid.
  const usernameError = async (username: string): Promise<string | null> => {
    if (username.includes(" ")) {
      return t("login.spacesinUsername");
    }
    if (REGEX_EMAIL.test(username)) {
      return t("login.usernameShouldNotBeAnEmail");
    }
    if (await checkUsernameforbidden(username)) {
      return t("login.forbiddenUsername");
    }
    if (await postUsernameTaken(username)) {
      return t("login.usernameIsAlreadyTaken");
    }
    return null;
  };

  const submitHandler = async (values: SignUpFormValues) => {
    // Honeypot check: if this hidden field is filled, a bot submitted the form
    const honeypot = values.honeypot || "";
    if (honeypot) {
      return;
    }

    const email = values.email.toLowerCase();
    setIsLoading(true);
    try {
      await postAddUser(
        values.firstname,
        values.lastname,
        values.username,
        email,
        values.password,
        language,
        honeypot,
      );
      await postVerifyEmailLink(email);
      notification.success({
        message: t("login.pleaseConfirmEmail"),
        placement: "topLeft",
        duration: 0,
      });
      setShowLogin(true);
    } catch (error: any) {
      notification.error({
        message: error.message,
        placement: "topLeft",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="authForm">
      <header className="authForm__header">
        <h1 className="authForm__title">{t("login.signupTitle")}</h1>
        <p className="authForm__subtitle">{t("login.signupSubtitle")}</p>
      </header>

      <Form<SignUpFormValues>
        name="form_signup"
        size="large"
        onFinish={submitHandler}
        requiredMark={false}
      >
        {/* Honeypot field: hidden from real users, bots will fill this */}
        <div
          style={{ position: "absolute", left: "-9999px", top: "-9999px" }}
          aria-hidden="true"
          data-testid="honeypot-wrapper"
        >
          <Form.Item name="honeypot">
            <Input
              tabIndex={-1}
              autoComplete="off"
              data-testid="honeypot-input"
            />
          </Form.Item>
        </div>

        <div className="authForm__row">
          <Form.Item
            name="firstname"
            rules={[
              {
                required: true,
                whitespace: true,
                message: t("login.firstNameMissing"),
              },
            ]}
          >
            <Input
              prefix={<IdcardOutlined />}
              placeholder={t("login.firstName")}
              autoComplete="given-name"
              autoFocus
            />
          </Form.Item>
          <Form.Item
            name="lastname"
            rules={[
              {
                required: true,
                whitespace: true,
                message: t("login.lastNameMissing"),
              },
            ]}
          >
            <Input
              placeholder={t("login.lastName")}
              autoComplete="family-name"
            />
          </Form.Item>
        </div>

        <Form.Item
          name="username"
          hasFeedback
          validateDebounce={USERNAME_VALIDATE_DEBOUNCE_MS}
          rules={[
            { required: true, message: t("login.howShouldWeCallYou") },
            {
              async validator(_, value?: string) {
                if (!value) {
                  return;
                }
                const error = await usernameError(value);
                if (error) {
                  throw new Error(error);
                }
              },
            },
          ]}
        >
          <Input
            prefix={<UserOutlined />}
            placeholder={t("login.pickUsername")}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
          />
        </Form.Item>

        <Form.Item
          name="email"
          rules={[
            {
              type: "email",
              required: true,
              message: t("login.pleaseInputEmail"),
            },
          ]}
        >
          <Input
            prefix={<MailOutlined />}
            placeholder="Email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
          />
        </Form.Item>

        <Form.Item
          name="password"
          rules={[
            { required: true, message: t("login.pleaseInputYourPassword") },
          ]}
        >
          <Input.Password
            prefix={<LockOutlined />}
            placeholder={t("login.choosePassword")}
            autoComplete="new-password"
          />
        </Form.Item>

        <Form.Item
          name="confirm"
          dependencies={["password"]}
          hasFeedback
          rules={[
            { required: true, message: t("login.pleaseConfirmYourPassword") },
            ({ getFieldValue }) => ({
              validator(_, value?: string) {
                if (!value || getFieldValue("password") === value) {
                  return Promise.resolve();
                }
                return Promise.reject(
                  new Error(t("login.passwordsDoNotMatch")),
                );
              },
            }),
          ]}
        >
          <Input.Password
            prefix={<LockOutlined />}
            placeholder={t("login.confirmYourPassword")}
            autoComplete="new-password"
          />
        </Form.Item>

        <Form.Item
          name="agreement"
          valuePropName="checked"
          rules={[
            {
              validator: (_, value?: boolean) =>
                value
                  ? Promise.resolve()
                  : Promise.reject(new Error(t("login.pleaseAcceptTerms"))),
            },
          ]}
        >
          <Checkbox className="authForm__terms">
            {t("login.creatingAccountMeans")}{" "}
            <a href="/terms" target="_blank" rel="noreferrer">
              {t("login.termsService")}
            </a>
            ,{" "}
            <a href="/privacy" target="_blank" rel="noreferrer">
              {t("login.privacyPolicy")}
            </a>
            {t("login.andDefault")}{" "}
            <a href="/settings">{t("login.notificationSettings")}</a>
            {t("login.creatingAccountMeansAfter")}
          </Checkbox>
        </Form.Item>

        <Button
          type="primary"
          htmlType="submit"
          className="authForm__submit"
          loading={isLoading}
        >
          {t("login.createAccount")}
        </Button>
      </Form>
    </div>
  );
};
