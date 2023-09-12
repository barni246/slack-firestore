import { inject, Injectable } from '@angular/core';
import { Firestore } from '@angular/fire/firestore';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { Subject } from 'rxjs';
import { User } from 'src/models/user.class';

@Injectable({
  providedIn: 'root'
})
export class AccountServiceService {
  currentUser: any = [];
  currentBoolean: any = [];
  isIntro = true;
  imagePathService: any;
  loggedInUsers = [];
  firestore: Firestore = inject(Firestore);
  emailResetPassword = '';
  usersArray = [];

  private loggedInUser: User | null = null;
  private localStorageKey = 'loggedInUser';


  constructor() {
    const storedUser = localStorage.getItem(this.localStorageKey);
    if (storedUser) {
      this.loggedInUser = JSON.parse(storedUser);
    }
  }


  setLoggedInUser(user: User) {
    this.loggedInUser = user;
    localStorage.setItem(this.localStorageKey, JSON.stringify(user));
  }

  getLoggedInUser() {
    return this.loggedInUser.name;
  }

  clearLoggedInUser() {
    this.loggedInUser = null;
    localStorage.removeItem(this.localStorageKey);
  }


getEmail() {
    console.log('service klasse', this.emailResetPassword);

  }



  private meinBooleanSubject = new Subject<boolean>();  // Wenn die Variable true ist, wird <form> gesendet
  meinBoolean$ = this.meinBooleanSubject.asObservable();  // Wenn die Variable true ist, wird <form> gesendet
  setMeinBoolean(value: boolean) {   // Wenn die Variable true ist, wird <form> gesendet
    this.meinBooleanSubject.next(value);
  }

}



