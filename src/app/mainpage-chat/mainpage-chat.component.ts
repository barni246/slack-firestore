import { Component, EventEmitter, OnDestroy, OnInit, Output, inject } from '@angular/core';
import { ChannelServiceService } from '../channel-service.service';
import { DocumentData, DocumentReference, Firestore, addDoc, collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, query, updateDoc, where } from '@angular/fire/firestore';
import { Unsubscribe } from '@angular/fire/database';
import { Subscription } from 'rxjs';
import { Thread } from 'src/models/thread.class';
import { AccountServiceService } from '../account-service.service';
import { MatDialog } from '@angular/material/dialog';
import { DialogEditChannelComponent } from '../dialog-edit-channel/dialog-edit-channel.component';
import { ChatServiceService } from '../chat-service.service';
import { DialogEmojisComponent } from '../dialog-emojis/dialog-emojis.component';
import { NgForm } from '@angular/forms';
import { DialogUserProfileComponent } from '../dialog-user-profile/dialog-user-profile.component';
import { User } from 'src/models/user.class';
import { DialogChannelMembersComponent } from '../dialog-channel-members/dialog-channel-members.component';
import { DialogChannelAddNewMembersComponent } from '../dialog-channel-add-new-members/dialog-channel-add-new-members.component';
import { Channel } from 'src/models/channel.class';
import { UsersCollectionService } from '../users-collection.service';
import { getDownloadURL, getStorage, ref, uploadBytesResumable } from 'firebase/storage';
import { deleteObject } from '@angular/fire/storage';

@Component({
  selector: 'app-mainpage-chat',
  templateUrl: './mainpage-chat.component.html',
  styleUrls: ['./mainpage-chat.component.scss']
})
export class MainpageChatComponent implements OnInit, OnDestroy {
  @Output() openRightSidenav = new EventEmitter<void>();
  @Output() openLeftSidenav = new EventEmitter<void>();

  firestore: Firestore = inject(Firestore);


  currentChannel = new Channel();
  message = new Thread();
  threads = [];
  currentChannelMembers = [];
  user: User;
  loadedMessageContent: string;

  //showTrashMap: { [id: string]: boolean } = {};

  userCollection = collection(this.firestore, 'users');
  channelCollection = collection(this.firestore, 'channels');

  private channelSubscription: Subscription;
  unsubThreads: Unsubscribe;

  loading: boolean = false;

  hoveredThreadId: number | null = null;
  ownThreadId: number | null = null;
  inEditMessage: number | null = null;
  hoveredThumbUp: number | null = null;
  hoveredThumbDown: number | null = null;

  // private storage = getStorage();
  // projectImages: string[] = [];                   // upload image
  // currentUploadedFile: string;                   // upload image
  // uploadedFileUrls = [];                       // upload image
  // dateiName = '';                               // upload image
  // uploadedFileName = '';                        // upload image

  constructor(
    public dialog: MatDialog,
    public channelService: ChannelServiceService,
    public accountService: AccountServiceService,
    public chatService: ChatServiceService,
    public usersCollService: UsersCollectionService) {
  }


  ngOnInit(): void {
    this.setupChannel();
    this.checkUserAktivity(this.accountService.getLoggedInUser());
    //this.checkImageInLocalStorage(); 
    // this.getProjectImages();                               // upload image

  }


  /**
   * Subscribes to the current channel.
   */
  setupChannel(): void {
    this.channelSubscription = this.channelService.currentChannel$.subscribe(channel => {
      if (channel && Object.keys(channel).length > 0) {
        this.currentChannel = channel;
        this.channelService.noCurrentChannel = false;
        this.setupThreads();
        this.setupChannelMembers();
      } else {
        this.channelService.noCurrentChannel = true;
      }
    });
  }


  /**
   * Loads all threads of the current channel.
   */
  setupThreads(): void {
    const channelDocRef = doc(this.channelCollection, this.currentChannel.id);
    const threadCollection = collection(channelDocRef, 'threads');
    this.chatService.currentChannel = this.currentChannel;
    this.unsubThreads = onSnapshot(threadCollection, async (threadSnapshot) => {
      this.threads = [];
      threadSnapshot.forEach(element => {
        const threadData = element.data();
        this.threads.push(threadData);
      });
      this.sortThreads();
    });
  }


  /**
   * Sorts all threads to see the latest message. 
   */
  sortThreads(): void {
    this.threads.sort((a, b) => {
      const dateA = this.channelService.timestampToDate(a.date);
      const dateB = this.channelService.timestampToDate(b.date);
      return dateB.getTime() - dateA.getTime();
    });
  }


