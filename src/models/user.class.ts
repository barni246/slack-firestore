export class User {
    id: number; // Neue Eigenschaft für die Benutzer-ID
    name: string;
    email: string;
    password: string;
    loggedIn: boolean;

    constructor(obj?: any) {
        this.id = obj ? obj.id : ''; // Initialisierung der ID
        this.name = obj ? obj.name : '';
        this.email = obj ? obj.email : '';
        this.password = obj ? obj.password : '';
        this.loggedIn = obj ? obj.loggedIn : false; // Standardwert auf false
    }

    public toJSON() {
        return {
            id: this.id, // Die ID wird nun in das JSON aufgenommen
            name: this.name,
            email: this.email,
            password: this.password,
            loggedIn: this.loggedIn
        };
    }
}