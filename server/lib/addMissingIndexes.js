/**
 * Indexes the queries of the profile rely on: the looks, items and
 * inspirations of a user, and their friends, followers and followed. And
 * the conversations with rewaer, of a user or a visitor, and their messages.
 * `users.userName` needs none: its unique constraint is one.
 */
export const ADDED_INDEXES = [
  { table: "items", fields: ["userId", "active", "status"] },
  { table: "looks", fields: ["userId", "active"] },
  { table: "inspirations", fields: ["userId", "private"] },
  { table: "usersfriends", fields: ["userId", "friendId"] },
  { table: "usersfriends", fields: ["friendId"] },
  { table: "usersfollowers", fields: ["followerId"] },
  { table: "usersfollowers", fields: ["followedId"] },
  { table: "contactmessages", fields: ["conversationId"] },
  { table: "contactconversations", fields: ["userId"] },
  { table: "contactconversations", fields: ["visitorEmail"] },
];

const indexName = ({ table, fields }) =>
  `${table}_${fields.map((field) => field.toLowerCase()).join("_")}`;

const fieldNames = (index) =>
  (index.fields ?? []).map((field) => field.attribute ?? field.name ?? field);

/** An existing index already starts with these columns */
const isCovered = (existing, fields) =>
  existing.some((index) => {
    const names = fieldNames(index);
    return fields.every((field, position) => names[position] === field);
  });

/**
 * `sequelize.sync()` does not add indexes to existing tables: this adds the
 * missing ones. Idempotent: an index is left out when one with its name, or
 * one starting with the same columns, already exists. Returns the names of
 * the added indexes.
 */
export const addMissingIndexes = async (
  queryInterface,
  addedIndexes = ADDED_INDEXES,
) => {
  const added = [];
  const existingByTable = {};
  for (const index of addedIndexes) {
    existingByTable[index.table] ??= await queryInterface.showIndex(
      index.table,
    );
    const existing = existingByTable[index.table];
    const name = indexName(index);
    if (
      existing.some((other) => other.name === name) ||
      isCovered(existing, index.fields)
    ) {
      continue;
    }
    await queryInterface.addIndex(index.table, index.fields, { name });
    existing.push({
      name,
      fields: index.fields.map((attribute) => ({ attribute })),
    });
    added.push(name);
  }
  return added;
};
