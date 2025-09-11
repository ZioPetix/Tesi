

class ActivityCard extends HTMLElement {
    
    model;

    constructor( mod ){
        super();
        this.model = mod;
        this.createComponent();
    }

    get type(){
        return this.model.type;
    }

    get date(){
        return this.model.date;
    }

    createComponent(){
        
        let divContainer;
        let divDate;
        let divText;

        this.className = "col-auto mx-1";

        divContainer = document.createElement("div");
        divContainer.className = 'container text-white  text-center border rounded-3';
        divContainer.style.setProperty("background-image", "var(--dynamic-bg-color)" );

        divDate = document.createElement("div");
        divDate.className = "text text-break fw-light";
        divDate.innerText = handle_date(this.date,"full");

        divText = document.createElement("div");
        divText.className = "text text-break fw-bold";
        divText.innerText = this._getMessageString()

        divContainer.appendChild( divDate );
        divContainer.appendChild( divText );

        this.appendChild( divContainer );

    }

    _getMessageString() {

        let user_info = (this.model.user) ? this.model.user.name + " " + this.model.user.surname : "un utente cancellato";

        let verb = '';
        let article = '';
        let object = '';
        let extra = '';

        if ( this.type.startsWith('project') ){
            article = "il"
            object = "progetto";
        }else if ( this.type.startsWith('task') ){
            article = "la";
            object = "task " + this.model.task.name;
        }else if ( this.type.startsWith('todo') ){
            article = "il";
            object = "todo " + this.model.todo.name;
        }

        switch( this.type ) {

            case Activity.USER_UPDATE:      verb = "ha modificato i suoi dati"; break;

            case Activity.TASK_DELETE:
            case Activity.TODO_DELETE:      verb = `ha cancellato`; break;

            case Activity.PROJECT_UPDATE:
            case Activity.TASK_UPDATE:
            case Activity.TODO_UPDATE:      verb = 'ha modificato'; break;
            
            case Activity.TODO_COMPLETED:   verb = `ha completato`; break;

            case Activity.PROJECT_CREATE:
            case Activity.TASK_CREATE:
            case Activity.TODO_CREATE:      verb = 'ha creato'; break;

            case Activity.PROJECT_ADD_USER: verb = 'ha aggiunto gli utenti'; break;
            case Activity.PROJECT_REMOVE_USER: verb = 'ha rimosso gli utenti'; break;
            case Activity.TODO_ASSIGN_USER: verb = "ha assegnato gli utenti"; break;
            case Activity.TODO_UNASSIGN_USER:  verb = "ha disassegnato gli utenti"; break;
        }

        switch( this.type){
            case Activity.PROJECT_ADD_USER: 
            case Activity.PROJECT_REMOVE_USER: 
            case Activity.TODO_ASSIGN_USER: 
            case Activity.TODO_UNASSIGN_USER:
                let flagFirst = true;
                let user_list = (this.model.new_users) ? this.model.new_users : this.model.old_users;

                for ( let user of user_list ){
                    let user_name = (user) ? user.name + " " + user.surname : "utente cancellato";
                    extra += ((flagFirst) ? '' : ' , ') + user_name;
                    flagFirst = false;
                }

                article = 'al';
                break;
            default:
                break;
        }


        return user_info + " " + verb + " " + extra+ ' ' + article + " " + object;
    }

}


customElements.define( "activity-card", ActivityCard );


/*
    DA INSERIRE IN DASHBOARD


    +-------+ +-------+ +-------+
    | 2 GEN | | 3 DIC | | 4 NOV |
   /+-------+ +-------+ +-------+
  / prependActivity               \
 /                                 \ popActivity
+-------+                           \
| 1 FEB |                            +-------+
+-------+                            | 5 OCT |
                                     +-------+


    let act_list = [];
    for ( let act of proj_activities )
        act_list = act_list.concat( Activity.parseActivities(act) );
    
    for ( let i = 0 ; (act_list[i]) && i < 5; i++ )
        container.appendChild( new ActivityCard( act_list[i] ) );
                         
*/



