import { Component, inject } from '@angular/core';
import { User } from 'src/models/user.class';
import { AccountServiceService } from '../account-service.service';
import { DialogAddChannelComponent } from '../dialog-add-channel/dialog-add-channel.component';
import { MatDialog } from '@angular/material/dialog';
import { Firestore, Unsubscribe, collection, onSnapshot } from '@angular/fire/firestore';
import { ChannelServiceService } from '../channel-service.service';

@Component({
  selector: 'app-mainpage-channels',
  templateUrl: './mainpage-channels.component.html',
  styleUrls: ['./mainpage-channels.component.scss']
})
export class MainpageChannelsComponent {
  firestore: Firestore = inject(Firestore);
  currentUser = new User();
  allChannels = [];

  unsubChannels: Unsubscribe;

  constructor(private accountService: AccountServiceService, private channelService: ChannelServiceService, public dialog: MatDialog) {
    this.currentUser = this.accountService.currentUser;
    const channelCollection = collection(this.firestore, 'channels');
    this.unsubChannels = onSnapshot(channelCollection, (channel) => {
      this.allChannels = [];
      channel.forEach(element => {
        this.allChannels.push(element.data());
      });
    });
  }

  ngOnDestroy() {
    this.unsubChannels();
  }

  openAddChannel() {
    // const dialog = 
    this.dialog.open(DialogAddChannelComponent);
    // dialog.componentInstance.userID = this.userID;

    // dialog.afterClosed().subscribe(() => {
    //   // this.getChannels();
    // });
  }

  openChannelArea(_id: string) {
    this.channelService.currentChannel_ID = _id;
  }
}