  /**
   * Loads all members that are in the channel to showcase them.
   */
  async setupChannelMembers(): Promise<void> {
    this.currentChannelMembers = [];
    const querySnapshot = await getDocs(this.userCollection);
    querySnapshot.forEach((userDoc) => {
      const userData = userDoc.data() as User;
      if (this.currentChannel.members.includes(userData.id) && !this.currentChannelMembers.some(member => member.id === userData.id)) {
        this.currentChannelMembers.push(userData);
      }
    });
    this.sortCurrentChannelMembers();
  }


  /**
   * Sorts all channel members alphabetically and puts the current user first. 
   */
  sortCurrentChannelMembers(): void {
    const loggedInUserId = this.accountService.getLoggedInUser().id;
    this.currentChannelMembers.sort((a: User, b: User) => {
      if (a.id === loggedInUserId) return 1;
      if (b.id === loggedInUserId) return -1;
      if (a.name < b.name) return -1;
      if (a.name > b.name) return 1;
      return 0;
    });
  }


  /**
   * Sends a message to the channel.
   * @param {NgForm} form - The Angular form containing the message.
   */
  async sendMessage(form: NgForm): Promise<void> {
    if (!form.valid) return;
    this.loading = true;
    this.setMessageProperties();
    await this.addAndUpdateThread();
    this.userIsActive();
    this.resetFormAndVariables(form);
  }


  /**
   * Sets the properties of the message before sending.
   */
  private setMessageProperties(): void {
    this.message.date = new Date();
    this.message.ownerID = this.accountService.getLoggedInUser().id;
    this.message.ownerName = this.accountService.getLoggedInUser().name;
    this.message.ownerAvatarSrc = this.accountService.getLoggedInUser().avatarSrc;
    this.message.ownerEmail = this.accountService.getLoggedInUser().email;
    this.message.uploadedFile = this.accountService.imagePathService;
  }


  /**
   * Adds a new thread and updates its ID.
   */
  private async addAndUpdateThread(): Promise<void> {
    const channelDocRef = doc(this.channelCollection, this.currentChannel.id);
    const threadCollection = collection(channelDocRef, 'threads');
    const threadData = this.message.toJSON();
    const newThread = await addDoc(threadCollection, threadData);
    await updateDoc(doc(threadCollection, newThread.id), { id: newThread.id });
  }


  /**
   * Resets the form and message related variables
   */
  resetFormAndVariables(form: NgForm): void {
    this.chatService.dateiName = '';
    this.chatService.uploadedFileUrls = [];
    form.resetForm();
    this.message.content = '';
    this.loading = false;
    this.chatService.isContent = false;
  }


  /**
   * Opens the edit message input.
   * @param {any} threadId - The ID of the thread that contains the message to edit.
   * @param {number} i - The index of the message in the threads array.
   */
  async openEditMessage(threadId: any, i: number): Promise<void> {
    this.inEditMessage = i;
    const channelDocRef = doc(this.channelCollection, this.currentChannel.id);
    const threadDocRef = doc(channelDocRef, 'threads', threadId);

    const docSnapshot = await getDoc(threadDocRef);
    if (docSnapshot.exists()) {
      this.threads[i].editMessageContent = docSnapshot.data()['content'];
    }
  }


  /**
   * Updates the edited content of a specific message in firestore.
   * @param {any} threadId - The ID of the thread that contains the message to update.
   * @param {number} i - The index of the message in the threads array.
   */
  async editMessage(threadId: any, i: number): Promise<void> {
    const channelDocRef = doc(this.channelCollection, this.currentChannel.id);
    const threadDocRef = doc(channelDocRef, 'threads', threadId);
    await updateDoc(threadDocRef, {
      content: this.threads[i].editMessageContent
    });
    this.resetMessageProperties();
  }


  /**
   * Resets the message booleans.
   */
  resetMessageProperties(): void {
    this.inEditMessage = null;
    this.hoveredThreadId = null;
    this.ownThreadId = null;
    this.chatService.isEditMessageContent = false;
  }


  /**
   * Deletes a thread message from firestore.
   */
  async deleteMessage(threadId: string): Promise<void> {
    const channelDocRef = doc(this.channelCollection, this.currentChannel.id);
    const threadDocRef = doc(channelDocRef, 'threads', threadId);
    await this.chatService.deleteImage(threadId);
    await deleteDoc(threadDocRef);
  }


