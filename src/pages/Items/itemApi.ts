import { graphqlRequest } from "@helpers/api";

/** Partially updates an item: only the fields present in `itemInput` are changed. */
export const updateItem = (
  id: number | string,
  itemInput: Record<string, unknown>,
) =>
  graphqlRequest(
    `mutation ($id: ID!, $itemInput: ItemInputData!) {
      updateItem(itemId: $id, itemInput: $itemInput) { id }
    }`,
    { id, itemInput },
  );

export const deleteItem = (id: number | string) =>
  graphqlRequest(
    `mutation ($id: ID!) {
      deleteItem(itemId: $id)
    }`,
    { id },
  );
