import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { AccountServiceService } from '../account-service.service';
import { ChannelServiceService } from '../channel-service.service';
import { Subscription } from 'rxjs';
import { Firestore, collection, getDocs } from '@angular/fire/firestore';
import { User } from 'src/models/user.class';
import { DialogChannelAddNewMembersComponent } from '../dialog-channel-add-new-members/dialog-channel-add-new-members.component';

@Component({
  selector: 'app-dialog-channel-members',
  templateUrl: './dialog-channel-members.component.html',
  styleUrls: ['./dialog-channel-members.component.scss']
})
export class DialogChannelMembersComponent implements OnInit, OnDestroy {
  firestore: Firestore = inject(Firestore);
  userCollectionRef = collection(this.firestore, 'users');
  private subscription: Subscription;
  currentChannel;
  channelMembers = [];

  channelOwnerEqualCurrentUser: boolean = false;
  showNoPerm: boolean = false;
  hoverTimeout: any;

  constructor(
    public dialog: MatDialog,
    public dialogRef: MatDialogRef<DialogChannelMembersComponent>,
    public accountService: AccountServiceService,
    private channelService: ChannelServiceService) { }

  ngOnInit(): void {
    this.subscribeCurrentChannel();
    this.checkChannelOwner();
  }

  subscribeCurrentChannel() {
    this.subscription = this.channelService.currentChannel$.subscribe(channel => {
      if (channel && Object.keys(channel).length > 0) {
        this.currentChannel = channel;
        this.setupMembers();
      }
    });
  }

  async setupMembers() {
    const loggedInUserId = this.accountService.getLoggedInUser().id;
    const querySnapshot = await getDocs(this.userCollectionRef);
    querySnapshot.forEach((userDoc) => {
      const userData = userDoc.data() as User;
      if (this.currentChannel.members.includes(userData.id) && userData.id !== loggedInUserId) {
        this.channelMembers.push(userData);
      }
    });
  }

  checkChannelOwner() {
    const loggedInUserId = this.accountService.getLoggedInUser().id;
    if (this.currentChannel.owner === loggedInUserId) {
      this.channelOwnerEqualCurrentUser = true;
    }
  }

  openProfile() {
  }

  openAddMembers() {
    this.dialogRef.close();
    this.dialog.open(DialogChannelAddNewMembersComponent);
  }

  startHover() {
    this.hoverTimeout = setTimeout(() => {
      this.showNoPerm = true;
    }, 750);
  }

  stopHover() {
    clearTimeout(this.hoverTimeout);
    this.showNoPerm = false;
  }

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}
