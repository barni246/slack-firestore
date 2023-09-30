import { Injectable, inject } from '@angular/core';
import { Firestore, doc, onSnapshot } from '@angular/fire/firestore';
import { Channel } from 'src/models/channel.class';
import { BehaviorSubject, Observable } from 'rxjs';
import { Thread } from 'src/models/thread.class';
import { DirectMessage } from 'src/models/direct-message.class';
import { AccountServiceService } from './account-service.service';
import { User } from 'src/models/user.class';

@Injectable({
  providedIn: 'root'
})
export class ChannelServiceService {
  firestore: Firestore = inject(Firestore);

  private _currentChannel_ID = new BehaviorSubject<string | null>(null);
  private _currentChannel = new BehaviorSubject<Channel | null>(null);

  private _currentThread_ID = new BehaviorSubject<string | null>(null);
  private _currentThread = new BehaviorSubject<Thread | null>(null);

  private _currentDmChannel_ID = new BehaviorSubject<string | null>(null);
  private _currentDmChannel = new BehaviorSubject<DirectMessage | null>(null);

  savedDmPartner: User = new User();
  savedChannel_ID: string;

  private _isOwnDmChannel = new BehaviorSubject<boolean>(false);
  noCurrentChannel: boolean = true;
  inDirectMessage: boolean = false;
  channelOwnerEqualCurrentUser: boolean = false;

  constructor(private accountService: AccountServiceService) { }


  /**
   * Observable to get the currently opened channel.
   */
  get currentChannel$() {
    return this._currentChannel.asObservable();
  }


  /**
   * Setter to set the current channel ID and fetch its data.
   */
  set currentChannel_ID(value: string) {
    this._currentChannel_ID.next(value);

    const channelCollection = doc(this.firestore, 'channels', value);
    this.savedChannel_ID = value;
    onSnapshot(channelCollection, (channelDoc) => {
      if (channelDoc.exists()) {
        this._currentChannel.next(new Channel(channelDoc.data()));
      } else {
        this._currentChannel.next(null);
      }
    });
  }


  /**
   * Observable to get the currently opened thread.
   */
  get currentThread$() {
    return this._currentThread.asObservable();
  }


  /**
   * Setter to set the current thread ID and fetch its data.
   */
  set currentThread_ID(value: string) {
    this._currentThread_ID.next(value);

    const channelDocRef = doc(this.firestore, 'channels', this.savedChannel_ID);
    const threadCollection = doc(channelDocRef, 'threads', value);
    onSnapshot(threadCollection, (threadDoc) => {
      if (threadDoc.exists()) {
        this._currentThread.next(new Thread(threadDoc.data()));
      } else {
        this._currentThread.next(null);
      }
    });
  }


  /**
   * Observable to get the currently opened direct message channel.
   */
  get currentDmChannel$() {
    return this._currentDmChannel.asObservable();
  }


  /**
   * Setter to set the current direct message channel ID and fetch its data.
   */
  set currentDmChannel_ID(value: string) {
    this._currentDmChannel_ID.next(value);

    const dmCollection = doc(this.firestore, 'direct-messages', value);
    onSnapshot(dmCollection, (dmDoc) => {
      if (dmDoc.exists()) {
        this._currentDmChannel.next(new DirectMessage(dmDoc.data()));
      } else {
        this._currentDmChannel.next(null);
      }
    });
  }


  /**
   * Checks if the logged-in user is the owner of the opened direct message  channel.
   * @param {Channel} channel - The channel to check against.
   */
  checkChannelOwner(channel: Channel) {
    const loggedInUserId = this.accountService.getLoggedInUser().id;
    if (channel.owner === loggedInUserId) {
      this.channelOwnerEqualCurrentUser = true;
    }
  }


  /**
   * Observable to get the status if the current direct message channel is owned by the logged-in user.
   */
  get isOwnDmChannel$(): Observable<boolean> {
    return this._isOwnDmChannel.asObservable();
  }


  /**
   * Setter to set the status if the current direct message channel is owned by the logged-in user.
   */
  set isOwnDmChannel(value: boolean) {
    this._isOwnDmChannel.next(value);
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

  timestampToDate(timestamp: { seconds: number, nanoseconds: number }): Date {
    return new Date(timestamp.seconds * 1000 + timestamp.nanoseconds / 1000000);
  }

  threadSentOnNewDate(index: number, threads: any[]): boolean {
    if (index === threads.length - 1) return false;
    const currentDate = this.getFormattedDate(threads[index].date);
    const nextDate = this.getFormattedDate(threads[index + 1].date);
    return currentDate === nextDate;
  }
}