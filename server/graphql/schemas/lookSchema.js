export const Look = `
type Look {
    id: ID!
    userId: Int!
    title: String
    mediaId: String
    originalMediaId: String
    itemMediaIds: [String]
    category: String
    season: String
    items: [Int]
    active: Boolean!
    favorite: Boolean!
    private: Boolean
    likes: [Int]
    dislikes: [Int]
    createdAt: Float!
    udpatedAt: Float!
    user: User
}`;

/** Likes and dislikes of a look or item, after a reaction */
export const Reactions = `
type Reactions {
    likes: [Int]!
    dislikes: [Int]!
}`;

export const LookInputData = `
input LookInputData {
    title: String
    mediaId: String
    originalMediaId: String
    category: String
    season: String
    items: [Int]
    active: Boolean
    favorite: Boolean
    private: Boolean
}`;

export const LookQueries = `
    getLooks: [Look]
`;

export const LookMutations = `
    addLook(lookInput: LookInputData!): Look!
    updateLook(lookId: ID!, lookInput: LookInputData!): Look!
    deleteLook(lookId: ID!): Boolean!
    reactLook(lookId: ID!, reaction: String): Reactions!
`;
