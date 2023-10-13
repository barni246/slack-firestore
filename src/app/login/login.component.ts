import { Component, inject } from '@angular/core';
import { User } from 'src/models/user.class';
import { AccountServiceService } from '../account-service.service';
import { Firestore, collection, getDocs, query, where } from '@angular/fire/firestore';
import { updateDoc, doc, getDoc } from 'firebase/firestore';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  firestore: Firestore = inject(Firestore);

  playIntro: boolean = true;
  user: User = new User();
  emailExists: boolean = false;
  isEmailValid: boolean = false;
  emailPattern: RegExp = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  showPassword: boolean = false;
  passwordExists: boolean = false;
  isPasswordValid: boolean = false;

  constructor(
    public accountService: AccountServiceService,
    private router: Router) {
    this.playIntro = accountService.playIntro;
  }

  cancelIntro() {
    this.playIntro = false;
  }


  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }


  async checkUserEmail() {
    this.isEmailValid = false;

    if (this.user.email === '' || !this.emailPattern.test(this.user.email)) {
      return;
    }

    const collRef = collection(this.firestore, "users");
    const q = query(collRef, where("email", "==", this.user.email));
    const querySnapshot = await getDocs(q);
    this.emailExists = !querySnapshot.empty;

    if (this.emailExists) {
      this.isEmailValid = true;
    }
  }


  async checkUserPassword() {
    this.isPasswordValid = false;

    if (this.user.password === '' || this.user.email === '' || !this.emailPattern.test(this.user.email)) {
      return;
    }

    const collRef = collection(this.firestore, "users");
    const q = query(collRef, where("email", "==", this.user.email));
    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
      const userData = querySnapshot.docs[0].data() as User;

      if (userData.password === this.user.password) {
        this.isPasswordValid = true;
      }
    }
  }


  async login() {
    const email = this.user.email;
    const password = this.user.password;

    if (email && password) {
      const collRef = collection(this.firestore, "users");
      const querySnapshot = await getDocs(collRef);

      querySnapshot.forEach(async (queryDocSnapshot) => {
        const userData = queryDocSnapshot.data() as User;

        if (userData.email === email) {
          if (userData.password === password) {
            console.log('Erfolgreich angemeldet');
            const userDocRef = doc(this.firestore, 'users', queryDocSnapshot.id);
            await updateDoc(userDocRef, {
              loggedIn: true,
              isActive: true
            });
            const userDoc = await getDoc(userDocRef);
            const updatedUserData = userDoc.data() as User;
            this.accountService.setLoggedInUser(updatedUserData);
            this.router.navigate(['/main']);
          }
        }
      });
    }
  }


  goToGoogleLogin() {
    window.location.href = '/google-login';
  }


  /**
   * Executes the login as guest with a special id and navigates to the mainpage
   */
  async guestLogin() {
    const guestID = 'ENbhuJkGlQAtqOEKeWw3';
    const userDocRef = doc(this.firestore, 'users', guestID);
    await updateDoc(userDocRef, {
      loggedIn: true,
      isActive: true
    });
    const userDoc = await getDoc(userDocRef);
    const updatedUserData = userDoc.data() as User;
    this.accountService.setLoggedInUser(updatedUserData);
    this.router.navigate(['/main']);
  }
}