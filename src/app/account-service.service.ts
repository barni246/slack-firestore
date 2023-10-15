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

  // currentUser: any = [];
  imagePathService: any = '';
  emailResetPassword: any = 'info@reiner.com';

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


  parseLoggedInUser() {
    const storedUser = localStorage.getItem(this.localStorageKey);
    if (storedUser) {
      this.loggedInUser = JSON.parse(storedUser);
    } else {
      this.loggedInUser = null;
    }
  }


  setLoggedInUser(user: User) {
    this.loggedInUser = user;
    localStorage.setItem(this.localStorageKey, JSON.stringify(user));
  }


  getLoggedInUser() {
    return this.loggedInUser || new User();
  }


  clearLoggedInUser() {
    this.loggedInUser = null;
    localStorage.removeItem(this.localStorageKey);
    localStorage.removeItem(this.localStorageKeyActive);
  }


  handleImageError(event: Event, fallbackUrl: string) {
    const image = event.target as HTMLImageElement;
    image.onerror = null;  // Remove the error handler to prevent looping in case the fallback also fails.
    image.src = fallbackUrl;
  }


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

  resetNewUser() {
    this.newUser = new User();
    this.policyAccepted = false;
  }
}