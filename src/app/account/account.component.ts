import { Component, OnInit, inject } from '@angular/core';
import { Firestore, collection, doc, getDoc, getDocs, setDoc } from '@angular/fire/firestore';
import { User } from 'src/models/user.class';
import { NgForm } from '@angular/forms';

@Component({
  selector: 'app-account',
  templateUrl: './account.component.html',
  styleUrls: ['./account.component.scss']
})
export class AccountComponent {

  loggedIn!: boolean;
  isEmailExist: boolean = false;
  isPasswordExist: boolean = false;
  isName: boolean = false;
  isValidName = true;
  isValidEmail = true;
  isValidPassword = true;
  user = new User();
  firestore: Firestore = inject(Firestore);
  namePattern: RegExp = /^[a-zA-Z\süöäßÜÖÄ]*$/;
  emailPattern: RegExp = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  passwordPattern: RegExp = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d]{8,}$/;



  async saveUser(userForm: NgForm) {
    if (this.isName && !this.isEmailExist && !this.isPasswordExist) {
      const collRef = collection(this.firestore, "user");
      const newUserDocRef = doc(collRef);
      await setDoc(newUserDocRef, {
        name: this.user.name,
        email: this.user.email,
        password: this.user.password,
        loggedIn: false
      });
      userForm.resetForm();
      this.isValidName = true;
      this.isValidEmail = true;
      this.isValidPassword = true;
    }
  }


  async getUsers() {
    // Erstelle eine Referenz zur Sammlung "user" in deiner Firestore-Datenbank
    const collRef = collection(this.firestore, "user");

    // Rufe alle Dokumente in der Sammlung "user" ab und warte auf das Ergebnis
    const querySnapshot = await getDocs(collRef);

    // Durchlaufe jedes Dokument in der Abfrageergebnis-Sammlung
    querySnapshot.forEach((doc) => {
      // Rufe die Benutzerdaten aus dem aktuellen Dokument ab und interpretiere sie als "User"-Objekt
      const userData = doc.data() as User;

      // Rufe die eindeutige ID des aktuellen Dokuments ab
      const userId = doc.id;

      // Gib die eindeutige ID und die Benutzerdaten auf der Konsole aus
      console.log('User ID:', userId);
      console.log('User Data:', userData);
    });
  }


  // async checkUserEmail() {
  //   const collRef = collection(this.firestore, "user");
  //   const querySnapshot = await getDocs(collRef);
  //   const isEmailExisting = querySnapshot.docs.some((doc) => {
  //     const userData = doc.data() as User;
  //     return userData.email === this.user.email;
  //   });
  //   if (isEmailExisting) {
  //     this.isEmailExist = true;
  //     this.isValidEmail = true;
  //   }
  //   else {
  //     this.isEmailExist = false;
  //     this.isValidEmail = false;
  //   }
  //   if (this.user.email === '') {
  //     this.isValidEmail = true;
  //   }

  //   if (this.emailPattern.test(this.user.email) && !this.isEmailExist) {
  //     this.isValidEmail = false;
  //   } else {
  //     this.isValidEmail = true;
  //   }

  // }


  async checkUserEmail() {
    const collRef = collection(this.firestore, "user");
    const querySnapshot = await getDocs(collRef);
    this.isEmailExist = querySnapshot.docs.some((doc) => {
      const userData = doc.data() as User;
      return userData.email === this.user.email;
    });

    if (this.user.email === '' || !this.emailPattern.test(this.user.email) || this.isEmailExist) {
      this.isValidEmail = true;
    } else {
      this.isValidEmail = false;
    }
}






  // async checkUserPassword() {
  //   const collRef = collection(this.firestore, "user");
  //   const querySnapshot = await getDocs(collRef);
  //   const isPasswordExisting = querySnapshot.docs.some((doc) => {
  //     const userData = doc.data() as User;
  //     return userData.password === this.user.password;
  //   });
  //   if (isPasswordExisting) {
  //     this.isPasswordExist = true;
  //     this.isValidPassword = true;
  //   } else {
  //     this.isPasswordExist = false;
  //     this.isValidPassword = false;
  //   }
  //   if (this.user.password === '') {
  //     this.isValidPassword = true;
  //   }
  //   if (this.passwordPattern.test(this.user.password) && !this.isPasswordExist) {
  //     this.isValidPassword = false;
  //   } else {
  //     this.isValidPassword = true;
  //     console.log('this.isValidEmail', this.isValidPassword);
  //   }
  // }





  async checkUserPassword() {
    const collRef = collection(this.firestore, "user");
    const querySnapshot = await getDocs(collRef);
    this.isPasswordExist = querySnapshot.docs.some((doc) => {
      const userData = doc.data() as User;
      return userData.password === this.user.password;
    });

    if (this.user.password === '' || !this.passwordPattern.test(this.user.password) || this.isPasswordExist) {
      this.isValidPassword = true;
    } else {
      this.isValidPassword = false;
    }
}


  // checkUserName() {
  //   if (this.user.name != '' && this.namePattern.test(this.user.name)) {
  //     this.isName = true;
  //     this.isValidName = false;
  //   } else {
  //     this.isName = false;
  //     this.isValidName = true;
  //   }
  //   if (this.user.name === '') {
  //     this.isValidName = true;
  //   }
  // }


  checkUserName() {
    this.isName = this.namePattern.test(this.user.name);
    if (this.user.name === '' || !this.isName) {
      this.isValidName = true;
    } else {
      this.isValidName = false;
    }
}



}









