import { Component, EventEmitter, OnDestroy, OnInit, Output, inject } from '@angular/core';
import { ChannelServiceService } from '../channel-service.service';
import { Subscription } from 'rxjs';
import { Thread } from 'src/models/thread.class';
import { Firestore, addDoc, collection, deleteDoc, doc, getDoc, getDocs, increment, limit, onSnapshot, orderBy, query, updateDoc } from '@angular/fire/firestore';
import { Unsubscribe } from '@angular/fire/auth';
import { AccountServiceService } from '../account-service.service';
import { NgForm } from '@angular/forms';
import { ChatServiceService } from '../chat-service.service';
import { MatDialog } from '@angular/material/dialog';
import { DialogEmojisComponent } from '../dialog-emojis/dialog-emojis.component';
import { Channel } from 'src/models/channel.class';
import { DialogUserProfileComponent } from '../dialog-user-profile/dialog-user-profile.component';
import { User } from 'src/models/user.class';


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

  loading: boolean = false;

  hoveredThreadId: number | null = null;
  ownThreadId: number | null = null;
  inEditMessage: number | null = null;
  hoveredThumbUp: number | null = null;
  hoveredThumbDown: number | null = null;

  loadedMessageContent: string;

  constructor(public dialog: MatDialog,
    public channelService: ChannelServiceService,
    public chatService: ChatServiceService,
    public accountService: AccountServiceService) { }


  ngOnInit() {
    this.channelSubscription = this.channelService.currentChannel$.subscribe(channel => {
      if (channel && Object.keys(channel).length > 0) {
        this.currentChannel = channel;
      }
    });
    this.threadSubscription = this.channelService.currentThread$.subscribe(thread => {
      if (thread && Object.keys(thread).length > 0) {
        this.currentThread = thread;
        this.setupAnswers(this.currentThread.id);
      }
    });
      this.checkUserAktivity(this.accountService.getLoggedInUser());
  }

  setupAnswers(threadID: string) {
    const channelDocRef = doc(this.firestore, 'channels', this.currentChannel.id);
    const threadDocRef = doc(channelDocRef, 'threads', threadID);
    const answerCollection = collection(threadDocRef, 'answers');

    this.unsubAnswers = onSnapshot(answerCollection, async (answerSnapshot) => {
      this.threadAnswers = [];
      answerSnapshot.forEach(element => {
        const threadData = element.data();
        this.threadAnswers.push(threadData);
        
      });

      this.threadAnswers.sort((a, b) => {
        const dateA = this.channelService.timestampToDate(a.date);
        const dateB = this.channelService.timestampToDate(b.date);
        return dateA.getTime() - dateB.getTime();
      });
    });
  }

  async sendMessage(form: NgForm) {
    if (form.valid) {
      this.loading = true;
      const channelDocRef = doc(this.firestore, 'channels', this.currentChannel.id);
      const threadDocRef = doc(channelDocRef, 'threads', this.currentThread.id);
      const answerCollection = collection(threadDocRef, 'answers');

      this.message.date = new Date();
      this.message.ownerID = this.accountService.getLoggedInUser().id;
      this.message.ownerName = this.accountService.getLoggedInUser().name;
      this.message.ownerAvatarSrc = this.accountService.getLoggedInUser().avatarSrc;
      this.message.ownerEmail = this.accountService.getLoggedInUser().email;

      const threadData = this.message.toJSON();
      const newAnswer = await addDoc(answerCollection, threadData);

      const answerDocRef = doc(answerCollection, newAnswer.id);
      await updateDoc(answerDocRef, {
        id: newAnswer.id
      });

      await updateDoc(threadDocRef, {
        lastAnswerTime: new Date(),
        amountOfAnswers: increment(1)
      });
      this.userIsActive();
      form.resetForm();
      this.message.content = '';
      this.loading = false;
      this.chatService.isContent = false;
    }
  }

  closeEdit() {
    this.inEditMessage = null;
  }

  async openEditMessage(answerId: any, i: number) {
    this.inEditMessage = i;
    const channelDocRef = doc(this.firestore, 'channels', this.currentChannel.id);
    const threadDocRef = doc(channelDocRef, 'threads', this.currentThread.id);
    const answerCollection = collection(threadDocRef, 'answers');
    const answerDocRef = doc(answerCollection, answerId);

    const docSnapshot = await getDoc(answerDocRef);
    if (docSnapshot.exists()) {
      this.threadAnswers[i].editMessageContent = docSnapshot.data()['content'];
      this.barni = this.threadAnswers[i].editMessageContent;
    }
  }

