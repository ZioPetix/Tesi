
/*
 * [ BREVE GUIDA ]
 * [ ESEMPIO D'USO ]
 * 
 * 
    let projectData = doRequest( "/project-manager" );

    let NServ = new NotificationService( {
        url: "http://backend.com:5050/whatever/",    // Potete inserire qualsiasi path, il servizio lo ignora, l'importante è l'hostname
        pid: projectData.ID                          // Questo parametro è opzionale, serve per avere informazioni su un progetto specifico
    } )

    NServ.on( "open", () => doWhatever )
    NServ.on( "close", () => doWhatever)
    NServ.on( "error", (err) => doWhatever )

    NServ.on( "*", (ev) => doWhateverAllEvents )  // Per ascoltare su qualsiasi evento

    NServ.on( Activity.USER_UPDATE, ( activity ) => {
        //
        // Notifica cambiamenti nei dati dell'utente
        //
        userData = activity.user;                   // dati dell'utente che ha fatto l'attività
        userUpdateField = activity.updated_fields   // lista dei nomi delle proprietà modificate
        userUpdateData = activity.update;           // mappa delle proprietà modificate
    } )

    NServ.on( Activity.TODO_UPDATE, ( activity ) => {
        //
        // Notifica cambiamenti nelle informazioni della todo, ma non sugli utenti assegnati/disassegnati
        // o se il completamento è stato annullato
        //
        oldTodoData = activity.todo;                // Contiene tutti i dati della todo prima che fossero modificati
        taskData = activity.task
        projectData = activity.project;

        todoChangedFields = activity.updated_fields;
        todoChangedData = activity.update               // mappa dei valori cambiati nella todo
    } )

    NServ.on( Activity.TODO_COMPLETED , (activity) => {
        // 
        // Notifica il completamento di una todo
        //
    } )

    //
    // Questi eventi notificano cambiamenti sugli utenti, per il progeto funziona in modo analogo
    //
    NServ.on( Activity.TODO_ASSIGN_USER, (activity) => {
        //
        // Notifica che degli utenti sono stati assegnati
        //
        todo = activity.todo
        new_assigned_users = activity.new_users         // Array di nuovi utenti
    } )
    NServ.on( Activity.TODO_UNASSIGN_USER, (activity) => {
        unassigned_users = activity.old_users;
    } )

    NServ.on( Activity.PROJECT_QUIT , (activity) => {
        //
        // Notifica che un utente è uscito volontariamente dal progetto
        //
    } )

 *
 * 
 * 
 * [ ESEMPIO ACTIVITY PARSER ]
 * 

    let projectData = doRequest( "/project-manager" );

    let act_list = []

    for ( let act of projectData.activities )
        act_list = act_list.concat( Activity.parseActivity(act) )

    doRender( act_list[0:5] );

 * 
 * 
 * [ INFO ATTIVITA ]
 * 
 
// Queste si ricevono sempre

    USER_UPDATE
    USER_DELETE

    PROJECT_CREATE
    PROJECT_UPDATE
    PROJECT_QUIT
    PROJECT_ADD_USER
    PROJECT_REMOVE_USER
    PROJECT_DELETE

// Queste si ricevono solo se {pid} è stato impostato

    TASK_CREATE
    TASK_UPDATE
    TASK_DELETE

    TODO_CREATE
    TODO_UPDATE
    TODO_COMPLETED
    TODO_ASSIGN_USER
    TODO_UNASSIGN_USER
    TODO_DELETE

*/

class Activity {


    // USER EVENTS
    static USER_UPDATE = "user_update";
    static USER_DELETE = "user_delete";


    // PROJECT EVENTS
    static PROJECT_CREATE = "project_create";

    static PROJECT_UPDATE = "project_update";               // dati del progetto aggiornati
    //static PROJECT_JOIN = "project_join";                   // tu sei stato aggiunto ad un progetto
    static PROJECT_QUIT = "project_quit";                   // un utente ha deciso di uscire dal progetto
    static PROJECT_ADD_USER = "project_add_user";           // degli utenti sono stati aggiunti al progetto
    static PROJECT_REMOVE_USER = "project_remove_user";     // qualcuno ha rimosso degli utenti dal progetto

    static PROJECT_DELETE = "project_delete";


    // TASK EVENTS
    static TASK_CREATE = "task_create";
    static TASK_UPDATE = "task_update";
    static TASK_DELETE = "task_delete";


    // TODO EVENTS
    static TODO_CREATE = "todo_create";

