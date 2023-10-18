import { Injectable, inject } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Thread } from 'src/models/thread.class';
import { Channel } from 'src/models/channel.class';
import { DocumentData, DocumentReference, Firestore, collection, doc, getDoc, getDocs, query } from '@angular/fire/firestore';
import { deleteObject, getDownloadURL, getStorage, ref, uploadBytesResumable } from '@angular/fire/storage';
import { AccountServiceService } from './account-service.service';

@Injectable({
  providedIn: 'root'
})
export class ChatServiceService {
  serviceThread: Thread = new Thread();
  ownerData: Thread = new Thread();
  isContent: boolean = false;
  isEditMessageContent: boolean = false;

  firestore: Firestore = inject(Firestore);
  private userListSubject = new BehaviorSubject<any[]>([]);
  private channelListSubject = new BehaviorSubject<any[]>([]);

  userList$ = this.userListSubject.asObservable();
  channelList$ = this.channelListSubject.asObservable();

  private storage = getStorage();
  projectImages: string[] = [];                   // upload image
  currentUploadedFile: string;                   // upload image
  uploadedFileUrls: any[] = [];                       // upload image
  uploadedFileChat: string = '';                       // upload image
  uploadedFileThreads: string = '';                       // upload image
  uploadedFileDm: string = '';                       // upload image
  dateiName: string = '';                               // upload image
  uploadedFileName: string = '';                        // upload image
  userCollection = collection(this.firestore, 'users');
  channelCollection = collection(this.firestore, 'channels');
  currentChannel: Channel = new Channel();

  currentImageToDelete: any;
  uploading: boolean = false;

  constructor(public accountService: AccountServiceService) {
    this.loadUsers();
    this.loadChannels();
  }

  private async loadUsers() {
    const userDocs = await getDocs(collection(this.firestore, "users"));
    const users = userDocs.docs.map((doc) => doc.data());
    this.userListSubject.next(users);
  }

  private async loadChannels() {
    const channelDocs = await getDocs(collection(this.firestore, "channels"));
    const channels = channelDocs.docs.map((doc) => doc.data());
    this.channelListSubject.next(channels);
  }


  // ***********************************  upload and delete images  *******************************




  async uploadImage(event: any, inputId: any) {

    try {
      this.uploading = true;
      const file = event.target.files[0];
      const filePath = `${file.name}`;
      //localStorage.setItem('currentImage', JSON.stringify(filePath));
      const fileRef = ref(this.storage, filePath);
      const uploadTask = uploadBytesResumable(fileRef, file);
      const snapshot = await uploadTask;
      const downloadURL = await getDownloadURL(snapshot.ref);
      this.accountService.imagePathService = downloadURL;
      if (inputId === 'fileInputChat') {
        this.uploadedFileChat = downloadURL
      }
      if (inputId === 'fileInputThread') {
        this.uploadedFileThreads = downloadURL
      }
      if (inputId === 'fileInputDm') {
        this.uploadedFileDm = downloadURL
      }
      this.dateiName = filePath;
      let fileInputChat = document.getElementById('fileInputChat') as HTMLInputElement;
      if (fileInputChat) {
        fileInputChat.value = '';
      }
      let fileInputThread = document.getElementById('fileInputThread') as HTMLInputElement;
      if (fileInputThread) {
        fileInputThread.value = '';
      }
      let fileInputDm = document.getElementById('fileInputDm') as HTMLInputElement;
      if (fileInputDm) {
        fileInputDm.value = '';
      }
      this.uploading = false;
    } catch (error) {
      console.error('Fehler beim Hochladen und Auslesen des Bildes:', error);
    }
  }


  // checkImageInLocalStorage() {
  //   const storedImage = localStorage.getItem('currentImage');
  //   if (storedImage) {
  //     const fileName = JSON.parse(storedImage);
  //     this.deletePreviewImage(fileName);
  //   }
  // }


