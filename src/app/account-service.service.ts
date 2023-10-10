import { inject, Injectable } from '@angular/core';
import { Firestore } from '@angular/fire/firestore';
import { Subject } from 'rxjs';
import { User } from 'src/models/user.class'

@Injectable({
  providedIn: 'root'
})
export class AccountServiceService {
  firestore: Firestore = inject(Firestore);
  
  loggedInUser: User | null = null;
  localStorageKey = 'loggedInUser';
  localStorageKeyActive = 'userActivity';

  currentUser: any = [];
  currentBoolean: any = [];
  imagePathService: any = '';
  emailResetPassword: any = '';

  isIntro = true;
  // loggedInUsers = [];
  // usersArray = [];
  // firestoreLoggedInUsers: any = [];
  // firestoreLoggedInUsersImage: any = [];
  // getLoggedInUserName: string;
  // loggedInUsersArray = [];

  private meinBooleanSubject = new Subject<boolean>();  // Wenn die Variable true ist, wird <form> gesendet
  meinBoolean$ = this.meinBooleanSubject.asObservable();  // Wenn die Variable true ist, wird <form> gesendet

  constructor() {
    this.parseLoggedInUser();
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


  setMeinBoolean(value: boolean) {   // Wenn die Variable true ist, wird <form> account component gesendet
    this.meinBooleanSubject.next(value);
  }


  handleImageError(event: Event, fallbackUrl: string) {
    const image = event.target as HTMLImageElement;
    image.onerror = null;  // Remove the error handler to prevent looping in case the fallback also fails.
    image.src = fallbackUrl;
  }
}