import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { NgForm } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { ChannelServiceService } from '../channel-service.service';
import { AccountServiceService } from '../account-service.service';
import { ChatServiceService } from '../chat-service.service';
import { EmojiEvent } from '@ctrl/ngx-emoji-mart/ngx-emoji';
import { DialogEmojisComponent } from '../dialog-emojis/dialog-emojis.component';
import { Firestore, addDoc, collection, doc, getDoc, onSnapshot, updateDoc } from '@angular/fire/firestore';
import { Subscription } from 'rxjs';
import { Unsubscribe } from '@angular/fire/auth';
import { Thread } from 'src/models/thread.class';
import { DirectMessage } from 'src/models/direct-message.class';
import { User } from 'src/models/user.class';

@Component({
  selector: 'app-mainpage-direct-message',
  templateUrl: './mainpage-direct-message.component.html',
  styleUrls: ['./mainpage-direct-message.component.scss']
})
export class MainpageDirectMessageComponent implements OnInit, OnDestroy {
  firestore: Firestore = inject(Firestore);

  private subscription: Subscription;
  unsubThreads: Unsubscribe;

  currentDmChannel = new DirectMessage();
  directMessage = new Thread();
  threads = [];
  // message_3;

  isThreadsEmpty: boolean = false;
  loading: boolean = false;

  hoveredThreadId: number | null = null;
  ownThreadId: number | null = null;
  inEditMessage: number | null = null;

  loadedMessageContent: string;

  constructor(
    public dialog: MatDialog,
    public channelService: ChannelServiceService,
    public accountService: AccountServiceService,
    public chatService: ChatServiceService) {
    // this.chatService.serviceThread = this.message;
  }

  ngOnInit(): void {
    this.subscription = this.channelService.currentDmChannel$.subscribe(dmChannel => {
      if (dmChannel && Object.keys(dmChannel).length > 0) {
        this.currentDmChannel = dmChannel;
        this.setupDMs();
      }
    });
  }

  setupDMs() {
    const dmDocRef = doc(this.firestore, 'direct-messages', this.currentDmChannel.id);
    const threadCollection = collection(dmDocRef, 'threads');

    this.unsubThreads = onSnapshot(threadCollection, async (threadSnapshot) => {
      this.threads = [];
      this.isThreadsEmpty = threadSnapshot.size === 0;
      threadSnapshot.forEach(element => {
        const threadData = element.data();
        this.threads.push(threadData);
      });

      this.threads.sort((a, b) => {
        const dateA = this.timestampToDate(a.date);
        const dateB = this.timestampToDate(b.date);
        return dateB.getTime() - dateA.getTime();
      });
    });
  }

  async sendMessage(form: NgForm) {
    if (form.valid) {
      this.loading = true;
      const dmCollection = collection(this.firestore, 'direct-messages');
      const dmDocRef = doc(dmCollection, this.currentDmChannel.id);
      const threadCollection = collection(dmDocRef, 'threads');

      this.directMessage.date = new Date();
      this.directMessage.ownerID = this.accountService.getLoggedInUser().id;
      this.directMessage.ownerName = this.accountService.getLoggedInUser().name;
      this.directMessage.ownerAvatarSrc = this.accountService.getLoggedInUser().avatarSrc;

      const threadData = this.directMessage.toJSON();
      const newThread = await addDoc(threadCollection, threadData);

      const threadDocRef = doc(threadCollection, newThread.id);
      await updateDoc(threadDocRef, {
        id: newThread.id
      });

      form.resetForm();
      // this.message.content = '';
      this.loading = false;
    }
  }

  timestampToDate(timestamp: { seconds: number, nanoseconds: number }): Date {
    return new Date(timestamp.seconds * 1000 + timestamp.nanoseconds / 1000000);
  }

  getFormattedTime(timestamp: any) {
    const date = this.timestampToDate(timestamp);
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');

    const formattedTime = `${hours}:${minutes} Uhr`;
    return formattedTime;
  }

  getFormattedDate(timestamp: { seconds: number, nanoseconds: number }): string {
    const options: Intl.DateTimeFormatOptions = {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    };
    const date = this.timestampToDate(timestamp);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dateToCompare = new Date(date.getTime());
    dateToCompare.setHours(0, 0, 0, 0);
    if (dateToCompare.getTime() === today.getTime()) {
      return 'Heute';
    } else {
      return new Intl.DateTimeFormat('de-DE', options).format(date);
    }
  }

  threadSentOnNewDate(index: number, threads: any[]): boolean {
    if (index === threads.length - 1) return false;
    const currentDate = this.getFormattedDate(threads[index].date);
    const nextDate = this.getFormattedDate(threads[index + 1].date);
    return currentDate === nextDate;
  }

  openDialog() {
    this.dialog.open(DialogEmojisComponent, { restoreFocus: false });
  }

  openDialogThread(thread) {

  }

  closeEdit() {
    this.inEditMessage = null;
  }

  async openEditMessage(threadId: any, i: number) {
    this.inEditMessage = i;
    const dmDocRef = doc(this.firestore, 'direct-messages', this.currentDmChannel.id);
    const threadDocRef = doc(dmDocRef, 'threads', threadId);

    const docSnapshot = await getDoc(threadDocRef);
    if (docSnapshot.exists()) {
      this.threads[i].editMessageContent = docSnapshot.data()['content'];
    }
  }

  async editMessage(threadId: any, i: number) {
    const dmDocRef = doc(this.firestore, 'direct-messages', this.currentDmChannel.id);
    const threadDocRef = doc(dmDocRef, 'threads', threadId);

    await updateDoc(threadDocRef, {
      content: this.threads[i].editMessageContent
    });

    this.inEditMessage = null;
  }

  // insertEmoji(event: EmojiEvent) {
  //   this.chatService.insertEmoji(event);
  // }

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }

    if (this.unsubThreads) {
      this.unsubThreads();
    }
  }
}