  async deletePreviewImage(fileName) {

    const fileRef = ref(this.storage, fileName);
    this.projectImages = [];
    await this.getProjectImages();
    if (fileRef['name']) {
      this.getNumberOfImage(fileRef['name']);
      const numberOfImageDatei = this.getNumberOfImage(fileRef['name']);
      if (numberOfImageDatei === 0) {
        this.uploadedFileChat = '';
        this.uploadedFileThreads = '';
        this.uploadedFileDm = '';
        this.dateiName = '';
        await deleteObject(fileRef);
      } else {
        this.uploadedFileChat = '';
        this.uploadedFileThreads = '';
        this.uploadedFileDm = '';
      }
    }
  }


  // getNumberOfImage(currentImage: string): number {
  //   const count = this.projectImages.filter(image => image === currentImage).length;
  //   return count;
  // }


  // // splitUrltoFileName(url) {
  // //   const urlParts = url.split('/');
  // //   const fileNameWithQueryParams = urlParts[urlParts.length - 1];
  // //   const fileName = fileNameWithQueryParams.split('?')[0];
  // //   this.uploadedFileName = fileName;
  // // }


  // splitUrltoFileName(url) {
  //   if (url) {
  //     const urlParts = url.split('/');
  //     const fileNameWithQueryParams = urlParts[urlParts.length - 1];
  //     const parts = fileNameWithQueryParams.split('?');
  //     const fileName = parts[0];
  //     this.uploadedFileName = fileName;
  //   }
  // }


  // async deleteImage(threadId: string) {
  //   try {
  //     const channelDocRef = doc(this.channelCollection, this.currentChannel.id);
  //     const threadDocRef = doc(channelDocRef, 'threads', threadId);
  //     console.log('1');

  //     const threadData = (await getDoc(threadDocRef)).data();

  //     console.log('2');
  //     const threadUrl = threadData['uploadedFile'];
  //     console.log(threadUrl);

  //     console.log('3');
  //     this.splitUrltoFileName(threadUrl);
  //     const fileRef = ref(this.storage, this.uploadedFileName);
  //     this.projectImages = [];
  //     await this.getProjectImages();
  //     const numberOfImageDatei = this.getNumberOfImage(fileRef['name']);
  //     if (numberOfImageDatei === 1) {
  //       // await updateDoc(threadDocRef, { uploadedFile: '' });
  //       await deleteObject(fileRef);
  //     // } else {
  //     //   await updateDoc(threadDocRef, { uploadedFile: '' });
  //     }

  //   } catch (error) {
  //     console.error(`Fehler beim Löschen der Datei ${this.uploadedFileName}:`, error);
  //   }
  // }


  // async deleteImageAnswer(threadId: string, answerId: string) {
  //   try {
  //     const channelDocRef = doc(this.channelCollection, this.currentChannel.id);
  //     const threadDocRef = doc(channelDocRef, 'threads', threadId);
  //     const answersCollection = collection(threadDocRef, 'answers');

  //     console.log('1', threadId);

  //     const answerDocRef = doc(answersCollection, answerId);
  //     const answerData = (await getDoc(answerDocRef)).data();

  //     console.log('2', answerId);
  //     const threadUrl = answerData['uploadedFile'];
  //     console.log(threadUrl);

  //     console.log('3');
  //     this.splitUrltoFileName(threadUrl);
  //     const fileRef = ref(this.storage, this.uploadedFileName);
  //     this.projectImages = [];
  //     await this.getProjectImages();
  //     const numberOfImageDatei = this.getNumberOfImage(fileRef['name']);
  //     if (numberOfImageDatei === 1) {
  //       // await updateDoc(threadDocRef, { uploadedFile: '' });
  //       await deleteObject(fileRef);
  //     }
  //     // } else {
  //     // await updateDoc(threadDocRef, { uploadedFile: '' });
  //     // }

  //   } catch (error) {
  //     console.error(`Fehler beim Löschen der Datei ${this.uploadedFileName}:`, error);
  //   }
  // }



  // async getProjectImages() {
  //   await this.getDMThreadsImages();
  //   await this.getUsersImages();
  //   await this.getChannelsImages();
  //   //console.log('this.projectImages', this.projectImages);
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



