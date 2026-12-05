import { action, makeObservable, observable } from "mobx";

import { toApiError } from "@helpers/errors";
import { getProfileInfo } from "./getProfileInfo.js";
import { postFremdPending } from "./postFremdPending.js";

export class ProfileStore {
  isLoading = true;
  error = null;
  id = null;
  userName = null;
  avatar = null;
  firstName = null;
  lastName = null;
  gender = null;
  friends = [];
  friendsPending = [];
  followers = [];
  followed = [];
  items = null;
  looks = null;
  inspirations = null;
  lastActive = null;
  profilSettings = null;
  filterIsPopingUp = false;

  constructor() {
    makeObservable(this, {
      isLoading: observable,
      error: observable,
      id: observable,
      userName: observable,
      avatar: observable,
      firstName: observable,
      lastName: observable,
      gender: observable,
      friends: observable,
      friendsPending: observable,
      followers: observable,
      followed: observable,
      lastActive: observable,
      profilSettings: observable,
      items: observable,
      looks: observable,
      inspirations: observable,
      filterIsPopingUp: observable,
      setIsLoading: action,
      setError: action,
      setid: action,
      setUserName: action,
      setAvatar: action,
      setFirstName: action,
      setLastName: action,
      setGender: action,
      setFriends: action,
      setFriendsPending: action,
      setFollowers: action,
      setFollowed: action,
      setLastActive: action,
      setProfilSettings: action,
      setLooks: action,
      setItems: action,
      setInspirations: action,
      setFilterIsPopingUp: action,
      fetchProfileData: action,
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

  setGender = (gender) => {
    this.gender = gender;
  };

  setFriends = (friends) => {
    this.friends = friends;
  };

  setFriendsPending = (friendsPending) => {
    this.friendsPending = friendsPending;
  };

  setFollowers = (followers) => {
    this.followers = followers;
  };

  setFollowed = (followed) => {
    this.followed = followed;
  };

  setLastActive = (lastActive) => {
    this.lastActive = lastActive;
  };

  setProfilSettings = (profilSettings) => {
    this.profilSettings = profilSettings;
  };

  setItems = (items) => {
    this.items = items;
  };

  setFilterIsPopingUp = (filterIsPopingUp) => {
    this.filterIsPopingUp = filterIsPopingUp;
  };

  setLooks = (looks) => {
    this.looks = looks;
  };

  setInspirations = (inspirations) => {
    this.inspirations = inspirations;
  };

  fetchProfileData = async (userName, loader = true) => {
    try {
      if (loader) {
        this.setError(null);
        this.setIsLoading(true);
      }
      if (userName) {
        this.setUserName(userName);
        const profileData = await getProfileInfo(userName);
        // A failed request for the pending friend requests must not keep the
        // profile from loading
        const pendingData =
          (await postFremdPending(parseInt(profileData.id))) ?? [];
        if (profileData) {
          const friendsNotPending = profileData.friends.filter((friend) => {
            const isPending = pendingData.findIndex(
              (pending) => pending.friendId === parseInt(friend.id),
            );
            if (isPending === -1) {
              return true;
            }
            return false;
          });
          this.setid(parseInt(profileData.id));
          this.setAvatar(profileData.avatar);
          this.setFirstName(profileData.firstName);
          this.setLastName(profileData.lastName);
          this.setFriends(friendsNotPending);
          this.setFriendsPending(pendingData);
          this.setFollowers(profileData.followers);
          this.setFollowed(profileData.followed);
          this.setGender(profileData.gender);
          this.setLooks(profileData.looks);
          this.setItems(profileData.items);
          this.setInspirations(profileData.inspirations ?? []);
          this.setLastActive(profileData.lastActive);
          this.setProfilSettings(JSON.parse(profileData.profilSettings));
        }
        this.setIsLoading(false);
        this.setError(null);
      }
    } catch (error) {
      console.error(error);
      this.setError(toApiError(error));
    }
  };
}

export const profileStore = new ProfileStore();