// import { Component, OnInit, inject } from '@angular/core';
// import { Firestore, collection, doc, getDoc, getDocs, setDoc } from '@angular/fire/firestore';
// import { User } from 'src/models/user.class';
// import { NgForm } from '@angular/forms';

// @Component({
//   selector: 'app-account',
//   templateUrl: './account.component.html',
//   styleUrls: ['./account.component.scss']
// })
// export class AccountComponent {

//   loggedIn!: boolean;
//   isEmailExist: boolean = false;
//   isPasswordExist: boolean = false;
//   isName: boolean = false;
//   isValidName = true;
//   isValidEmail = true;
//   isValidPassword = true;
//   user = new User();
//   firestore: Firestore = inject(Firestore);


//   async saveUser(userForm: NgForm) {
//     if (this.isName && !this.isEmailExist && !this.isPasswordExist) {
//       const collRef = collection(this.firestore, "user");
//       const newUserDocRef = doc(collRef);
//       await setDoc(newUserDocRef, {
//         name: this.user.name,
//         email: this.user.email,
//         password: this.user.password,
//         loggedIn: false
//       });
//       userForm.resetForm();
//       this.isValidName = true;
//       this.isValidEmail = true;
//       this.isValidPassword = true;
//     }
//   }


//   async getUsers() {
//     // Erstelle eine Referenz zur Sammlung "user" in deiner Firestore-Datenbank
//     const collRef = collection(this.firestore, "user");

//     // Rufe alle Dokumente in der Sammlung "user" ab und warte auf das Ergebnis
//     const querySnapshot = await getDocs(collRef);

//     // Durchlaufe jedes Dokument in der Abfrageergebnis-Sammlung
//     querySnapshot.forEach((doc) => {
//       // Rufe die Benutzerdaten aus dem aktuellen Dokument ab und interpretiere sie als "User"-Objekt
//       const userData = doc.data() as User;

//       // Rufe die eindeutige ID des aktuellen Dokuments ab
//       const userId = doc.id;

//       // Gib die eindeutige ID und die Benutzerdaten auf der Konsole aus
//       console.log('User ID:', userId);
//       console.log('User Data:', userData);
//     });
//   }


//   async checkUserEmail() {
//     const collRef = collection(this.firestore, "user");
//     const querySnapshot = await getDocs(collRef);
//     const isEmailExisting = querySnapshot.docs.some((doc) => {
//       const userData = doc.data() as User;
//       return userData.email === this.user.email;
//     });
//     if (isEmailExisting) {
//       this.isEmailExist = true;
//       this.isValidEmail = true;
//     }
//     else {
//       this.isEmailExist = false;
//       this.isValidEmail = false;
//     }
//     if (this.user.email === '') {
//       this.isValidEmail = true;
//     }
//   }


//   async checkUserPassword() {
//     const collRef = collection(this.firestore, "user");
//     const querySnapshot = await getDocs(collRef);
//     const isPasswordExisting = querySnapshot.docs.some((doc) => {
//       const userData = doc.data() as User;
//       return userData.password === this.user.password;
//     });
//     if (isPasswordExisting) {
//       this.isPasswordExist = true;
//       this.isValidPassword = true;
//     } else {
//       this.isPasswordExist = false;
//       this.isValidPassword = false;
//     }
//     if (this.user.password === '') {
//       this.isValidPassword = true;
//     }
//   }


//   checkUserName() {
//     if (this.user.name != '') {
//       this.isName = true;
//       this.isValidName = false;
//     } else {
//       this.isName = false;
//       this.isValidName = true;
//     }
//     if (this.user.name === '') {
//       this.isValidName = true;
//     }
//   }


// }