    static TODO_UPDATE = "todo_update";                 // I dati del todo sono stati modificati oppure completed è di nuovo 0
    static TODO_COMPLETED = "todo_completed";           // todo completata
    static TODO_ASSIGN_USER = "todo_assign_user";       // Qualcuno ha assegnato degli utenti ad una todo
    static TODO_UNASSIGN_USER = "todo_unassign_user";   // Qualcuno ha disassegnato degli utenti da una todo

    static TODO_DELETE = "todo_delete";



    // Dati dell'attività
    type;
    date;

    user = null;        // utente che l'ha svolta
    project = null;     // progetto in cui è stata svolta ( or null )
    task = null;        // task in cui è stata svolta 
    todo = null;        // todo in cui è stata svolta

    updated_fields = [];    // lista dei nomi dei campi aggiornati
    updates = null;         // oggetto associazioni campo-nuovoValore

    new_users = [];     // utenti aggiunti al progetto/todo 
    old_users = [];     // utenti rimossi dal progetto/todo

    rawActivity = null;     // oggetto ricevuto dal backend da cui è stata parsata questa attività

    static _copy( obj ){
        return JSON.parse(JSON.stringify(obj));
    }

    /**
     * Questo metodo converte una attività grezza in nuo o più oggetti Activity,
     * per esempio:
     * user_update<name, desc>      -> [ user_update<name, desc> ]
     * todo_update<name, completed> -> [ todo_update<name>, todo_completed<completed> ]
     * project_update<add_user, remove_user> -> [ project_add_user<add_user>, project_remove_user<remove_user> ]
     * 
     * @param {Object} obj  Json attività o evento contenete attività o attività grezza ottenuta dal backend
     * @returns {Array[Activity]}   // Lista di Activity ottenuta dal parsing
     */
    static parseActivities( obj ) {
        let ret = [];
        let objs = [];
        let raw_obj;
        let hot_field;

        if ( ! obj )
            throw new TypeError( "Activity.parseActivities: Argument is not valid a valid object" );

        try{
            if ( obj instanceof Event )
                obj = obj.details;

            if ( ( typeof obj == 'string' ) || (obj instanceof String) )
                obj = JSON.parse(obj);
        }catch(err){
            err.message = "Activity.parseActivities: Argument is not valid a valid object " + err.message;
            throw err;
        }

        for ( let field of [ "type", "date", "user", "project", "info" ] )
            if ( ! (field in obj) )
                throw new TypeError( "Activity.parseActivities: Argument is not valid a valid object, field "+field+" missing" );

        raw_obj = obj;
        obj = this._copy(raw_obj);

        obj.type = obj.type.toLowerCase();
        hot_field = obj.info;

        if ( obj.type.includes("project_create") )
            hot_field = obj.project;
        else if ( obj.type.includes("project_update") ) {
            
            hot_field = obj.info;

            if ( obj.info.add_user ) {
                objs.push( {
                    ...obj,
                    type: this.PROJECT_ADD_USER,
                    info: { add_user: Array.from(obj.info.add_user) }
                } );
                delete obj.info.add_user;
            }

            if ( obj.info.remove_user ) {
                let rem_list = obj.info.remove_user;

                if ( rem_list.some( (user) => user.email === obj.user.email ) ) {
                    objs.push( {
                        ...obj,
                        type: this.PROJECT_QUIT,
                        info: { remove_user: rem_list.filter((user) => user.email === obj.user.email) }
                    } )
                    obj.info.remove_user = rem_list.filter( (user) => user.email !== obj.user.email )
                }

                objs.push( {
                    ...obj,
                    type: this.PROJECT_REMOVE_USER,
                    info: { remove_user: obj.info.remove_user }
                } );
                delete obj.info.remove_user;
            }       
        }

        if ( obj.type.includes("todo_update") ) {
            let todo = obj.info.todo;
            hot_field = todo.update;

            if ( todo.update.completed ) // se il complited torna a 0 ignora questa eccezione
            {
                objs.push({
                    ...obj,
                    type: this.TODO_COMPLETED,
                    info: {
                        ...obj.info,
                        todo: {
                            ...todo,
                            update: {
                                completed: todo.update.completed
                            }
                        }
                    }
                })
                delete todo.update.completed;
            }

            if ( todo.update.assign_user ) {
                objs.push({
                    ...obj,
                    type: this.TODO_ASSIGN_USER,
                    info: {
                        ...obj.info,
                        todo: {
                            ...todo,
                            update: {
                                assign_user: todo.update.assign_user,
                            }
                        }
                    }
                })

                delete todo.update.assign_user;
            }

            if ( todo.update.unassign_user ) {
                objs.push({
                    ...obj,
                    type: this.TODO_UNASSIGN_USER,
                    info: {
                        ...obj.info,
                        todo: {
                            ...todo,
                            update: {
                                unassign_user: todo.update.unassign_user,
                            }
                        }
                    }
                })
                delete todo.update.unassign_user;
            }
        }

        if ( Object.keys(hot_field).length > 0 || (obj.type.includes('delete')) )
            objs.push( obj );

        for ( let actObj of objs ){
            let act = new Activity();
            act.#constructActivity( actObj );
            act.rawActivity = raw_obj;
            ret.push(act);
        }


        return ret;
    }


