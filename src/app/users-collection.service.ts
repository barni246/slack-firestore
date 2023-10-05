import { Injectable } from '@angular/core';
import { Firestore, collection, onSnapshot } from '@angular/fire/firestore';
import { BehaviorSubject, Observable } from 'rxjs';
import { User } from 'src/models/user.class';

@Injectable({
  providedIn: 'root'
})
export class UsersCollectionService {

  colorBlue = false;
  colorGreen = false;
  colorGray = false;
  currentEmail:any;
  status:string;

  private userDataJsonSubject = new BehaviorSubject<User[]>([]);
  userData$: Observable<User[]> = this.userDataJsonSubject.asObservable();

  constructor(private firestore: Firestore) {
    this.initializeUserData();
  }

  initializeUserData() {
    const collRef = collection(this.firestore, 'users');

    onSnapshot(collRef, (querySnapshot) => {
      const userDataArray: User[] = [];

      querySnapshot.forEach((docSnapshot) => {
        const userData = docSnapshot.data() as User;
        userDataArray.push(userData);
      });

      this.userDataJsonSubject.next(userDataArray);
      //console.log('userDataArray', userDataArray);
    });
  }

  statusCheck() {
    this.userData$.subscribe((data) => {
      const user = data.find((element) => element.email === this.currentEmail);
      if (user) {
        this.colorGreen = user.loggedIn && !user.isActive;
        this.colorBlue = user.loggedIn && user.isActive;
        this.colorGray = !user.loggedIn && !user.isActive;
        this.getStatusUser();
      }
    });
  }

  getStatusUser() {
    if (this.colorGreen) {
      this.status = 'Online';
    } if (this.colorBlue) {
      this.status = 'Active';
    } if (this.colorGray) {
      this.status = 'Offline';
    }
  }
}
