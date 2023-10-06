import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { AccountServiceService } from '../account-service.service';
import { ChatServiceService } from '../chat-service.service';
import { Firestore, addDoc, collection, doc, getDoc, getDocs, updateDoc } from '@angular/fire/firestore';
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


  async getUserInformation(thread: Thread) {
    let userID = thread.ownerID;
    const userDocRef = doc(this.firestore, 'users', userID);
    const user = await getDoc(userDocRef);
    const userData = user.data() as User;
    await this.openDirectMessage(userData);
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

  // usersCollection = collection(this.firestore, 'users');
  // channelsCollection = collection(this.firestore, 'channels');
  directMessagesCollection = collection(this.firestore, 'direct-messages');
  directMessage = new DirectMessage();
  currentSelectedUser_ID: string;




  /**
  * Opens a direct message for a specific user.
  * @param {User} user - The user to open the direct message with.
  */
  async openDirectMessage(user: User): Promise<void> {
    // this.closeThreads();
    await this.checkDmChannelExistence(user.id);
    this.setupDmView(user, false);
  }


  /**
   * Opens a self-message thread.
   */
  openSelfMessage(): void {
    // this.closeThreads();
    const selfUser = this.accountService.getLoggedInUser();
    this.setupDmView(selfUser, true);
  }


  /**
   * Setups the DM view based on the given user and the DM ownership.
   * @param {User} user - The user to set the DM view for.
   * @param {boolean} isOwnDm - Indicates if the DM is owned by the current user.
   */
  private setupDmView(user: User, isOwnDm: boolean): void {
    this.channelService.savedDmPartner = user;
    this.currentSelectedUser_ID = user.id;
    this.channelService.noCurrentChannel = true;
    this.channelService.isOwnDmChannel = isOwnDm;
    this.channelService.inDirectMessage = true;
  }


  /**
  * Checks if a DM channel exists for a given user.
  * @param {string} userId - The ID of the user to check the DM channel for.
  */
  private async checkDmChannelExistence(userId: string): Promise<void> {
    let dm_ChannelExists = false;
    const loggedInUserId = this.accountService.getLoggedInUser().id;
    const querySnapshot = await getDocs(this.directMessagesCollection);

    for (const messageDoc of querySnapshot.docs) {
      const messageData = messageDoc.data() as DirectMessage;
      if (messageData.members.includes(loggedInUserId) && messageData.members.includes(userId)) {
        dm_ChannelExists = true;
        this.channelService.currentDmChannel_ID = messageData.id;
        break;
      }
    }

    if (!dm_ChannelExists) {
      this.getMembersInformation(userId);
      await this.createNewDmChannel();
    }
  }


  /**
   * Sets up member information for creating a new DM.
   * @param {string} userId - The ID of the user to set the DM member information for.
   */
  getMembersInformation(userId: string): void {
    this.directMessage.members = [];
    this.directMessage.members.push(this.accountService.getLoggedInUser().id);
    this.directMessage.members.push(userId);
    this.directMessage.date = new Date();
  }


  /**
   * Creates a new DM channel.
   */
  private async createNewDmChannel(): Promise<void> {
    const newDm = await addDoc(this.directMessagesCollection, this.directMessage.toJSON());
    const newDmDoc = doc(this.directMessagesCollection, newDm.id);
    await updateDoc(newDmDoc, { id: newDm.id });
    this.channelService.currentDmChannel_ID = newDm.id;
  }
}
