import React, { useEffect, useState, useCallback, useRef } from "react";
import { Alert, Form, Input, Button, notification } from "antd";
import { useParams } from "react-router-dom";
import {
  ArrowLeftOutlined,
  LockOutlined,
  SyncOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { useGoHome } from "@hooks/useGoHome";
import { SplitPage } from "@components/SplitPage/SplitPage";
import { postTokenVerify } from "./postTokenVerify";
import { postChangePassword } from "./postChangePassword";

import clothesImage from "@img/clothes.jpg";

import "@components/AuthForm/AuthForm.less";

interface FormValues {
  password: string;
  confirm: string;
}

// Landing page of the link in the password reset email. The app's menu bar
// and footer are hidden on this route (see useIsStandalonePage).
export const NewPassword: React.FC = () => {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isValid, setIsValid] = useState<boolean>(true);
  const { t } = useTranslation();
  const params = useParams();
  const isMountedRef = useRef<boolean>(true);
  const goHome = useGoHome();

  const token = params.key;

  useEffect(() => {
    // Set again on each mount: StrictMode (development) unmounts and mounts
    // the effects once more, after the cleanup below
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const submitHandler = async (value: FormValues): Promise<void> => {
    if (!isMountedRef.current) return;

    setIsLoading(true);
    const password = value.password;
    try {
      const success = await postChangePassword(token, password);
      if (!isMountedRef.current) return;

      if (success === true) {
        notification.success({
          message: t("login.passwordReseted"),
          placement: "top",
        });
        setTimeout(() => {
          if (isMountedRef.current) {
            // To the login page. Replace: the reset link is used up, "back"
            // should not show its form again
            goHome({ replace: true });
          }
        }, 3000);
      } else {
        notification.warning({
          message: t("login.passwordNotChanged"),
          placement: "top",
        });
      }
    } catch (error: any) {
      if (!isMountedRef.current) return;

      notification.warning({
        message: error.message,
        placement: "top",
      });
      console.error(error);
    }

    if (isMountedRef.current) {
      setIsLoading(false);
    }
  };

  const verifyToken = useCallback(async (): Promise<void> => {
    if (!isMountedRef.current) return;

    const tokenValid = await postTokenVerify(token);
    if (!isMountedRef.current) return;

    if (!tokenValid) {
      // Said in the form (see below), next to the disabled button
      setIsValid(false);
    }
  }, [token]);

  useEffect(() => {
    verifyToken();
  }, [verifyToken]);

  return (
    <SplitPage image={clothesImage}>
      <div className="authForm">
        <header className="authForm__header">
          <h1 className="authForm__title">{t("login.setNewPassword")}</h1>
          <p className="authForm__subtitle">
            {t("login.setNewPasswordSubtitle")}
          </p>
        </header>

        {!isValid && (
          <Alert
            className="authForm__alert"
            type="error"
            showIcon
            message={t("login.linkNotValid")}
          />
        )}

        <Form<FormValues>
          name="form_newPassword"
          size="large"
          onFinish={submitHandler}
          requiredMark={false}
        >
          <Form.Item
            name="password"
            rules={[
              {
                required: true,
                message: t("login.pleaseInputNewPassword"),
              },
            ]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder={t("login.chooseNewPassword")}
              autoComplete="new-password"
              autoFocus
            />
          </Form.Item>

          <Form.Item
            name="confirm"
            dependencies={["password"]}
            hasFeedback
            rules={[
              {
                required: true,
                message: t("login.pleaseInputNewPassword"),
              },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue("password") === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(
                    new Error(t("login.passwordDoNotMatch")),
                  );
                },
              }),
            ]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder={t("login.pleaseConfirmNewPassword")}
              autoComplete="new-password"
            />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              className="authForm__submit"
              disabled={!isValid}
            >
              {isLoading ? (
                <SyncOutlined spin data-testid="loading-icon" />
              ) : isValid ? (
                t("login.updatePassword")
              ) : (
                t("login.linkNotValidAnymore")
              )}
            </Button>
          </Form.Item>

          <button
            type="button"
            className="authForm__link authForm__back"
            onClick={() => goHome({ replace: true })}
          >
            <ArrowLeftOutlined /> {t("login.goToLoginPage")}
          </button>
        </Form>
      </div>
    </SplitPage>
  );
};