  /**
   * Add a reaction to a thread.
   */
  async addReaction(threadId: string, reactionType: string, userName: string): Promise<void> {
    const channelDocRef = doc(this.channelCollection, this.currentChannel.id);
    const threadDocRef = doc(channelDocRef, 'threads', threadId);

    const userReactions = await this.getUserReactions(threadDocRef);
    this.updateReaction(userReactions, userName, reactionType);

    await updateDoc(threadDocRef, { userReactions });
  }


  /**
   * Get user reactions from a thread document.
   */
  private async getUserReactions(threadDocRef: DocumentReference<DocumentData>): Promise<Object> {
    const threadSnap = await getDoc(threadDocRef);
    const threadData = threadSnap.data() as Thread;
    return threadData.userReactions || {};
  }


  /**
   * Update the reaction status for a user in the userReactions object.
   */
  private updateReaction(userReactions: Object, userName: string, reactionType: string): void {
    if (userReactions[userName] === reactionType) {
      delete userReactions[userName];
    } else {
      userReactions[userName] = reactionType;
    }
  }


  /**
   * Opens the threads component to the right to setup the answers.
   * @param _id - ID of the cuurent selected Thread
   */
  openThreads(_id: string): void {
    this.openRightSidenav.emit();
    this.channelService.currentThread_ID = _id;
  }


  /**
   * Opens the edit channel component.
   */
  openEditChannel(): void {
    this.dialog.open(DialogEditChannelComponent);
  }


  /**
   * Opens the channel members component.
   */
  openMembers(): void {
    this.dialog.open(DialogChannelMembersComponent);
  }


  /**
   * Opens the component for adding a new member to the channel.
   */
  openAddNewMembers(): void {
    this.dialog.open(DialogChannelAddNewMembersComponent);
  }


  /**
   * Takes the information in the thread to open the profile dialog. 
   */
  openDialogProfile(thread: Thread): void {
    this.chatService.ownerData = thread;
    this.dialog.open(DialogUserProfileComponent, { restoreFocus: false });
  }


  /**
 * Opens the emoji picker.
 */
  openDialogEmojis(event: any): void {
    this.chatService.serviceThread = this.message;
    this.chatService.isContent = true;
    event.preventDefault();
    this.dialog.open(DialogEmojisComponent, { restoreFocus: false });
  }


  /**
   * Opens the emoji picker in the edit message.
   */
  openDialogEmojisInEdit(event: any, thread: Thread): void {
    this.chatService.isEditMessageContent = true;
    this.chatService.serviceThread = thread;
    event.preventDefault();
    this.dialog.open(DialogEmojisComponent, { restoreFocus: false });
  }


  /**
   * Closes the edit message content form
   */
  closeEdit(): void {
    this.inEditMessage = null;
  }


  /**
   * Closes the channel content on mobiles
   */
  closeChannelMobile(): void {
    this.openLeftSidenav.emit();
    this.channelService.inDirectMessage = false;
    setTimeout(() => {
      this.channelService.noCurrentChannel = true;
    });
  }


  /**
   * Unsubscribes from all active subscriptions.
   */
  ngOnDestroy(): void {
    this.unsubscribeChannels();
    this.unsubscribeThreads();
  }


  /**
   * Unsubscribes from channel subscription if active.
   */
  private unsubscribeChannels(): void {
    if (this.channelSubscription) {
      this.channelSubscription.unsubscribe();
    }
  }


  /**
   * Unsubscribes from all threads if active.
   */
  private unsubscribeThreads(): void {
    if (this.unsubThreads) {
      this.unsubThreads();
    }
  }


  // ******************************  active status ***********************************

  async userIsActive() {
    const userCollection = collection(this.firestore, 'users');
    const localStorageKeyLoggedIn = 'loggedInUser';
    const querySnapshot = await getDocs(userCollection);
    querySnapshot.forEach(async (docSnapshot) => {
      const userData = docSnapshot.data() as User;
      if (userData.email === this.accountService.getLoggedInUser().email) {
        const userDocRef = doc(this.firestore, 'users', docSnapshot.id);
        await updateDoc(userDocRef, { isActive: true });
        const localStoragekey = 'userActivity';
        userData.isActive = true;
        const userDataString = JSON.stringify(userData);
        localStorage.setItem(localStoragekey, userDataString);
        const userDataStringLoggedIn = localStorage.getItem(localStorageKeyLoggedIn);
        if (userDataStringLoggedIn) {
          const userDataLoggedIn = JSON.parse(userDataStringLoggedIn);
          userDataLoggedIn.isActive = true;
          localStorage.setItem(localStorageKeyLoggedIn, JSON.stringify(userDataLoggedIn));
        }
        this.setStatusActive(userData);
      }
    });
  }


