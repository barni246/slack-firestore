import { Injectable } from '@angular/core';
import { Firestore, collection, onSnapshot } from '@angular/fire/firestore';
import { BehaviorSubject, Observable } from 'rxjs';
import { User } from 'src/models/user.class';

@Injectable({
  providedIn: 'root'
})
export class UsersCollectionService {
  // colorBlue = false;
  // colorGreen = false;
  // colorGray = false;
  // currentEmail:any;
  // status:string;

  // private userDataJsonSubject = new BehaviorSubject<User[]>([]);
  // userData$: Observable<User[]> = this.userDataJsonSubject.asObservable();

  // constructor(private firestore: Firestore) {
  //   this.initializeUserData();
  // }


  // /**
  //  * Subscribes to the user data for the status.
  //  */
  // initializeUserData() {
  //   const collRef = collection(this.firestore, 'users');

  //   onSnapshot(collRef, (querySnapshot) => {
  //     const userDataArray: User[] = [];
  //     querySnapshot.forEach((docSnapshot) => {
  //       const userData = docSnapshot.data() as User;
  //       userDataArray.push(userData);
  //     });
  //     this.userDataJsonSubject.next(userDataArray);
  //   });
  // }
}