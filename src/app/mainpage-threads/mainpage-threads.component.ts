import { Component, EventEmitter, OnDestroy, OnInit, Output, inject } from '@angular/core';
import { ChannelServiceService } from '../channel-service.service';
import { Subscription } from 'rxjs';
import { Thread } from 'src/models/thread.class';
import { CollectionReference, DocumentData, DocumentReference, Firestore, addDoc, collection, deleteDoc, doc, getDoc, getDocs, increment, limit, onSnapshot, orderBy, query, updateDoc } from '@angular/fire/firestore';
import { Unsubscribe } from '@angular/fire/auth';
import { AccountServiceService } from '../account-service.service';
import { NgForm } from '@angular/forms';
import { ChatServiceService } from '../chat-service.service';
import { MatDialog } from '@angular/material/dialog';
import { DialogEmojisComponent } from '../dialog-emojis/dialog-emojis.component';
import { Channel } from 'src/models/channel.class';
import { DialogUserProfileComponent } from '../dialog-user-profile/dialog-user-profile.component';
import { User } from 'src/models/user.class';
import { deleteObject, getDownloadURL, getStorage, ref, uploadBytesResumable } from '@angular/fire/storage';


@Component({
  selector: 'app-mainpage-threads',
  templateUrl: './mainpage-threads.component.html',
  styleUrls: ['./mainpage-threads.component.scss']
})
export class MainpageThreadsComponent implements OnInit, OnDestroy {
  @Output() closeEvent = new EventEmitter<void>();

  firestore: Firestore = inject(Firestore);

  private channelSubscription: Subscription;
  private threadSubscription: Subscription;
  unsubAnswers: Unsubscribe;

  currentChannel = new Channel();
  currentThread = new Thread();
  message = new Thread();
  threadAnswers = [];

  channelCollection = collection(this.firestore, 'channels');

  loading: boolean = false;

  hoveredThreadId: number | null = null;
  ownThreadId: number | null = null;
  inEditMessage: number | null = null;
  hoveredThumbUp: number | null = null;
  hoveredThumbDown: number | null = null;

  loadedMessageContent: string;

  barni: any;                                    // umbenennen
  private storage = getStorage();
  projectImages: string[] = [];                   // upload image
  currentUploadedFile: string;                   // upload image
  uploadedFileUrls = [];                       // upload image
  dateiName = '';                               // upload image
  uploadedFileName = '';                        // upload image


  constructor(public dialog: MatDialog,
    public channelService: ChannelServiceService,
    public chatService: ChatServiceService,
    public accountService: AccountServiceService) { }


  ngOnInit() {
    this.setupChannel();
    this.setupThread();
    this.checkUserAktivity(this.accountService.getLoggedInUser());
    //this.checkImageInLocalStorage();                                // upload image
  }


  /**
   * Subscribes to the current channel.
   */
  setupChannel(): void {
    this.channelSubscription = this.channelService.currentChannel$.subscribe(channel => {
      if (channel && Object.keys(channel).length > 0) {
        this.currentChannel = channel;
      }
    });
  }


  /**
   * Subscribes to the current thread.
   */
  setupThread(): void {
    this.threadSubscription = this.channelService.currentThread$.subscribe(thread => {
      if (thread && Object.keys(thread).length > 0) {
        this.currentThread = thread;
        this.setupAnswers(this.currentThread.id);
      }
    });
  }


  /**
   * Loads all answers of the current thread.
   */
  setupAnswers(threadID: string) {
    const channelDocRef = doc(this.channelCollection, this.currentChannel.id);
    const threadDocRef = doc(channelDocRef, 'threads', threadID);
    const answerCollection = collection(threadDocRef, 'answers');

    this.unsubAnswers = onSnapshot(answerCollection, async (answerSnapshot) => {
      this.threadAnswers = [];
      answerSnapshot.forEach(element => {
        const threadData = element.data();
        this.threadAnswers.push(threadData);
      });
      this.sortAnswers();
    });
  }


  /**
   * Sorts all answers to see the latest message. 
   */
  sortAnswers(): void {
    this.threadAnswers.sort((a, b) => {
      const dateA = this.channelService.timestampToDate(a.date);
      const dateB = this.channelService.timestampToDate(b.date);
      return dateA.getTime() - dateB.getTime();
    });
  }