  checkUserAktivity(user) {
    const localStorageKey = 'userActivity';
    const userActivityData = localStorage.getItem(localStorageKey);
    if (userActivityData) {
      const localStorageEmail = JSON.parse(userActivityData).email;
      if (user.email === localStorageEmail) {
        const userDocRef = doc(collection(this.firestore, 'users'), user.id);
        updateDoc(userDocRef, { isActive: true });
        this.setStatusActive(user);
      }
    }
  }



  setStatusActive(user) {
    const userDocRef = doc(collection(this.firestore, 'users'), user.id);
    const localStoragekey = 'userActivity';
    setTimeout(() => {
      updateDoc(userDocRef, { isActive: false });
      const localStorageKeyLoggedIn = 'loggedInUser';
      const userDataStringLoggedIn = localStorage.getItem(localStorageKeyLoggedIn);
      if (userDataStringLoggedIn) {
        const userDataLoggedIn = JSON.parse(userDataStringLoggedIn);
        userDataLoggedIn.isActive = false;
        localStorage.setItem(localStorageKeyLoggedIn, JSON.stringify(userDataLoggedIn));
      }
      localStorage.removeItem(localStoragekey);
    }, 600000);
  }


  // ***********************************  upload and delete images  *******************************


  // async uploadImage(event: any) {

  //   try {
  //     const file = event.target.files[0];
  //     const filePath = `${file.name}`;
  //     //localStorage.setItem('currentImage', JSON.stringify(filePath));
  //     const fileRef = ref(this.storage, filePath);
  //     const uploadTask = uploadBytesResumable(fileRef, file);
  //     const snapshot = await uploadTask;
  //     const downloadURL = await getDownloadURL(snapshot.ref);
  //     this.accountService.imagePathService = downloadURL;
  //     this.uploadedFileUrls.push(downloadURL);
  //     this.dateiName = filePath;
  //     let fileInput = document.getElementById('fileInput') as HTMLInputElement;
  //     if (fileInput) {
  //       fileInput.value = '';
  //     }
  //   } catch (error) {
  //     console.error('Fehler beim Hochladen und Auslesen des Bildes:', error);
  //   }
  // }


  // checkImageInLocalStorage() {
  //   const storedImage = localStorage.getItem('currentImage');
  //   if (storedImage) {
  //     const fileName = JSON.parse(storedImage);
  //     this.deletePreviewImage(fileName);
  //   }
  // }


  // async deletePreviewImage(fileName) {

  //     const fileRef = ref(this.storage, fileName);
  //     this.projectImages = [];
  //     await this.getProjectImages();
  //     if (fileRef['name']) {
  //       this.getNumberOfImage(fileRef['name']);
  //       const numberOfImageDatei = this.getNumberOfImage(fileRef['name']);
  //       if (numberOfImageDatei === 0) {
  //         this.uploadedFileUrls = [];
  //         this.dateiName = '';
  //         await deleteObject(fileRef);
  //       } else {
  //         this.uploadedFileUrls = [];
  //         this.dateiName = '';
  //       }
  //     }
  // }


  // getNumberOfImage(currentImage: string): number {
  //   const count = this.projectImages.filter(image => image === currentImage).length;
  //   return count;
  // }


  // splitUrltoFileName(url) {
  //   const urlParts = url.split('/');
  //   const fileNameWithQueryParams = urlParts[urlParts.length - 1];
  //   const fileName = fileNameWithQueryParams.split('?')[0];
  //   this.uploadedFileName = fileName;
  // }


  // async deleteImage(threadId: string) {
  //   try {
  //     const channelDocRef = doc(this.channelCollection, this.currentChannel.id);
  //     const threadDocRef = doc(channelDocRef, 'threads', threadId);
  //     const threadData = (await getDoc(threadDocRef)).data();
  //     const threadUrl = threadData['uploadedFile'];
  //     this.splitUrltoFileName(threadUrl);
  //     const fileRef = ref(this.storage, this.uploadedFileName);
  //     this.projectImages = [];
  //     await this.getProjectImages();
  //     const numberOfImageDatei = this.getNumberOfImage(fileRef['name']);
  //     if (numberOfImageDatei === 1) {
  //       await updateDoc(threadDocRef, { uploadedFile: '' });
  //       await deleteObject(fileRef);
  //     } else {
  //       await updateDoc(threadDocRef, { uploadedFile: '' });
  //     }

