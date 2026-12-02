import { notification } from "antd";
import { graphqlRequest } from "@helpers/api";
import { ItemInput } from "@type/itemTypes";

interface AddItemResponse {
  data?: {
    addItem: {
      id: string;
    };
  };
  errors?: Array<{
    message: string;
  }>;
}

export async function postNewItem(
  itemInput: ItemInput,
): Promise<AddItemResponse> {
  try {
    return await graphqlRequest<AddItemResponse>(
      `mutation ($itemInput: ItemInputData!) {
        addItem(itemInput: $itemInput) {
          id
        }
      }`,
      { itemInput },
    );
  } catch (err) {
    notification.error({
      message: `Unauthenticated!`,
      placement: "bottomRight",
    });
    throw err;
  }
}
