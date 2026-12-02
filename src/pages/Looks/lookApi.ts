import { graphqlRequest } from "@helpers/api";

/** Partially updates a look: only the fields present in `lookInput` are changed. */
export const updateLook = (
  id: number | string,
  lookInput: Record<string, unknown>,
) =>
  graphqlRequest(
    `mutation ($id: ID!, $lookInput: LookInputData!) {
      updateLook(lookId: $id, lookInput: $lookInput) { id }
    }`,
    { id, lookInput },
  );

export const deleteLook = (id: number | string) =>
  graphqlRequest(
    `mutation ($id: ID!) {
      deleteLook(lookId: $id)
    }`,
    { id },
  );