  //   } catch (error) {
  //     console.error(`Fehler beim Löschen der Datei ${this.uploadedFileName}:`, error);
  //   }
  // }


  // async getProjectImages() {
  //   await this.getDMThreadsImages();
  //   await this.getUsersImages();
  //   await this.getChannelsImages();
  //   console.log('this.projectImages', this.projectImages);
  // }


  // async getDMThreadsImages() {
  //   const dMCollection = collection(this.firestore, 'direct-messages')
  //   const dMQuerySnapshot = await getDocs(query(dMCollection));

  //   for (const dMDoc of dMQuerySnapshot.docs) {
  //     const threadsCollection = collection(dMDoc.ref, 'threads');
  //     const threadsQuerySnapshot = await getDocs(query(threadsCollection));

  //     threadsQuerySnapshot.forEach(async (threadDoc) => {
  //       const threadData: DocumentData = threadDoc.data();

  //       if (threadData['uploadedFile']) {
  //         const urlParts = threadData['uploadedFile'].split('/');
  //         const fileNameWithQueryParams = urlParts[urlParts.length - 1];
  //         const parts = fileNameWithQueryParams.split('?');
  //         const fileName = parts[0];

  //         this.projectImages.push(fileName);
  //       }
  //     });
  //   }
  // }



  // async getUsersImages() {
  //   const usersCollection = collection(this.firestore, 'users');
  //   const usersQuerySnapshot = await getDocs(query(usersCollection));

  //   usersQuerySnapshot.forEach((userDoc) => {
  //     const userData: DocumentData = userDoc.data();

  //     if (userData['avatarSrc']) {
  //       const urlParts = userData['avatarSrc'].split('/');
  //       const fileNameWithQueryParams = urlParts[urlParts.length - 1];
  //       const parts = fileNameWithQueryParams.split('?');
  //       const fileName = parts[0];

  //       this.projectImages.push(fileName);
  //     }
  //   });

  //   for (const channelsDoc of usersQuerySnapshot.docs) {
  //     const threadsCollection = collection(channelsDoc.ref, 'self-messages');
  //     const threadsQuerySnapshot = await getDocs(query(threadsCollection));

  //     threadsQuerySnapshot.forEach(async (threadDoc) => {
  //       const threadData: DocumentData = threadDoc.data();

  //       if (threadData['uploadedFile']) {
  //         const urlParts = threadData['uploadedFile'].split('/');
  //         const fileNameWithQueryParams = urlParts[urlParts.length - 1];
  //         const parts = fileNameWithQueryParams.split('?');
  //         const fileName = parts[0];

  //         this.projectImages.push(fileName);
  //       }
  //     });
  //   }
  // }


  // async getChannelsImages() {
  //   const channelsCollection = collection(this.firestore, 'channels');
  //   const channelsQuerySnapshot = await getDocs(query(channelsCollection));

  //   for (const channelsDoc of channelsQuerySnapshot.docs) {
  //     const threadsCollection = collection(channelsDoc.ref, 'threads');
  //     const threadsQuerySnapshot = await getDocs(query(threadsCollection));

  //     threadsQuerySnapshot.forEach(async (threadDoc) => {
  //       const threadData: DocumentData = threadDoc.data();

  //       if (threadData['uploadedFile']) {
  //         const urlParts = threadData['uploadedFile'].split('/');
  //         const fileNameWithQueryParams = urlParts[urlParts.length - 1];
  //         const parts = fileNameWithQueryParams.split('?');
  //         const fileName = parts[0];

  //         this.projectImages.push(fileName);
  //       }
  //       const answersCollection = collection(threadDoc.ref, 'answers');
  //       const answersQuerySnapshot = await getDocs(query(answersCollection));

  //       answersQuerySnapshot.forEach((answerDoc) => {
  //         const answerData: DocumentData = answerDoc.data();

  //         if (answerData['uploadedFile']) {
  //           const urlParts = answerData['uploadedFile'].split('/');
  //           const fileNameWithQueryParams = urlParts[urlParts.length - 1];
  //           const parts = fileNameWithQueryParams.split('?');
  //           const fileName = parts[0];
  //           this.projectImages.push(fileName);
  //         }
  //       });
  //     });
  //   }
  // }



}