  getNumberOfImage(currentImage: string): number {
    console.log('currentImage', currentImage);
    const count = this.projectImages.filter(image => image === currentImage).length;
    console.log('count', count);
    return count;
  }

  splitUrltoFileName(url: string): string {
    const urlParts = url.split('/');
    const fileNameWithQueryParams = urlParts[urlParts.length - 1];
    const parts = fileNameWithQueryParams.split('?');
    return parts[0];
  }

  async getUrlToDelete(channelId: string, threadId: string, answerId?: string) {
    this.currentImageToDelete = '';
    try {
      const channelDocRef = doc(this.channelCollection, channelId);
      let docRef: DocumentReference;

      if (answerId) {
        const threadDocRef = doc(channelDocRef, 'threads', threadId);
        docRef = doc(collection(threadDocRef, 'answers'), answerId);
      } else {
        docRef = doc(channelDocRef, 'threads', threadId);
      }

      const data = (await getDoc(docRef)).data();
      const threadUrl = data['uploadedFile'];

      const fileName = this.splitUrltoFileName(threadUrl);

      const fileRef = ref(this.storage, fileName);
      this.projectImages = [];
      await this.getProjectImages();

      const numberOfImageDatei = this.getNumberOfImage(fileRef['name']);
      if (numberOfImageDatei === 1) {
        this.currentImageToDelete = fileRef;
      }
    } catch (error) {
      console.error(`Fehler beim Löschen der Datei ${this.uploadedFileName}:`, error);
    }
  }

  async deleteImage() {
    await deleteObject(this.currentImageToDelete);
  }

  async saveImageUrlThread(threadId: string) {
    await this.getUrlToDelete(this.currentChannel.id, threadId);
  }

  async saveImageUrlAnswer(threadId: string, answerId: string) {
    await this.getUrlToDelete(this.currentChannel.id, threadId, answerId);
  }

  async getProjectImages() {
    await this.getDMThreadsImages();
    await this.getUsersImages();
    await this.getChannelsImages();
  }

  private async getImagesFromDocument(data: DocumentData): Promise<void> {
    this.extractAndPushImage(data['uploadedFile']);
  }

  private async getAvatarImagesFromDocument(data: DocumentData): Promise<void> {
    this.extractAndPushImage(data['avatarSrc']);
  }

  private extractAndPushImage(uploadedFile: string): void {
    if (uploadedFile) {
      const fileName = this.splitUrltoFileName(uploadedFile);
      this.projectImages.push(fileName);
    }
  }

  private async traverseSubCollection(docRef: DocumentReference, subCollectionPath: string): Promise<void> {
    const subCollection = collection(docRef, subCollectionPath);
    const subQuerySnapshot = await getDocs(query(subCollection));

    for (const subDoc of subQuerySnapshot.docs) {
      await this.getImagesFromDocument(subDoc.data());

      if (subCollectionPath === 'threads') {
        await this.traverseSubCollection(subDoc.ref, 'answers');
      }
    }
  }

  async getDMThreadsImages() {
    const dMCollection = collection(this.firestore, 'direct-messages');
    const dMQuerySnapshot = await getDocs(query(dMCollection));
    for (const dMDoc of dMQuerySnapshot.docs) {
      await this.traverseSubCollection(dMDoc.ref, 'threads');
    }
  }

  async getUsersImages() {
    const usersCollection = collection(this.firestore, 'users');
    const usersQuerySnapshot = await getDocs(query(usersCollection));

    for (const userDoc of usersQuerySnapshot.docs) {
      this.getAvatarImagesFromDocument(userDoc.data());
      await this.traverseSubCollection(userDoc.ref, 'self-messages');
    }
  }

  async getChannelsImages() {
    const channelsCollection = collection(this.firestore, 'channels');
    const channelsQuerySnapshot = await getDocs(query(channelsCollection));

    for (const channelDoc of channelsQuerySnapshot.docs) {
      await this.traverseSubCollection(channelDoc.ref, 'threads');
    }
  }
}
