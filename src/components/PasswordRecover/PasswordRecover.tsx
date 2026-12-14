import React, { useState } from "react";
import { Form, Input, Button, notification } from "antd";
import { MailOutlined, ArrowLeftOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { postEmailExist } from "./postEmailExist";
import { postSendRecoverLink } from "./postSendRecoverLink";

import "../AuthForm/AuthForm.less";

export interface PasswordRecoverProps {
  setIsRecovery: (isRecovery: boolean) => void;
  email?: string;
}

interface PasswordRecoverValues {
  email: string;
}

export const PasswordRecover: React.FC<PasswordRecoverProps> = ({
  setIsRecovery,
  email,
}) => {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [emailDoesNotExist, setEmailDoesNotExist] = useState<boolean>(false);
  const { t } = useTranslation();

  const submitHandler = async (values: PasswordRecoverValues) => {
    const address = values.email.toLowerCase();
    setIsLoading(true);
    try {
      const emailExist = await postEmailExist(address);
      if (emailExist === false) {
        setEmailDoesNotExist(true);
        return;
      }
      await postSendRecoverLink(address);
      notification.success({
        message: t("login.recoverEmailSent"),
        placement: "topLeft",
      });
      setIsRecovery(false);
    } catch (error: any) {
      notification.warning({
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
        <h1 className="authForm__title">{t("login.recoverYourPassword")}</h1>
        <p className="authForm__subtitle">{t("login.recoverSubtitle")}</p>
      </header>

      <Form<PasswordRecoverValues>
        name="form_recover"
        size="large"
        initialValues={{ email }}
        onFinish={submitHandler}
        onValuesChange={() => setEmailDoesNotExist(false)}
        requiredMark={false}
      >
        <Form.Item
          name="email"
          validateStatus={emailDoesNotExist ? "error" : undefined}
          help={emailDoesNotExist ? t("login.emailDoesNotExist") : undefined}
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
            autoFocus
          />
        </Form.Item>

        <Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            className="authForm__submit"
            loading={isLoading}
            disabled={emailDoesNotExist}
          >
            {t("login.sendPasswortResetEmail")}
          </Button>
        </Form.Item>

        <button
          type="button"
          className="authForm__link authForm__back"
          onClick={() => setIsRecovery(false)}
        >
          <ArrowLeftOutlined /> {t("login.iRememberNow")}
        </button>
      </Form>
    </div>
  );
};
