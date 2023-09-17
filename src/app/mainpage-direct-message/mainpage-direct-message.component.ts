import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { NgForm } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { ChannelServiceService } from '../channel-service.service';
import { AccountServiceService } from '../account-service.service';
import { ChatServiceService } from '../chat-service.service';
import { EmojiEvent } from '@ctrl/ngx-emoji-mart/ngx-emoji';
import { DialogEmojisComponent } from '../dialog-emojis/dialog-emojis.component';
import { Firestore, addDoc, collection, doc, onSnapshot, updateDoc } from '@angular/fire/firestore';
import { Subscription } from 'rxjs';
import { Unsubscribe } from '@angular/fire/auth';
import { Thread } from 'src/models/thread.class';

@Component({
  selector: 'app-mainpage-direct-message',
  templateUrl: './mainpage-direct-message.component.html',
  styleUrls: ['./mainpage-direct-message.component.scss']
})
export class MainpageDirectMessageComponent implements OnInit, OnDestroy {
  firestore: Firestore = inject(Firestore);
  private subscription: Subscription;

  hoverPlusIcon: boolean = false;
  hoverSmileyIcon: boolean = false;
  hoverAtIcon: boolean = false;
  hoverAddClientIcon: boolean = false;
  loading: boolean = false;

  unsubThreads: Unsubscribe;

  currentDM;
  threads = [];

  directMessage = new Thread();
  message

  constructor(
    public dialog: MatDialog,
    public channelService: ChannelServiceService,
    public accountService: AccountServiceService,
    public chatService: ChatServiceService) {
    this.chatService.serviceThread = this.message;
  }

  ngOnInit(): void {
    this.subscription = this.channelService.currentDm$.subscribe(message => {
      if (message && Object.keys(message).length > 0) {
        this.currentDM = message;
        this.setupDMs();
      }
    });
  }

  setupDMs() {
    const dmDocRef = doc(this.firestore, 'direct-messages', this.currentDM.id);
    const threadCollection = collection(dmDocRef, 'threads');

    this.unsubThreads = onSnapshot(threadCollection, async (threadSnapshot) => {
      this.threads = [];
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
      const dmDocRef = doc(dmCollection, this.currentDM.id);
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
      this.message.content = '';
      this.loading = false;
    }
  }

  timestampToDate(timestamp: { seconds: number, nanoseconds: number }): Date {
    return new Date(timestamp.seconds * 1000 + timestamp.nanoseconds / 1000000);
  }

  openDialog() {
    this.dialog.open(DialogEmojisComponent, { restoreFocus: false });
  }

  insertEmoji(event: EmojiEvent) {
    this.chatService.insertEmoji(event);
  }

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }

    if (this.unsubThreads) {
      this.unsubThreads();
    }
  }
}
