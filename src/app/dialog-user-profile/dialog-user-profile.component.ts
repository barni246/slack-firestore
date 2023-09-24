import { Component, EventEmitter, Output } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { AccountServiceService } from '../account-service.service';
import { ChatServiceService } from '../chat-service.service';


@Component({
  selector: 'app-dialog-user-profile',
  templateUrl: './dialog-user-profile.component.html',
  styleUrls: ['./dialog-user-profile.component.scss']
})
export class DialogUserProfileComponent {
  @Output() closeEvent = new EventEmitter<void>();
  status:string;

  constructor(public chatService: ChatServiceService,
    public dialogRef: MatDialogRef<DialogUserProfileComponent>,
    public accountService: AccountServiceService) {
      this.getStatusUser()
     }

     
  getStatusUser() {
    if(this.accountService.loggedInUser.loggedIn) {
     this.status = 'Online';
    }else if(this.accountService.loggedInUser.isActive) {
      this.status = 'Active';
    }else {
      this.status = 'Offline';
    }
  }


  closeThreads(): void {
    this.dialogRef.close();
  }

}
