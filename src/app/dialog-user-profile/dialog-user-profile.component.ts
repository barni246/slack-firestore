import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { AccountServiceService } from '../account-service.service';
import { ChatServiceService } from '../chat-service.service';
import { Firestore, collection, getDocs } from '@angular/fire/firestore';
import { User } from 'src/models/user.class';
import { ChannelServiceService } from '../channel-service.service';
import { Thread } from 'src/models/thread.class';
import { UsersCollectionService } from '../users-collection.service';

@Component({
  selector: 'app-dialog-user-profile',
  templateUrl: './dialog-user-profile.component.html',
  styleUrls: ['./dialog-user-profile.component.scss']
})
export class DialogUserProfileComponent {
  @Output() closeEvent = new EventEmitter<void>();
  status = '';
  user = new User();
  userEmail: string;
  userDataJson: any = {};
  colorBlue = false;
  colorGreen = false;
  colorGray = false;

  constructor(public chatService: ChatServiceService,
    public dialogRef: MatDialogRef<DialogUserProfileComponent>,
    public accountService: AccountServiceService,
    public firestore: Firestore,
    public channelService: ChannelServiceService,
    public usersCollService: UsersCollectionService) {
    this.statusCheck();
  }


  openDirectMessage(thread: Thread) {
    // console.log(thread);
    this.user.id = thread.id;
    // this.user.id = thread.ownerID;
    this.user.name = thread.ownerName;
    this.user.avatarSrc = thread.ownerAvatarSrc;
    this.accountService.triggerOpenDirectMessage(this.user);
    this.dialogRef.close();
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
  
}
