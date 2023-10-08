import { Component, EventEmitter, Output, inject } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { AccountServiceService } from '../account-service.service';
import { ChatServiceService } from '../chat-service.service';
import { Firestore, collection, doc, getDoc } from '@angular/fire/firestore';
import { User } from 'src/models/user.class';
import { ChannelServiceService } from '../channel-service.service';
import { Thread } from 'src/models/thread.class';
import { UsersCollectionService } from '../users-collection.service';
import { DirectMessage } from 'src/models/direct-message.class';

@Component({
  selector: 'app-dialog-user-profile',
  templateUrl: './dialog-user-profile.component.html',
  styleUrls: ['./dialog-user-profile.component.scss']
})
export class DialogUserProfileComponent {
  // @Output() closeEvent = new EventEmitter<void>();
  // user = new User();
  // userEmail: string;
  // userDataJson: any = {};
  
  // directMessagesCollection = collection(this.firestore, 'direct-messages');
  // directMessage = new DirectMessage();
  // currentSelectedUser_ID: string;

  status = '';
  firestore: Firestore = inject(Firestore);

  colorBlue = false;
  colorGreen = false;
  colorGray = false;

  constructor(public chatService: ChatServiceService,
    public dialogRef: MatDialogRef<DialogUserProfileComponent>,
    public accountService: AccountServiceService,
    // public firestore: Firestore,
    public channelService: ChannelServiceService,
    public usersCollService: UsersCollectionService) {
    this.statusCheck();
  }


  statusCheck() {
    this.usersCollService.userData$.subscribe((data) => {
      const user = data.find((element) => element.email === this.chatService.ownerData.ownerEmail);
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


  async getUserInformation(thread: Thread) {
    let userID = thread.ownerID;
    const userDocRef = doc(this.firestore, 'users', userID);
    const user = await getDoc(userDocRef);
    const userData = user.data() as User;
    this.channelService.newDmPartner.next(userData);
    this.dialogRef.close();
  }
}