barni:any;
  async editMessage(answerId: any, i: number) {
    const channelDocRef = doc(this.firestore, 'channels', this.currentChannel.id);
    const threadDocRef = doc(channelDocRef, 'threads', this.currentThread.id);
    const answerCollection = collection(threadDocRef, 'answers');
    const answerDocRef = doc(answerCollection, answerId);

    await updateDoc(answerDocRef, {
      content: this.threadAnswers[i].editMessageContent
    });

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

  closeThreads() {
    this.closeEvent.emit();
  }

  ngOnDestroy() {
    if (this.channelSubscription) {
      this.channelSubscription.unsubscribe();
    }

    if (this.threadSubscription) {
      this.threadSubscription.unsubscribe();
    }

    if (this.unsubAnswers) {
      this.unsubAnswers();
    }
  }

  openDialogThread(currentThread: any) {
    this.chatService.ownerData = currentThread;
    // event.preventDefault();
    this.dialog.open(DialogUserProfileComponent, { restoreFocus: false });
  }

  openDialogEmojisThradsComp() {
    this.chatService.serviceThread = this.message;
    this.chatService.isContent = true;
    //event.preventDefault();
    this.dialog.open(DialogEmojisComponent, { restoreFocus: false });
  }


  openDialogEmojisThreadEditDm(indexOfthread:number) { 
  this.chatService.isEditMessageContent = true;
  this.chatService.serviceThread = this.threadAnswers[indexOfthread];
  event.preventDefault();
    this.dialog.open(DialogEmojisComponent, { restoreFocus: false });
  }


  async addReaction(answerId: string, reactionType: string, userName: string) {
    const channelDocRef = doc(this.firestore, 'channels', this.currentChannel.id);
    const threadDocRef = doc(channelDocRef, 'threads', this.currentThread.id);
    const answerCollection = collection(threadDocRef, 'answers');
    const answerDocRef = doc(answerCollection, answerId);

    const answerSnap = await getDoc(answerDocRef);
    const answerData = answerSnap.data() as Thread;
    const userReactions = answerData.userReactions || {};

    // If user has already reacted with the same reaction, remove it, otherwise set/update the reaction
    if (userReactions[userName] === reactionType) {
      delete userReactions[userName];
    } else {
      userReactions[userName] = reactionType;
    }

    await updateDoc(answerDocRef, {
      userReactions: userReactions
    });
  }

  async deleteMessage(answerId: string) {
    const channelDocRef = doc(this.firestore, 'channels', this.currentChannel.id);
    const threadDocRef = doc(channelDocRef, 'threads', this.currentThread.id);
    const answerCollection = collection(threadDocRef, 'answers');

    // Delete the answer.
    const answerDocRef = doc(answerCollection, answerId);
    await deleteDoc(answerDocRef);

    // Update the count of answers by decrementing by 1.
    await updateDoc(threadDocRef, {
      amountOfAnswers: increment(-1)
    });

    // Fetch the current thread data.
    const threadSnapshot = await getDoc(threadDocRef);
    const threadData = threadSnapshot.data() as Thread;

    // If the updated amount of answers is now 0, clear the lastAnswerTime.
    if (threadData.amountOfAnswers === 0) {
      await updateDoc(threadDocRef, {
        lastAnswerTime: null // Or however you want to represent no answers.
      });
    } else {
      // Fetch the latest answer based on its date.
      const latestAnswerQuery = query(answerCollection, orderBy("date", "desc"), limit(1));
      const latestAnswerSnapshot = await getDocs(latestAnswerQuery);

      if (!latestAnswerSnapshot.empty) {
        const latestAnswer = latestAnswerSnapshot.docs[0];
        const answerData = latestAnswer.data() as Thread;
        await updateDoc(threadDocRef, {
          lastAnswerTime: answerData.date
        });
      }
    }
  }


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
        }, 30000);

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
      }, 30000);
    }
  }






}