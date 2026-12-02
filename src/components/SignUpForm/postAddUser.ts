import { fetchJson } from "@helpers/api";

export const postAddUser = (
  firstName: string,
  lastName: string,
  userName: string,
  email: string,
  password: string,
  language: string,
  honeypot: string,
): Promise<any> =>
  fetchJson(`/graphql`, "POST", {
    query: `mutation ( $firstName: String, 
                       $lastName: String, 
                       $userName: String, 
                       $email: String, 
                       $password: String,
                       $language: String,
                       $honeypot: String ) {
                addUser (
                    userInput: { 
                        firstName: $firstName, 
                        lastName: $lastName,
                        userName: $userName, 
                        email: $email, 
                        password: $password, 
                        language: $language,
                        honeypot: $honeypot,
                        }
                    ) {
                    id
                    email
                    }
                }`,
    variables: {
      firstName,
      lastName,
      userName,
      email,
      password,
      language,
      honeypot,
    },
  });
