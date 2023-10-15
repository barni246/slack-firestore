import { inject, Injectable } from '@angular/core';
import { collection, Firestore, getDocs, query, where } from '@angular/fire/firestore';
import { User } from 'src/models/user.class'

@Injectable({
  providedIn: 'root'
})
export class AccountServiceService {
  firestore: Firestore = inject(Firestore);

  loggedInUser: User | null = null;
  localStorageKey: string = 'loggedInUser';
  localStorageKeyActive: string = 'userActivity';

  imagePathService: any = '';
  emailResetPassword: any = '';

  playIntro: boolean = true;

  newUser: User = new User();
  policyAccepted: boolean = false;

  isNameValid: boolean = false;
  isNameEmpty: boolean = false;

  isEmailValid: boolean = false;
  isExistingEmail: boolean = false;

  showPassword: boolean = false;
  isPasswordValid: boolean = false;
  isPasswordEmpty: boolean = false;

  namePattern: RegExp = /^[a-zA-Z\süöäßÜÖÄ]*$/;
  emailPattern: RegExp = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  passwordPattern: RegExp = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d]{8,}$/;

  constructor() {
    this.parseLoggedInUser();
    this.newUser.avatarSrc = 'assets/img/none-profile.png';
  }


  /**
   * Parse and set the logged-in user from local storage.
   */
  parseLoggedInUser() {
    const storedUser = localStorage.getItem(this.localStorageKey);
    if (storedUser) {
      this.loggedInUser = JSON.parse(storedUser);
    } else {
      this.loggedInUser = null;
    }
  }


  /**
   * Store the logged-in user data into local storage.
   * @param {User} user - The user object to be set as the logged-in user.
   */
  setLoggedInUser(user: User) {
    this.loggedInUser = user;
    localStorage.setItem(this.localStorageKey, JSON.stringify(user));
  }


  /**
   * Retrieve the currently logged-in user data.
   */
  getLoggedInUser() {
    return this.loggedInUser || new User();
  }


  /**
   * Clear the logged-in user data from local storage and the application state.
   */
  clearLoggedInUser() {
    this.loggedInUser = null;
    localStorage.removeItem(this.localStorageKey);
    localStorage.removeItem(this.localStorageKeyActive);
  }


  /**
   * Handle image loading errors by setting a fallback image URL.
   * @param {Event} event - The event object from the error event.
   * @param {string} fallbackUrl - The URL of the fallback image.
   */
  handleImageError(event: Event, fallbackUrl: string) {
    const image = event.target as HTMLImageElement;
    image.onerror = null;  // Remove the error handler to prevent looping in case the fallback also fails.
    image.src = fallbackUrl;
  }


  /**
   * Check if the email entered during account creation is valid and not already in use.
   */
  async checkUserEmail() {
    this.isEmailValid = false;
    this.isExistingEmail = false;

    if (this.newUser.email === '' || !this.emailPattern.test(this.newUser.email)) {
      return;
    }

    const collRef = collection(this.firestore, "users");
    const q = query(collRef, where("email", "==", this.newUser.email));
    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
      this.isExistingEmail = true;
    } else {
      this.isEmailValid = true;
    }
  }


  /**
   * Validate the user's password based on predefined patterns.
   */
  checkUserPassword() {
    this.isPasswordValid = false;
    this.isPasswordEmpty = false;
    if (this.passwordPattern.test(this.newUser.password)) {
      this.isPasswordValid = true;
    }
    if (this.newUser.password === '') {
      this.isPasswordEmpty = true;
    }
  }


  /**
   * Validate the username based on predefined patterns.
   */
  checkUserName() {
    this.isNameValid = false;
    this.isNameEmpty = false;
    if (this.namePattern.test(this.newUser.name)) {
      this.isNameValid = true;
    }
    if (this.newUser.name === '') {
      this.isNameEmpty = true;
    }
  }


  /**
   * Reset the new user object and policy acceptance flag.
   */
  resetNewUser() {
    this.newUser = new User();
    this.policyAccepted = false;
  }
}