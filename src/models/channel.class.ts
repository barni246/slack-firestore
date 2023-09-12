export class Channel {
    name: string;
    description: string;
    owner: string;
    date: any;
    members: any[] = [];
    threads: any[] = [];
    uid: any;

    constructor(obj?: any) {
        this.name = obj && obj.name ? obj.name : '';
        this.description = obj && obj.description ? obj.description : '';
        this.owner = obj && obj.owner ? obj.owner : '';
        this.date = obj && obj.date ? obj.date : '';
        this.members = obj && obj.members ? obj.members : [];
        this.threads = obj && obj.threads ? obj.threads : [];
        this.uid = obj && obj.uid ? obj.uid : '';
    }

    public toJSON() {
        return {
            name: this.name,
            description: this.description,
            owner: this.owner,
            date: this.date,
            members: this.members,
            threads: this.threads,
            uid: this.uid
        };
    }
}