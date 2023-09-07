import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { User } from 'src/models/user.class';
import { AccountServiceService } from '../account-service.service';
import { Firestore, collection, getDocs, setDoc } from '@angular/fire/firestore';
import { updateDoc, doc,  getDoc} from 'firebase/firestore';
import { CredentialResponse, PromptMomentNotification } from 'google-one-tap';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  isIntro = true;
  user = new User();
  firestore: Firestore = inject(Firestore);

  googleEmail: string;
  googleFirstName: string;
  googleLastName: string;
  googlePicSrc: string;
  generatedPassword: string;

  public clientId = "136417201224-s82t0jk6btp5001rqj6vohm4pkdlfgdn.apps.googleusercontent.com";


  constructor(public accountService: AccountServiceService, private router: Router, private ref: ChangeDetectorRef) {
    this.isIntro = accountService.isIntro;
   //this.accountService.getLoggedUsers();
  }

  checkIntro() {
    this.isIntro = false;
  }

  async login() {
    const email = this.user.email; // E-Mail-Adresse aus dem Eingabefeld
    const password = this.user.password; // Passwort aus dem Eingabefeld
  
    if (email && password) {
      // Überprüfen, ob beide Eingabefelder ausgefüllt sind

      const collRef = collection(this.firestore, "users");
      const querySnapshot = await getDocs(collRef);
  
      let userFound = false; // Eine Flagge, um zu überprüfen, ob der Benutzer gefunden wurde
  
      querySnapshot.forEach(async (queryDocSnapshot) => {
        const userData = queryDocSnapshot.data() as User;
  
        if (userData.email === email) {
          // Wenn die E-Mail-Adresse in der Datenbank gefunden wurde
          userFound = true;
  
          // Überprüfe das Passwort
          if (userData.password === password) {
            // Das Passwort stimmt überein, der Benutzer ist erfolgreich angemeldet
            console.log('Erfolgreich angemeldet:', userData);
  
            // Das Firestore-Dokument aktualisieren, um loggedIn auf true zu setzen
            const userDocRef = doc(this.firestore, 'user', queryDocSnapshot.id);
            await updateDoc(userDocRef, {
              loggedIn: true
            });
  
            // Daten des Benutzers aus Firestore abrufen
            const userDoc = await getDoc(userDocRef);
            const updatedUserData = userDoc.data() as User;
  
            // Ausloggen der Benutzerdaten auf die Konsole ausgeben
            console.log('Benutzerdaten nach dem Einloggen:', updatedUserData);
  
            // Füge die Benutzerdaten dem JSON-Array in der Serviceklasse hinzu
           
          } else {
            // Das Passwort stimmt nicht überein
            console.log('Falsches Passwort');
          }
        }
      });
  
      if (!userFound) {
        // Der Benutzer mit der angegebenen E-Mail-Adresse wurde nicht gefunden
        console.log('Benutzer ist nicht vorhanden!');
      }
    } else {
      // Wenn nicht beide Eingabefelder ausgefüllt sind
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
}