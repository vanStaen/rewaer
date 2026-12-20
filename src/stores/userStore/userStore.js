import { action, makeObservable, observable } from "mobx";

import defaultEmailSettings from "./defaultEmailSettings.json";
import defaultProfilSettings from "./defaultProfilSettings.json";
import { getUserInfo } from "./getUserInfo.js";
import { getPending } from "./getPending.js";
import { getFriendRequests } from "./getFriendRequests.js";
import { updateSettings } from "./userApi.ts";
import { getBlockedUsers } from "../../helpers/moderationApi.ts";

/** Profile setting: false until a new user chose their wardrobe */
export const WARDROBE_CHOSEN = "wardrobeChosen";

export class UserStore {
  isLoading = true;
  error = null;
  id = null;
  email = null;
  userName = null;
  avatar = null;
  firstName = null;
  lastName = null;
  emailSettings = defaultEmailSettings;
  profilSettings = defaultProfilSettings;
  language = "en";
  gender = null;
  friends = [];
  friendsPending = [];
  /** Friend requests other users sent to the current user */
  friendRequests = [];
  followers = [];
  followed = [];
  blockedUsers = [];
  /** @type {string[]} The emojis used the most in messages, most used first */
  favoriteEmojis = [];
  lastActive = null;
  archived = null;
  /** @type {number | null} */
  usernameChange = null;

  constructor() {
    makeObservable(this, {
      isLoading: observable,
      error: observable,
      id: observable,
      email: observable,
      userName: observable,
      avatar: observable,
      firstName: observable,
      lastName: observable,
      emailSettings: observable,
      profilSettings: observable,
      language: observable,
      gender: observable,
      friends: observable,
      friendsPending: observable,
      friendRequests: observable,
      blockedUsers: observable,
      favoriteEmojis: observable,
      lastActive: observable,
      archived: observable,
      usernameChange: observable,
      setIsLoading: action,
      setError: action,
      setid: action,
      setEmail: action,
      setUserName: action,
      setAvatar: action,
      setFirstName: action,
      setLastName: action,
      setEmailSettings: action,
      setProfilSettings: action,
      setLanguage: action,
      setGender: action,
      setFriends: action,
      setFriendsPending: action,
      setFriendRequests: action,
      setFollowers: action,
      setFollowed: action,
      setLastActive: action,
      setArchived: action,
      setUsernameChange: action,
      setFavoriteEmojis: action,
      fetchUserData: action,
      setBlockedUsers: action,
      fetchBlockedUsers: action,
    });
  }

  setIsLoading = (isLoading) => {
    this.isLoading = isLoading;
  };

  setError = (error) => {
    this.error = error;
  };

  setid = (id) => {
    this.id = id;
  };

  setEmail = (email) => {
    this.email = email;
  };

  setUserName = (userName) => {
    this.userName = userName;
  };

  setAvatar = (avatar) => {
    this.avatar = avatar;
  };

  setFirstName = (firstName) => {
    this.firstName = firstName;
  };

  setLastName = (lastName) => {
    this.lastName = lastName;
  };

  setEmailSettings = (emailSettings) => {
    this.emailSettings = emailSettings;
  };

  setProfilSettings = (profilSettings) => {
    this.profilSettings = profilSettings;
  };

  setLanguage = (language) => {
    this.language = language;
  };

  setGender = (gender) => {
    this.gender = gender;
  };

  setFriends = (friends) => {
    this.friends = friends;
  };

  setFriendsPending = (friendsPending) => {
    this.friendsPending = friendsPending;
  };

  setFriendRequests = (friendRequests) => {
    this.friendRequests = friendRequests;
  };

  setLastActive = (lastActive) => {
    this.lastActive = lastActive;
  };

  setArchived = (archived) => {
    this.archived = archived;
  };

  setUsernameChange = (usernameChange) => {
    this.usernameChange = usernameChange;
  };

  setFavoriteEmojis = (favoriteEmojis) => {
    this.favoriteEmojis = favoriteEmojis;
  };

  setFollowers = (followers) => {
    this.followers = followers;
  };

  setFollowed = (followed) => {
    this.followed = followed;
  };

  setBlockedUsers = (blockedUsers) => {
    this.blockedUsers = blockedUsers;
  };

  /** Whether the logged-in user blocked the user `id` */
  hasBlocked = (id) =>
    id !== null &&
    id !== undefined &&
    this.blockedUsers.some((user) => Number(user.id) === Number(id));

  fetchBlockedUsers = async () => {
    try {
      this.setBlockedUsers(await getBlockedUsers());
    } catch (error) {
      console.error(error);
    }
  };

  fetchUserData = async (loader = true) => {
    try {
      if (loader) {
        this.setIsLoading(true);
      }
      const userData = await getUserInfo();
      // A failed request for the pending friend requests must not keep the
      // user from loading: without an id, the app treats them as a visitor
      const pendingData = (await getPending()) ?? [];
      const friendRequestsData = (await getFriendRequests()) ?? [];
      if (userData) {
        const friendsNotPending = userData.friends.filter((friend) => {
          const isPending = pendingData.findIndex(
            (pending) => pending.friendId === parseInt(friend.id),
          );
          if (isPending === -1) {
            return true;
          }
          return false;
        });
        this.setid(parseInt(userData.id));
        this.setEmail(userData.email);
        this.setUserName(userData.userName);
        this.setAvatar(userData.avatar);
        this.setFirstName(userData.firstName);
        this.setLastName(userData.lastName);
        this.setFriends(friendsNotPending);
        this.setFriendsPending(pendingData);
        this.setFriendRequests(friendRequestsData);
        this.setFollowers(userData.followers);
        this.setFollowed(userData.followed);
        this.setLastActive(userData.lastActive);
        this.setLanguage(userData.language);
        this.setGender(userData.gender);
        this.setUsernameChange(userData.usernameChange);
        this.setArchived(userData.archived);
        this.setFavoriteEmojis(userData.favoriteEmojis ?? []);
        this.fetchBlockedUsers();

        if (
          userData.profilSettings === "{}" ||
          userData.emailSettings === "{}"
        ) {
          // First login: the settings were never saved. The user is asked
          // which wardrobe suits them (see WardrobePrompt)
          const firstProfilSettings = {
            ...defaultProfilSettings,
            [WARDROBE_CHOSEN]: false,
          };
          this.setEmailSettings(defaultEmailSettings);
          this.setProfilSettings(firstProfilSettings);
          updateSettings(defaultEmailSettings, firstProfilSettings);
        } else {
          this.setEmailSettings(JSON.parse(userData.emailSettings));
          this.setProfilSettings(JSON.parse(userData.profilSettings));
        }
      }
      this.setIsLoading(false);
      this.setError(null);
    } catch (error) {
      this.setError(error);
    }
  };
}

export const userStore = new UserStore();
