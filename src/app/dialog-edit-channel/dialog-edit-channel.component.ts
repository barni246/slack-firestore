import { Component, OnDestroy, inject } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { ChannelServiceService } from '../channel-service.service';
import { Firestore, arrayRemove, deleteDoc, doc, getDoc, onSnapshot, updateDoc } from '@angular/fire/firestore';
import { Unsubscribe } from '@angular/fire/database';
import { NgForm } from '@angular/forms';
import { User } from 'src/models/user.class';
import { AccountServiceService } from '../account-service.service';
import { Channel } from 'src/models/channel.class';

@Component({
  selector: 'app-dialog-edit-channel',
  templateUrl: './dialog-edit-channel.component.html',
  styleUrls: ['./dialog-edit-channel.component.scss']
})
export class DialogEditChannelComponent implements OnDestroy {
  /** Instance of Firestore to interact with the database. */
  firestore: Firestore = inject(Firestore);

  /** Reference to the currently selected channel in Firestore. */
  currentChannelRef = doc(this.firestore, 'channels', this.channelService.savedChannel_ID);

  /** Unsubscribe function for the channel snapshot listener. */
  unsubChannel: Unsubscribe;

  /** Holds the data of the current channel. */
  channelData: any;

  /** Holds the name of the channel being edited. */
  channelName: string;

  /** Holds the description of the channel being edited. */
  channelDescription: string;

  /** Holds the owner of the channel being edited. */
  channelOwner: string;

  /** Flag to determine if the channel name is being edited. */
  inEditName: boolean = false;

  /** Flag to determine if the channel description is being edited. */
  inEditDescription: boolean = false;

  /**
  * @param {MatDialogRef<DialogEditChannelComponent>} dialogRef - Reference to the current dialog.
  * @param {ChannelServiceService} channelService - Service to manage channels.
  */
  constructor(
    public dialogRef: MatDialogRef<DialogEditChannelComponent>,
    private channelService: ChannelServiceService,
    public accountService: AccountServiceService) {
    this.unsubChannel = onSnapshot(this.currentChannelRef, (channelSnapshot) => {
      this.channelData = channelSnapshot.data();
      this.getOwnerName();
    });
  }


  /**
   * Gets the name of the channel owner from firestore.
   */
  async getOwnerName() {
    const userDocRef = doc(this.firestore, 'users', this.channelData.owner);
    const user = await getDoc(userDocRef);
    let userData = user.data() as User;
    this.channelOwner = userData.name;
  }


  /**
   * Sets the channel name for editing and toggles the editing flag.
   */
  editName(): void {
    this.channelName = this.channelData.name;
    this.inEditName = true;
  }


  /**
   * Sets the channel description for editing and toggles the editing flag.
   */
  editDescription(): void {
    this.channelDescription = this.channelData.description;
    this.inEditDescription = true;
  }


  /**
  * Saves the updated channel name to Firestore if the form is valid.
  * @param {NgForm} form - The form containing the channel name.
  */
  async saveName(form: NgForm): Promise<void> {
    if (form.valid) {
      await updateDoc(this.currentChannelRef, {
        name: this.channelName
      });
      this.inEditName = false;
    }
  }


  /**
  * Saves the updated channel description to Firestore if the form is valid.
  * @param {NgForm} form - The form containing the channel description.
  */
  async saveDescription(form: NgForm): Promise<void> {
    if (form.valid) {
      await updateDoc(this.currentChannelRef, {
        description: this.channelDescription
      });
      this.inEditDescription = false;
    }
  }


  removeChannelMembers() {

  }


  async leaveChannel(channelID: string) {   ///// muss ich noch testen
    const channelDocRef = doc(this.firestore, 'channels', channelID);
    const channel = await getDoc(channelDocRef);
    let channelData = channel.data() as Channel;
    if (channelData.members.includes(this.accountService.getLoggedInUser().id)) {
      try {
        await updateDoc(channelDocRef, {
          members: arrayRemove(this.accountService.getLoggedInUser().id)
        });
        console.log('User left the channel successfully.');
      } catch (error) {
        console.error('Error leaving channel:', error);
      }
    }
  }


  canDeleteChannel(): boolean {
    const loggedInUser = this.accountService.getLoggedInUser();
    return loggedInUser && this.channelData && this.channelData.owner === loggedInUser.id;
  }


  async deleteChannel(channelID: string) {  //// gibt noch console error aber funktioniert
    const channelDocRef = doc(this.firestore, 'channels', channelID);
    await deleteDoc(channelDocRef);
    this.channelService.noCurrentChannel = true;
    this.dialogRef.close();
  }


  /**
   * Unsubscribes from the updates of the current channel.
   */
  ngOnDestroy(): void {
    if (this.unsubChannel) {
      this.unsubChannel();
    }
  }
}