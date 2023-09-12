import { Injectable, inject } from '@angular/core';
import { Firestore, doc, getDoc, onSnapshot } from '@angular/fire/firestore';
import { Channel } from 'src/models/channel.class';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ChannelServiceService {
  firestore: Firestore = inject(Firestore);
  private _currentChannel_ID = new BehaviorSubject<string | null>(null);
  private _currentChannel = new BehaviorSubject<Channel | null>(null);

  currentChannel: Channel;


  get currentChannel$() {
    return this._currentChannel.asObservable();
  }

  set currentChannel_ID(value: string) {
    this._currentChannel_ID.next(value);

    const channelCollection = doc(this.firestore, 'channels', value);
    onSnapshot(channelCollection, (channelDoc) => {
      if (channelDoc.exists()) {
        this._currentChannel.next(new Channel(channelDoc.data()));
        // console.log(channelDoc.data());
      } else {
        this._currentChannel.next(null);
      }
    });
  }


  // get currentChannel_ID$() {
  //   return this._currentChannel_ID.asObservable();
  // }

  // set currentChannel_ID(value: string) {
  //   this._currentChannel_ID.next(value);
  // }

  // get currentChannel_ID() {
  //   return this._currentChannel_ID.getValue();
  // } 

  // const channelCollection = doc(this.firestore, 'channels', newChannelId);
}