  /**
   * Sends an answer to the thread.
   * @param {NgForm} form - The Angular form containing the message.
   */
  async sendMessage(form: NgForm): Promise<void> {
    if (!form.valid) return;
    this.loading = true;

    this.setMessageProperties();
    await this.addNewAnswer();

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
   * Adds a new Answer.
   */
  private async addNewAnswer(): Promise<void> {
    const channelDocRef = doc(this.channelCollection, this.currentChannel.id);
    const threadDocRef = doc(channelDocRef, 'threads', this.currentThread.id);
    const answerCollection = collection(threadDocRef, 'answers');

    const threadData = this.message.toJSON();
    const newAnswer = await addDoc(answerCollection, threadData);

    await this.updateThreadsAndAnswers(threadDocRef, answerCollection, newAnswer);
  }


  /**
   * Updates the answer ID aswell as the answers count in the thread.
   */
  async updateThreadsAndAnswers(threadDocRef: any, answerCollection: any, newAnswer: any) {
    await updateDoc(doc(answerCollection, newAnswer.id), { id: newAnswer.id });
    await updateDoc(threadDocRef, {
      lastAnswerTime: new Date(),
      amountOfAnswers: increment(1)
    });
  }


  /**
   * Resets the form and message related variables
   */
  resetFormAndVariables(form: NgForm): void {
    this.userIsActive();
    form.resetForm();
    this.dateiName = '';
    this.uploadedFileUrls = [];
    this.message.content = '';
    this.loading = false;
    this.chatService.isContent = false;
  }


  /**
   * Opens the edit message input.
   * @param {any} answerId - The ID of the answer that contains the message to edit.
   * @param {number} i - The index of the message in the answers array.
   */
  async openEditMessage(answerId: any, i: number): Promise<void> {
    this.inEditMessage = i;
    const channelDocRef = doc(this.channelCollection, this.currentChannel.id);
    const threadDocRef = doc(channelDocRef, 'threads', this.currentThread.id);
    const answerCollection = collection(threadDocRef, 'answers');
    const answerDocRef = doc(answerCollection, answerId);

    const docSnapshot = await getDoc(answerDocRef);
    if (docSnapshot.exists()) {
      this.threadAnswers[i].editMessageContent = docSnapshot.data()['content'];
      this.barni = this.threadAnswers[i].editMessageContent;
    }
  }


  /**
   * Updates the edited content of a specific message in firestore.
   * @param {any} answerId - The ID of the answer that contains the message to update.
   * @param {number} i - The index of the message in the answers array.
   */
  async editMessage(answerId: any, i: number): Promise<void> {
    const channelDocRef = doc(this.channelCollection, this.currentChannel.id);
    const threadDocRef = doc(channelDocRef, 'threads', this.currentThread.id);
    const answerCollection = collection(threadDocRef, 'answers');
    const answerDocRef = doc(answerCollection, answerId);
    await updateDoc(answerDocRef, {
      content: this.threadAnswers[i].editMessageContent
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


  getAmountOfAnswers() {
    if (this.threadAnswers?.length === 1) {
      return '1 Antwort';
    } else {
      return this.threadAnswers?.length + ' Antworten';
    }
  }


  /**
   * Deletes a message and updates the answer count accordingly.
   * @param {string} answerId - The ID of the answer/message to be deleted.
   */
  async deleteMessage(answerId: string): Promise<void> {
    const answerDocRef = this.getAnswerDocRef(answerId);
    await deleteDoc(answerDocRef);
    await this.updateAnswerCount();
  }


  /**
   * Gets the document reference for a specific answer/message.
   * @param {string} answerId - The ID of the answer/message.
   */
  private getAnswerDocRef(answerId: string): DocumentReference {
    const channelDocRef = doc(this.channelCollection, this.currentChannel.id);
    const threadDocRef = doc(channelDocRef, 'threads', this.currentThread.id);
    const answerCollection = collection(threadDocRef, 'answers');
    return doc(answerCollection, answerId);
  }


  /**
   * Updates the answer count and optionally the last answer time.
   */
  async updateAnswerCount(): Promise<void> {
    const threadDocRef = this.getThreadDocRef();
    const answerCollection = this.getAnswerCollection(threadDocRef);

    await this.decrementAnswerCount(threadDocRef);
    await this.manageLastAnswerTime(threadDocRef, answerCollection);
  }


  /**
   * Gets the document reference for a specific thread.
   */
  private getThreadDocRef(): DocumentReference {
    const channelDocRef = doc(this.channelCollection, this.currentChannel.id);
    return doc(channelDocRef, 'threads', this.currentThread.id);
  }


  /**
   * Gets the collection reference for answers/messages in a thread.
   * @param {DocumentReference} threadDocRef - The reference to the thread document in Firestore.
   */
  private getAnswerCollection(threadDocRef: DocumentReference): CollectionReference {
    return collection(threadDocRef, 'answers');
  }


  /**
   * Decrements the count of answers/messages in a thread.
   * @param {DocumentReference} threadDocRef - The reference to the thread document in Firestore.
   */
  private async decrementAnswerCount(threadDocRef: DocumentReference): Promise<void> {
    await updateDoc(threadDocRef, {
      amountOfAnswers: increment(-1)
    });
  }


  /**
   * Manages the `lastAnswerTime` field of a thread, updating it based on existing answers or setting it to null.
   * @param {DocumentReference} threadDocRef - The reference to the thread document in Firestore.
   * @param {CollectionReference} answerCollection - The reference to the answers collection in Firestore.
   */
  private async manageLastAnswerTime(threadDocRef: DocumentReference, answerCollection: CollectionReference): Promise<void> {
    const threadData = (await getDoc(threadDocRef)).data() as Thread;

    if (threadData.amountOfAnswers === 0) {
      await updateDoc(threadDocRef, { lastAnswerTime: null });
    } else {
      await this.updateLastAnswerTime(threadDocRef, answerCollection);
    }
  }

  /**
   * Updates the `lastAnswerTime` field of a thread, based on the latest answer.
   * @param {DocumentReference} threadDocRef - The reference to the thread document in Firestore.
   * @param {CollectionReference} answerCollection - The reference to the answers collection in Firestore.
   */
  private async updateLastAnswerTime(threadDocRef: DocumentReference, answerCollection: CollectionReference): Promise<void> {
    const latestAnswerSnapshot = await getDocs(query(answerCollection, orderBy("date", "desc"), limit(1)));

    if (!latestAnswerSnapshot.empty) {
      const latestAnswer = latestAnswerSnapshot.docs[0];
      const answerData = latestAnswer.data() as Thread;
      await updateDoc(threadDocRef, { lastAnswerTime: answerData.date });
    }
  }


  /**
   * Add a reaction to a answer.
   */
  async addReaction(answerId: string, reactionType: string, userName: string): Promise<void> {
    const channelDocRef = doc(this.channelCollection, this.currentChannel.id);
    const threadDocRef = doc(channelDocRef, 'threads', this.currentThread.id);
    const answerCollection = collection(threadDocRef, 'answers');
    const answerDocRef = doc(answerCollection, answerId);

    const userReactions = await this.getUserReactions(answerDocRef);
    this.updateReaction(userReactions, userName, reactionType);

    await updateDoc(answerDocRef, { userReactions });
  }


  /**
   * Get user reactions from a answer document.
   */
  private async getUserReactions(answerDocRef: DocumentReference<DocumentData>): Promise<Object> {
    const answerSnap = await getDoc(answerDocRef);
    const answerData = answerSnap.data() as Thread;
    return answerData.userReactions || {};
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
   * Closes the threads component.
   */
  closeThreads() {
    this.closeEvent.emit();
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
  closeEdit() {
    this.inEditMessage = null;
  }


  /**
   * Unsubscribes from all active subscriptions.
   */
  ngOnDestroy(): void {
    this.unsubscribeChannels();
    this.unsubscribeThreads();
    this.unsubscribeAnswers();
  }


  /**
   * Unsubscribes from the channel if active.
   */
  private unsubscribeChannels(): void {
    if (this.channelSubscription) {
      this.channelSubscription.unsubscribe();
    }
  }


  /**
   * Unsubscribes from the current thread if active.
   */
  private unsubscribeThreads(): void {
    if (this.threadSubscription) {
      this.threadSubscription.unsubscribe();
    }
  }


  /**
   * Unsubscribes from all answers if active.
   */
  private unsubscribeAnswers(): void {
    if (this.unsubAnswers) {
      this.unsubAnswers();
    }
  }



// ************************************* active status **********************************



  async userIsActive() {
    const userCollection = collection(this.firestore, 'users');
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
        const localStorageKeyLoggedIn = 'loggedInUser';
        const userDataStringLoggedIn = localStorage.getItem(localStorageKeyLoggedIn);

        if (userDataStringLoggedIn) {
          const userDataLoggedIn = JSON.parse(userDataStringLoggedIn);
          userDataLoggedIn.isActive = true;
          localStorage.setItem(localStorageKeyLoggedIn, JSON.stringify(userDataLoggedIn));
        }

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
    });
  }



  checkUserAktivity(user) {
    const localStoragekey = 'userActivity';
    const userActivityData = localStorage.getItem(localStoragekey);
    const userDocRef = doc(collection(this.firestore, 'users'), user.id);
    if (userActivityData) {
      updateDoc(userDocRef, { isActive: true });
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
  }




// ***********************************  upload and delete images  *******************************


async uploadImage(event: any) {

  try {
    const file = event.target.files[0];
    const filePath = `${file.name}`;
    localStorage.setItem('currentImage', JSON.stringify(filePath));
    const fileRef = ref(this.storage, filePath);
    const uploadTask = uploadBytesResumable(fileRef, file);
    const snapshot = await uploadTask;
    const downloadURL = await getDownloadURL(snapshot.ref);
    this.accountService.imagePathService = downloadURL;
    this.uploadedFileUrls.push(downloadURL);
    this.dateiName = filePath;
    let fileInput = document.getElementById('fileInput') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  } catch (error) {
    console.error('Fehler beim Hochladen und Auslesen des Bildes:', error);
  }
}


checkImageInLocalStorage() {
  const storedImage = localStorage.getItem('currentImage');
  if (storedImage) {
    const fileName = JSON.parse(storedImage);
    this.deletePreviewImage(fileName);
  }
}


async deletePreviewImage(fileName) {
  try {
    const fileRef = ref(this.storage, fileName);
    this.projectImages = [];
    await this.getProjectImages();
    this.getNumberOfImage(fileRef['name']);
    const numberOfImageDatei = this.getNumberOfImage(fileRef['name']);
    if (numberOfImageDatei === 0) {
      this.uploadedFileUrls = [];
      this.dateiName = '';
      await deleteObject(fileRef);
    } else {
      this.uploadedFileUrls = [];
      this.dateiName = '';
    }

  } catch (error) {
    console.error(`Fehler beim Löschen der Datei ${fileName}:`, error);
  }
}


getNumberOfImage(currentImage: string): number {
  const count = this.projectImages.filter(image => image === currentImage).length;
  return count;
}


splitUrltoFileName(url) {
  const urlParts = url.split('/');
  const fileNameWithQueryParams = urlParts[urlParts.length - 1];
  const fileName = fileNameWithQueryParams.split('?')[0];
  this.uploadedFileName = fileName;
}


async deleteImage(threadId: string) {
  try {
    const channelDocRef = doc(this.channelCollection, this.currentChannel.id);
    const threadDocRef = doc(channelDocRef, 'threads', threadId);
    const threadData = (await getDoc(threadDocRef)).data();
    const threadUrl = threadData['uploadedFile'];
    this.splitUrltoFileName(threadUrl);
    const fileRef = ref(this.storage, this.uploadedFileName);
    this.projectImages = [];
    await this.getProjectImages();
    const numberOfImageDatei = this.getNumberOfImage(fileRef['name']);
    if (numberOfImageDatei === 1) {
      await updateDoc(threadDocRef, { uploadedFile: '' });
      await deleteObject(fileRef);
    } else {
      await updateDoc(threadDocRef, { uploadedFile: '' });
    }

  } catch (error) {
    console.error(`Fehler beim Löschen der Datei ${this.uploadedFileName}:`, error);
  }
}



async getProjectImages() {
  const usersCollection = collection(this.firestore, 'users');
  const usersQuerySnapshot = await getDocs(query(usersCollection));

  usersQuerySnapshot.forEach((userDoc) => {
    const userData: DocumentData = userDoc.data();

    if (userData['avatarSrc']) {
      const urlParts = userData['avatarSrc'].split('/');
      const fileNameWithQueryParams = urlParts[urlParts.length - 1];
      const parts = fileNameWithQueryParams.split('?');
      const fileName = parts[0];

      this.projectImages.push(fileName);
    }
  });
  const channelsCollection = collection(this.firestore, 'channels');
  const channelsQuerySnapshot = await getDocs(query(channelsCollection));

  for (const channelsDoc of channelsQuerySnapshot.docs) {
    const threadsCollection = collection(channelsDoc.ref, 'threads');
    const threadsQuerySnapshot = await getDocs(query(threadsCollection));

    threadsQuerySnapshot.forEach(async (threadDoc) => {
      const threadData: DocumentData = threadDoc.data();

      if (threadData['uploadedFile']) {
        const urlParts = threadData['uploadedFile'].split('/');
        const fileNameWithQueryParams = urlParts[urlParts.length - 1];
        const parts = fileNameWithQueryParams.split('?');
        const fileName = parts[0];

        this.projectImages.push(fileName);
      }
      const answersCollection = collection(threadDoc.ref, 'answers');
      const answersQuerySnapshot = await getDocs(query(answersCollection));

      answersQuerySnapshot.forEach((answerDoc) => {
        const answerData: DocumentData = answerDoc.data();

        if (answerData['uploadedFile']) {
          const urlParts = answerData['uploadedFile'].split('/');
          const fileNameWithQueryParams = urlParts[urlParts.length - 1];
          const parts = fileNameWithQueryParams.split('?');
          const fileName = parts[0];
          this.projectImages.push(fileName);
        }
      });
    });
  }
  console.log('this.projectImages', this.projectImages);
}


}