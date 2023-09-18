import { Component, EventEmitter, Output, inject } from '@angular/core';
import { AccountServiceService } from '../account-service.service';
import { DialogAddChannelComponent } from '../dialog-add-channel/dialog-add-channel.component';
import { MatDialog } from '@angular/material/dialog';
import { Firestore, Unsubscribe, addDoc, collection, doc, getDocs, onSnapshot, setDoc } from '@angular/fire/firestore';
import { ChannelServiceService } from '../channel-service.service';
import { Channel } from 'src/models/channel.class';
import { DirectMessage } from 'src/models/direct-message.class';
import { User } from 'src/models/user.class';

@Component({
  selector: 'app-mainpage-channels',
  templateUrl: './mainpage-channels.component.html',
  styleUrls: ['./mainpage-channels.component.scss']
})
export class MainpageChannelsComponent {
  @Output() closeEvent = new EventEmitter<void>();
  firestore: Firestore = inject(Firestore);
  directMessage = new DirectMessage();
  allChannels = [];
  allUsers = [];  // all Friends later
  isDropdownOpenChannel: boolean = true;
  isDropdownOpenDm: boolean = true;

  unsubChannels: Unsubscribe;
  unsubUsers: Unsubscribe;

  constructor(public accountService: AccountServiceService, private channelService: ChannelServiceService, public dialog: MatDialog) {
    this.getAllChannels();
    this.getAllUsers();
  }

  getAllChannels() {
    const channelCollection = collection(this.firestore, 'channels');
    this.unsubChannels = onSnapshot(channelCollection, (channel) => {
      this.allChannels = [];
      channel.forEach(element => {
        this.allChannels.push(element.data());
      });
    });
  }

  getAllUsers() {
    const userCollection = collection(this.firestore, 'users');
    this.unsubUsers = onSnapshot(userCollection, (user) => {
      this.allUsers = [];
      user.forEach(element => {
        if (!(element.data()['id'] === this.accountService.getLoggedInUser().id)) {
          this.allUsers.push(element.data());
        }
      });
    });
  }

  openAddChannel() {
    this.dialog.open(DialogAddChannelComponent);
  }

  openChannelArea(channel: any) {
    this.channelService.inDirectMessage = false;
    this.channelService.currentChannel_ID = channel.id;
    this.channelService.checkChannelOwner(channel);
  }

  async openDirectMessage(user: User) {
    this.closeThreads();
    await this.checkDmChannelExistence(user.id);
    this.channelService.savedDmPartner = user;
    this.channelService.inDirectMessage = true;
  }

  closeThreads() {
    this.closeEvent.emit();
  }

  ngOnDestroy() {
    this.unsubChannels();
    this.unsubUsers();
  }

  channelSectionToggle() {
    this.isDropdownOpenChannel = !this.isDropdownOpenChannel
  }

  dMSectionToggle() {
    this.isDropdownOpenDm = !this.isDropdownOpenDm
  }




  async checkDmChannelExistence(userId: string) {
    let dm_ChannelExists = false;
    const loggedInUserId = this.accountService.getLoggedInUser().id;
    const dm_Collection = collection(this.firestore, 'direct-messages');
    const querySnapshot = await getDocs(dm_Collection);

    for (const messageDoc of querySnapshot.docs) {
      const messageData = messageDoc.data() as DirectMessage;
      if (messageData.members.includes(loggedInUserId) && messageData.members.includes(userId)) {
        dm_ChannelExists = true;
        this.channelService.currentDmChannel_ID = messageData.id;
        break;
      }
    }
    if (!dm_ChannelExists) {
      await this.getMembersInformation(userId);
      await this.createNewDmChannel();
    }
  }


  async getMembersInformation(userId: string) {
    this.directMessage.members = [];
    this.directMessage.members.push(this.accountService.getLoggedInUser().id);
    this.directMessage.members.push(userId);
    this.directMessage.date = new Date();
  }

  async createNewDmChannel() {
    const dm_Collection = collection(this.firestore, 'direct-messages');
    const newDM = await addDoc(dm_Collection, this.directMessage.toJSON());

    await this.addIdToChannel(newDM.id);
    this.channelService.currentDmChannel_ID = newDM.id;
  }

  async addIdToChannel(_id: string) {
    try {
      const channelDocRef = doc(this.firestore, 'direct-messages', _id);
      await setDoc(channelDocRef, { id: _id }, { merge: true });

    } catch (error) {
      console.error("Error updating channel:", error);
    }
  }
}