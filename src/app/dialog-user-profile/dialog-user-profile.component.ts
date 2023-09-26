import { Component, EventEmitter, Output } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { AccountServiceService } from '../account-service.service';
import { ChatServiceService } from '../chat-service.service';
import { Firestore, collection, getDocs } from '@angular/fire/firestore';
import { User } from 'src/models/user.class';
import { ChannelServiceService } from '../channel-service.service';


@Component({
  selector: 'app-dialog-user-profile',
  templateUrl: './dialog-user-profile.component.html',
  styleUrls: ['./dialog-user-profile.component.scss']
})
export class DialogUserProfileComponent {
  @Output() closeEvent = new EventEmitter<void>();
  status ='';
user:User;
  constructor(public chatService: ChatServiceService,
    public dialogRef: MatDialogRef<DialogUserProfileComponent>,
    public accountService: AccountServiceService,
    public firestore:Firestore, public channelService: ChannelServiceService) {
    this.getStatusUser();
      }

     
  getStatusUser() {
    if(this.channelService.savedDmPartner.loggedIn) {
     this.status = 'Online';
    }if(this.channelService.savedDmPartner.isActive) {
      this.status = 'Active';
    }if(!this.channelService.savedDmPartner.loggedIn) {
      this.status = 'Offline';
    }
  }


  getStatusColor(): string {
    switch (this.status) {
      case 'Online':
        return '#92C83E';
      case 'Active':
        return '#444DF2';
      case 'Offline':
        return '#686868';
      default:
        return 'black'; 
    }
  }
  


  closeThreads(): void {
    this.dialogRef.close();
  }

}
