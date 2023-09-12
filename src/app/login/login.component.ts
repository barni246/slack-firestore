import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { User } from 'src/models/user.class';
import { AccountServiceService } from '../account-service.service';
import { Firestore, collection, getDocs, setDoc } from '@angular/fire/firestore';
import { updateDoc, doc, getDoc, onSnapshot, addDoc, deleteDoc } from 'firebase/firestore';
import { CredentialResponse, PromptMomentNotification } from 'google-one-tap';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit {
  isIntro = true;
  user = new User();
  isEmailExist: boolean = false;
  isPasswordExist: boolean = false;
  firestore: Firestore = inject(Firestore);
  isEmailValid: boolean = false;
  isPasswordValid: boolean = false;
  googleEmail: string;
  googleFirstName: string;
  googleLastName: string;
  googlePicSrc: string;
  generatedPassword: string;

  public clientId = "136417201224-s82t0jk6btp5001rqj6vohm4pkdlfgdn.apps.googleusercontent.com";


  constructor(public accountService: AccountServiceService, private router: Router, private ref: ChangeDetectorRef) {
    this.isIntro = accountService.isIntro;
  }


  ngOnInit(): void {
    this.getLoggedInUsers();
    this.initializeFirestoreListener();
    console.log('this.accountService.usersArray: ', this.accountService.usersArray);
  }



  checkIntro() {
    this.isIntro = false;
  }

  async checkUserEmail() {
    const collRef = collection(this.firestore, "users");
    const querySnapshot = await getDocs(collRef);
    this.isEmailExist = querySnapshot.docs.some((doc) => {
      const userData = doc.data() as User;
      return userData.email === this.user.email;
    });
    if (this.isEmailExist) {
      this.isEmailValid = true;
    } else {
      this.isEmailValid = false;
    }
  }


  async checkUserPassword() {
    const collRef = collection(this.firestore, "users");
    const querySnapshot = await getDocs(collRef);
    this.isPasswordExist = querySnapshot.docs.some((doc) => {
      const userData = doc.data() as User;
      return userData.password === this.user.password;
    });

    if (this.isPasswordExist) {
      this.isPasswordValid = true;
    } else {
      this.isPasswordValid = false;
    }
  }



  async login() {
    const email = this.user.email;
    const password = this.user.password;

    if (email && password) {
      const collRef = collection(this.firestore, "users");
      const querySnapshot = await getDocs(collRef);

      let userFound = false;

      querySnapshot.forEach(async (queryDocSnapshot) => {
        const userData = queryDocSnapshot.data() as User;

        if (userData.email === email) {
          userFound = true;

          if (userData.password === password) {
            console.log('Erfolgreich angemeldet:', userData);

            const userDocRef = doc(this.firestore, 'users', queryDocSnapshot.id);
            await updateDoc(userDocRef, {
              loggedIn: true
            });
            this.router.navigate(['/main']);
            const userDoc = await getDoc(userDocRef);
            const updatedUserData = userDoc.data() as User;
            console.log('Benutzerdaten nach dem Einloggen:', updatedUserData);


          } else {
            console.log('Falsches Passwort');
          }
        }
      });

      if (!userFound) {
        console.log('Benutzer ist nicht vorhanden!');
      }
    } else {
      console.log('Bitte füllen Sie beide Eingabefelder aus.');
    }

  }


  initializeGoogleLogin(): void {
    console.log('yes');
    this.ref.detectChanges();
    // @ts-ignore
    window.onGoogleLibraryLoad = () => {
      // @ts-ignore
      google.accounts.id.initialize({
        client_id: this.clientId,
        callback: this.handleCredentialResponse.bind(this),
        auto_select: false,
        cancel_on_tap_outside: true
      });
      // @ts-ignore
      google.accounts.id.renderButton(
        // @ts-ignore
        document.getElementById("buttonDiv"),
        { theme: "outline", size: "large", width: "100%" }
      );
      // @ts-ignore
      google.accounts.id.prompt((notification: PromptMomentNotification) => { });
    };
  }

  async handleCredentialResponse(response: CredentialResponse) {
    if (!response || typeof response.credential !== 'string') {
      console.error('Invalid JWT token:', response);
      return;
    } else {
      const decodedPayload = this.decodeJWT(response.credential);

      this.googleEmail = decodedPayload.email;
      this.googleFirstName = decodedPayload.given_name;
      this.googleLastName = decodedPayload.family_name;
      this.googlePicSrc = decodedPayload.picture;

      await this.googleLogin();
    }
  }

  decodeJWT(JWT: string) {
    const [headerEncoded, payloadEncoded] = JWT.split('.');
    if (!headerEncoded || !payloadEncoded) {
      console.error('Invalid JWT format:', JWT);
      return null;
    }
    const payloadDecoded = atob(payloadEncoded.replace(/-/g, '+').replace(/_/g, '/'));
    const payload = JSON.parse(payloadDecoded);
    return payload;
  }

  async googleLogin() {
    const collRef = collection(this.firestore, "users");
    const querySnapshot = await getDocs(collRef);
    let userFound = false;
    querySnapshot.forEach(async (queryDocSnapshot) => {
      const userData = queryDocSnapshot.data() as User;

      if (userData.email === this.googleEmail) {
        console.log('yes');
        userFound = true;
        const userDocRef = doc(this.firestore, "users", queryDocSnapshot.id);
        await updateDoc(userDocRef, {
          loggedIn: true
        });

        const userDoc = await getDoc(userDocRef);
        const updatedUserData = userDoc.data() as User;
        console.log('Benutzerdaten nach dem Einloggen:', updatedUserData);
      }
    });
    if (!userFound) {
      await this.createNewUserFromGoogleData();
    } else {
      this.router.navigate(['/main']);
    }
  }

  async createNewUserFromGoogleData() {
    this.generatePassword();

    const collRef = collection(this.firestore, "users");
    const newUserDocRef = doc(collRef);
    await setDoc(newUserDocRef, {
      email: this.googleEmail,
      firstName: this.googleFirstName,
      lastName: this.googleLastName,
      password: this.generatedPassword,
      picSrc: this.googlePicSrc,
      loggedIn: false,
      isActive: false,
      // chanel: '',
      // profile: this.accountService.imagePathService
    });

    const userDoc = await getDoc(newUserDocRef);
    const updatedUserData = userDoc.data() as User;
    console.log('Benutzerdaten nach dem Einloggen:', updatedUserData);

    this.router.navigate(['/main']);
  }

  generatePassword() {
    const specialCharacters = '!@#$%^&*()_-+=<>?';
    const numbers = '0123456789';
    const uppercaseLetters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const lowercaseLetters = 'abcdefghijklmnopqrstuvwxyz';
    const allCharacters = specialCharacters + numbers + uppercaseLetters + lowercaseLetters;

    // Ensure at least one character from each category is included
    let password = [
      specialCharacters[Math.floor(Math.random() * specialCharacters.length)],
      numbers[Math.floor(Math.random() * numbers.length)],
      uppercaseLetters[Math.floor(Math.random() * uppercaseLetters.length)],
      lowercaseLetters[Math.floor(Math.random() * lowercaseLetters.length)]
    ].join('');

    // Fill the rest of the password length
    for (let i = 4; i < 12; i++) {
      password += allCharacters[Math.floor(Math.random() * allCharacters.length)];
    }

    this.generatedPassword = password.split('').sort(() => 0.5 - Math.random()).join(''); // Shuffle the password
  }



  async getLoggedInUsers() {
    const collRef = collection(this.firestore, "users");

    try {
      const querySnapshot = await getDocs(collRef);
      querySnapshot.forEach((doc) => {
        const userData = doc.data() as User;
        const documentId = doc.id;
        //console.log('Dokument ID:', documentId);
        //console.log('User Data:', userData);

        // Überwache Änderungen an der Eigenschaft "loggedIn"
        const loggedInListener = onSnapshot(doc.ref, (snapshot) => {
          const loggedInValue = snapshot.data()?.['loggedIn'];
          if (loggedInValue !== undefined) {
            if (loggedInValue) {
              console.log(`Benutzer ${userData.name} ist eingeloggt!`);
            } else {
              console.log(`Benutzer ${userData.name} ist ausgeloggt!`);

            }
          }
        });


      });
    } catch (error) {
      console.error('Fehler beim Abrufen der Benutzerdaten:', error);
    }
  }



  initializeFirestoreListener() {
    const collRef = collection(this.firestore, "users");

    const unsubscribe = onSnapshot(collRef, (snapshot) => {
      snapshot.docChanges().forEach((change) => {
        const docData = change.doc.data();
        const userId = change.doc.id;

        switch (change.type) {
          case "added":
            // Wenn ein neues Dokument hinzugefügt wurde
            this.accountService.usersArray.push({ id: userId, ...docData });
            break;
          case "modified":
            // Wenn ein Dokument geändert wurde
            const userIndex = this.accountService.usersArray.findIndex((user) => user.id === userId);
            if (userIndex !== -1) {
              this.accountService.usersArray[userIndex] = { id: userId, ...docData };
            }
            break;
          case "removed":
            // Wenn ein Dokument entfernt wurde
            const removedIndex = this.accountService.usersArray.findIndex((user) => user.id === userId);
            if (removedIndex !== -1) {
              this.accountService.usersArray.splice(removedIndex, 1);
            }
            break;
        }
      });
    });

    // Rückgabefunktion, um den Echtzeit-Listener später zu deaktivieren
    return unsubscribe;
  }







}