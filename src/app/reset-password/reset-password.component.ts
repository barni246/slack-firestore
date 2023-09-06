import { Component } from '@angular/core';
import { AccountServiceService } from '../account-service.service';
import { Firestore, collection, doc, getDoc,getDocs, setDoc, DocumentReference, DocumentSnapshot, DocumentData } from '@angular/fire/firestore';
import { User } from 'src/models/user.class';
import { updateDoc } from 'firebase/firestore';


@Component({
  selector: 'app-reset-password',
  templateUrl: './reset-password.component.html',
  styleUrls: ['./reset-password.component.scss']
})
export class ResetPasswordComponent {
  newPassword: string = '';
  confirmPassword: string = '';

  constructor(public accountService: AccountServiceService,
    private firestore: Firestore){}

    async resetPassword() {
      //  if (this.newPassword !== this.confirmPassword) {
      //    console.log('Die Passwörter sind nicht gleich!');
      //    return;
      //  }

      const collRef = collection(this.firestore, "users");
      const querySnapshot = await getDocs(collRef);
      querySnapshot.forEach(async (queryDocSnapshot) => {
        const userData = queryDocSnapshot.data() as User;
        if(userData.email === 'barnabas.gonda@googlemail.com'){
          const userDocRef = doc(this.firestore, 'users', queryDocSnapshot.id);
          await updateDoc(userDocRef, {
            password: this.newPassword
          });
        }

      });

    //   const userRef = doc(this.firestore, 'users', 'barnabas.gonda@googlemail.com');
    //   const userDoc = await getDoc(userRef);
    //  const userData = userDoc.data();
    //   await setDoc(userRef, {password: this.newPassword}, {merge: true});
    
    }



    
    
  
  
  
  
  
  
  
  checkIntro() {
    this.accountService.isIntro = false;
  }

}