    #constructActivity ( obj ) {
        if ( ! obj )
            throw new TypeError( "Activity.contructor: Argument 1 is not a valid object" );


        if ( ! obj )
            throw new TypeError( "Activity.contructor: Argument 1 is not a valid Event" )

        this.type           = obj.type.toLowerCase();
        this.date           = obj.date;
        this.user           = obj.user;
        this.project        = obj.project;
        this.rawActivity    = obj;

        let updateObj;

        if ( this.type.startsWith( "user" ) || this.type.startsWith("project") )
            updateObj = {...obj.info};
        else if ( this.type.startsWith("task") ) {
                this.task = { ...obj.info };
                updateObj = this.task.update;
                delete this.task.update;
            }
        else if ( this.type.startsWith("todo") ) {
            this.task = { ...obj.info };

            this.todo = { ...this.task.todo };
            updateObj = this.todo.update;

            delete this.task.todo;
            delete this.todo.update;
        }

        if ( ! updateObj ) return this;

        this.updated_fields = Object.keys( updateObj );
        this.updates = { ...updateObj };

        this.new_users = this.updates.assign_user || [];
        this.new_users = this.updates.add_user || this.new_users || [];

        this.old_users = this.updates.unassign_user || [];
        this.old_users = this.updates.remove_user || this.old_users ||  [];

        
        return this;
    }
}



class NotificationService extends WebSocket {

    pid;
    
    url;
    
    constructor(opt){

        let pid;
        let url;

        if ( ! opt )
            throw new TypeError("NotificationService.constructor: Argument 1 'options' cannot be null or undefined ");

        if ( ! opt.url )
            throw new TypeError( "NotificationService.constructor: options.url must be a valid url" );
        
        try{
            url = new URL(opt.url);
        }
        catch(err){
            if ( ! ( err instanceof TypeError ) )
                throw err;

            try {
                url = new URL( "ws://" + opt.url );
            } catch (error) {
                throw new TypeError( "NotificationService.constructor: options.url must be a valid url" );
            }
        }

        url.protocol = "ws:";
        url.pathname = "/notifications"
        url.hash = '';
        
        pid = opt.pid;



        if ( pid ){
            if ( ( typeof pid !== "number" ) || ! (Number.isInteger(pid)) )
                throw new TypeError( "NotificationService.constructor: options.pid must be an integer" );
            
            url.pathname += '/' + pid;
        }

        super(url.href);

        this.pid = pid;
        this.url = url;

        this.addEventListener( "open", ()=> console.log("NotificationService: Notifiaction Socket OPEN") )
        this.addEventListener( "message", this.messageRecive );
        this.addEventListener( "close", () => console.log("NotificationService: Notifiaction Socket CLOSE"));
        this.addEventListener( "error", (err) => console.error("NotificationService: Notifiaction Socket ERROR: "+ err.message));

    }

    on(event, callback, ...args){
        return this.addEventListener( event, (ev) => {
            let data;
            if ( ev instanceof ErrorEvent )
                data = ev;
            else
                data = ev.detail;

            return callback( data );
        }, ...args );
    }

    messageRecive( msg ) {
        if ( msg.data.startsWith("[FAILED]") ){
            this.dispatchEvent( new ErrorEvent( "error", new Error( msg.data ) ) );
            throw new Error("NotificationService.messageRecive: cannot keep the socket open: " + msg.data);
        }
        
        let act_list = Activity.parseActivities( msg.data );

        for ( let act of act_list ) {
            this.dispatchEvent( new CustomEvent( act.type, { detail: act } ) );
            this.dispatchEvent( new CustomEvent( '*', { detail: act } ) );      // GENERIC LISTENER
        }

    }

}
