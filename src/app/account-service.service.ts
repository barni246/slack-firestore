import { inject, Injectable } from '@angular/core';
import { Firestore } from '@angular/fire/firestore';
import { collection, getDocs, query, where } from 'firebase/firestore';
import {Subject } from 'rxjs';
import { User } from 'src/models/user.class';

@Injectable({
  providedIn: 'root'
})
export class AccountServiceService {
  currentUser: any = [];
  currentBoolean: any = [];
  isIntro = true;
  imagePathService:any;
  loggedInUsers = [];
  firestore: Firestore = inject(Firestore);

 

 


  // async getLoggedUsers() {
  //   const collRef = collection(this.firestore, "users");
  
  //   try {
  //     // Führe eine Abfrage durch, um nur Dokumente mit isLogged === true zu erhalten
  //     const querySnapshot = await getDocs(query(collRef, where("loggedIn", "==", true)));
  
  //     // Durchlaufe die Ergebnisse der Abfrage
  //     querySnapshot.forEach((doc) => {
  //       // Rufe die Benutzerdaten aus dem aktuellen Dokument ab und interpretiere sie als "User"-Objekt
  //       const userData = doc.data() as User;
  
  //       // Rufe die eindeutige ID des aktuellen Dokuments ab
  //       const documentId = doc.id;
  //      // console.log('Dokument ID:', documentId);
  //       console.log('Eingeloggte Benutzer:', userData);
  //     });
  //   } catch (error) {
  //     console.error('Fehler beim Abrufen der Benutzerdaten:', error);
  //   }
  // }



  async getLoggedUsers() {
    const collRef = collection(this.firestore, "users");
    const loggedUsers: User[] = []; // Ein Array für die eingeloggten Benutzer
  
    try {
      // Führe eine Abfrage durch, um nur Dokumente mit loggedIn === true zu erhalten
      const querySnapshot = await getDocs(query(collRef, where("loggedIn", "==", true)));
  
      // Durchlaufe die Ergebnisse der Abfrage
      querySnapshot.forEach((doc) => {
        // Rufe die Benutzerdaten aus dem aktuellen Dokument ab und interpretiere sie als "User"-Objekt
        const userData = doc.data() as User;
  
        // Füge den Benutzer zum Array der eingeloggten Benutzer hinzu
        loggedUsers.push(userData);
      });
  
      // Gib das Array der eingeloggten Benutzer auf die Konsole aus
      console.log('Eingeloggte Benutzer:', loggedUsers);
    } catch (error) {
      console.error('Fehler beim Abrufen der Benutzerdaten:', error);
    }
  }
  





  private meinBooleanSubject = new Subject<boolean>();  // Wenn die Variable true ist, wird <form> gesendet
  meinBoolean$ = this.meinBooleanSubject.asObservable();  // Wenn die Variable true ist, wird <form> gesendet
  setMeinBoolean(value: boolean) {   // Wenn die Variable true ist, wird <form> gesendet
    this.meinBooleanSubject.next(value);
  }

}






