import React, { useState } from "react";
import { Form, Input, Button, Checkbox, notification } from "antd";
import { UserOutlined, LockOutlined, MailOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { PasswordRecover } from "../PasswordRecover/PasswordRecover";
import { authStore } from "@stores/authStore/authStore.js";
import { postVerifyEmailLink } from "./postVerifyEmailLink";
import { validateEmail } from "@helpers/validateEmail";

import "../AuthForm/AuthForm.less";

interface LoginFormValues {
  emailOrUsername: string;
  password: string;
  remember?: boolean;
}

const ERROR_EMAIL_NOT_VERIFIED = "Error: Email is not verified!";
const ERROR_PASSWORD_INCORRECT = "Error: Password is incorrect!";

export const LoginForm: React.FC = () => {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isRecovery, setIsRecovery] = useState<boolean>(false);
  // Last email typed in: prefills the recovery form, and the login form
  // when coming back from it.
  const [email, setEmail] = useState<string | undefined>(undefined);
  const { t } = useTranslation();

  const showEmailNotVerified = (address: string | undefined) => {
    notification.error({
      className: "authForm__notification",
      duration: 0,
      placement: "topLeft",
      message: (
        <>
          <strong>{t("login.emailNotVerifyYet")}!</strong>{" "}
          {t("login.checkPostBoxForVerificationLink")}.
          <div>
            <button
              type="button"
              className="authForm__link authForm__notificationAction"
              onClick={() => {
                postVerifyEmailLink(address);
                notification.success({
                  duration: 0,
                  message: t("login.checkPostBoxForVerificationLink"),
                  placement: "topLeft",
                });
              }}
            >
              <MailOutlined /> {t("login.clickToGetNewVerificationLink")}{" "}
              {t("login.verifyYourEmail")}
            </button>
          </div>
        </>
      ),
    });
  };

  const showPasswordIncorrect = () => {
    notification.error({
      className: "authForm__notification",
      placement: "topLeft",
      message: (
        <>
          <strong>{t("login.passwordIsIncorrect")}!</strong>
          <br />
          {t("login.pleaseCheckPasswordOrUse")}{" "}
          <button
            type="button"
            className="authForm__link"
            onClick={() => setIsRecovery(true)}
          >
            {t("login.recoverPassword")}
          </button>{" "}
          {t("login.feature")}.
        </>
      ),
    });
  };

  const submitHandler = async ({
    emailOrUsername,
    password,
    remember,
  }: LoginFormValues) => {
    const isEmail = validateEmail(emailOrUsername);
    const typedEmail = isEmail ? emailOrUsername.toLowerCase() : undefined;
    if (typedEmail) {
      setEmail(typedEmail);
    }

    setIsLoading(true);
    try {
      const error: string | undefined = isEmail
        ? await authStore.login(emailOrUsername, null, password, remember)
        : await authStore.login(null, emailOrUsername, password, remember);

      if (error === ERROR_EMAIL_NOT_VERIFIED) {
        showEmailNotVerified(typedEmail);
      } else if (error === ERROR_PASSWORD_INCORRECT) {
        showPasswordIncorrect();
      } else if (error) {
        notification.error({ message: error, placement: "topLeft" });
      }
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isRecovery) {
    return <PasswordRecover setIsRecovery={setIsRecovery} email={email} />;
  }

  return (
    <div className="authForm">
      <header className="authForm__header">
        <h1 className="authForm__title">{t("login.welcomeBack")}</h1>
        <p className="authForm__subtitle">{t("login.loginSubtitle")}</p>
      </header>

      <Form<LoginFormValues>
        name="form_login"
        size="large"
        initialValues={{ emailOrUsername: email, remember: false }}
        onFinish={submitHandler}
        requiredMark={false}
      >
        <Form.Item
          name="emailOrUsername"
          rules={[
            {
              required: true,
              whitespace: true,
              message: t("login.pleaseInputEmailOrUsername"),
            },
          ]}
        >
          <Input
            prefix={<UserOutlined />}
            placeholder={t("login.emailOrUsername")}
            autoComplete="username"
            autoCapitalize="none"
            autoFocus
          />
        </Form.Item>

        <Form.Item
          name="password"
          rules={[{ required: true, message: t("login.pleaseInputPassword") }]}
        >
          <Input.Password
            prefix={<LockOutlined />}
            placeholder={t("login.password")}
            autoComplete="current-password"
          />
        </Form.Item>

        <div className="authForm__options">
          <Form.Item name="remember" valuePropName="checked" noStyle>
            <Checkbox>{t("login.rememberMe")}</Checkbox>
          </Form.Item>
          <button
            type="button"
            className="authForm__link"
            onClick={() => setIsRecovery(true)}
          >
            {t("login.forgotPassword")}
          </button>
        </div>

        <Button
          type="primary"
          htmlType="submit"
          className="authForm__submit"
          loading={isLoading}
        >
          {t("login.logMeIn")}
        </Button>
      </Form>
    </div>
  );
};
