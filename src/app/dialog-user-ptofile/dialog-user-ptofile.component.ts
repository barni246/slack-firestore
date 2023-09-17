import { Component, EventEmitter, Output } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { AccountServiceService } from '../account-service.service';
import { ChatServiceService } from '../chat-service.service';


@Component({
  selector: 'app-dialog-user-ptofile',
  templateUrl: './dialog-user-ptofile.component.html',
  styleUrls: ['./dialog-user-ptofile.component.scss']
})
export class DialogUserPtofileComponent {
  @Output() closeEvent = new EventEmitter<void>();

  constructor(public chatService: ChatServiceService,
    public dialogRef: MatDialogRef<DialogUserPtofileComponent>,
    public accountService: AccountServiceService) {
      console.log('Eingeloggte Benutzers: ', this.accountService.loggedInUsersArray);
      
    }

 closeThreads() : void {
    this.dialogRef.close();
  }

}
