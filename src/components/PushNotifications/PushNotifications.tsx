import { useEffect } from "react";
import { observer } from "mobx-react";
import { useNavigate } from "react-router-dom";

import { authStore } from "@stores/authStore/authStore";
import { registerForPush } from "@helpers/pushNotifications";

/**
 * Turns on the push notifications of the iOS app once the user is logged
 * in, and opens the page of a push the user taps. Renders nothing.
 */
export const PushNotifications = observer(() => {
  const navigate = useNavigate();
  const { hasAccess } = authStore;

  useEffect(() => {
    if (hasAccess) registerForPush(navigate);
  }, [hasAccess, navigate]);

  return null;
});
