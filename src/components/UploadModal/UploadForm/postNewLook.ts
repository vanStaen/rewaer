import { notification } from "antd";
import { graphqlRequest } from "@helpers/api";
import { LookInput } from "@type/lookTypes";

interface AddLookResponse {
  data?: {
    addLook: {
      id: string;
    };
  };
  errors?: Array<{
    message: string;
  }>;
}

export async function postNewLook(
  lookInput: LookInput,
): Promise<AddLookResponse> {
  try {
    return await graphqlRequest<AddLookResponse>(
      `mutation ($lookInput: LookInputData!) {
        addLook(lookInput: $lookInput) {
          id
        }
      }`,
      { lookInput },
    );
  } catch (err) {
    notification.error({
      message: `Unauthenticated!`,
      placement: "bottomRight",
    });
    throw err;
  }
}
