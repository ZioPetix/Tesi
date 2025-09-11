
class Utils {
    static isString(str) {
        return (typeof str === 'string') || (str instanceof String);
    }

    static isInteger(int){
        return ( typeof int === "number" ) && (Number.isInteger(int)); 
    }
    
    static isBoolean( bool ){
        return ( typeof bool === "boolean" ) || (bool instanceof Boolean);
    }

    static isDate(date){
        date = new Date(date);
        return date instanceof Date && !isNaN(date.valueOf()) ;
    }

    static isNull(n) {
        return n === null;
    }

    static rowsToArray( rows, field ){
        let ret = [];
        for ( let r of rows )
            ret.push( r[field] );
        return ret;
    }

    static findMissingRows( field, list, rows ) {
        let ret = [];

        for ( let r of rows )
            if ( ! list.includes(r[field]) )
                ret.push( r );
        return ret;
    }

    static subtractArrays( arr1, arr2 ){
        let ret = [];

        arr1.forEach((obj) => {
            if ( ! arr2.includes( obj ) )
                ret.push(obj);
        })
        
        return ret;
    }

    static removeItem( arr, item ){
        return arr.splice( arr.indexOf(item), 1 );
    }


    static convertUserForClient( userObj ) {
        let user = {
            email:      userObj.email,
            name:       userObj.name,
            surname:    userObj.surname,
        }
    
        return user;
    }
    
    static convertTodoForClient( todoObj ){
        let todo = {
            ID:             todoObj.ID,
            name:           todoObj.name,
            description:    todoObj.description,
            creation_date:  todoObj.creation_date,
            expiration_date:todoObj.expiration_date,
            completed:      todoObj.completed,
        }
        
        return todo;
    }
    
    static convertTaskForClient( taskObj ) {
        let task = {
            ID:             taskObj.ID,
            name:           taskObj.name,
            description:    taskObj.description,
            creation_date:  taskObj.creation_date,
        }
        
        return task;
    }
    
    static convertProjectForClient( projObj ) {
        let proj = {
            ID:             projObj.ID,
            name:           projObj.name,
            description:    projObj.description,
            color:          projObj.color,
            creation_date:  projObj.creation_date,
            roles:          projObj.roles,
        }
    
        return proj;
    }

    static convertActivityForClient( act ) {

        let newAct = { ...act };
        newAct.user = ( act.user ) ? this.convertUserForClient( newAct.user ) : null ;
        newAct.project = ( act.project ) ? this.convertProjectForClient( newAct.project ) : null ;

        act.setUserTranslator( (user) => (user) ? this.convertUserForClient(user) : null );
        newAct.info = act.info;

        return newAct;
    }
}


class ListNode {
    flagStop = false;
    flagProcede = false;

    next = null;
    index = 0;
    array = null;

    constructor( arr ){
        this.array = arr;
    }

    getElement(){

        if ( this.index > this.array.length )
            this.index = this.array.length -1;
        
        let ret = this.array[this.index];
        
        if ( this.flagProcede ) {
            this.flagProcede = false;

            if ( this.index >= this.array.length - 1 ){
                
                if ( this.next === null )
                    this.flagStop = true;
                else
                    this.next.flagProcede = true;
                
                this.index = 0;
            }
            else
                this.index += 1;
        }
        
        return ret;
    }

}

class Permutator {

    ListHead = null;
    ListTail = null;

    constructor(){
        //
    }

    hasNext() {
        if ( this.ListTail === null || this.ListTail.flagStop )
            return false;

        return true;
    }

    getNextElement( arr ) {

        if ( ! arr instanceof Array )
            return undefined;
        
        let node = arr.__permutator_list_node;
        
        if ( node === undefined ) {
            Object.defineProperty( arr, "__permutator_list_node", { 
                value: new ListNode( arr ),
                configurable: true,
             } )
            node = arr.__permutator_list_node;
            node.next = null;

            if ( this.ListTail ){
                this.ListTail.next = node;
                // Se il precedente aveva finito la sua iterazione,
                // Informa il successivo di procedere
                if ( this.ListTail.flagStop ){
                    node.flagProcede = true;
                    this.ListTail.flagStop = false;
                }
            }

            if ( ! this.ListHead )
                this.ListHead = node;

            this.ListTail = node;
        }

        if ( this.ListTail.flagStop )
            return undefined;

        if ( node === this.ListHead )
            node.flagProcede = true;

        return node.getElement();
    }

    close(){
        for ( let node = this.ListHead; node ; node = node.next )
            delete node.array.__permutator_list_node;
    }
}

Utils.Permutator = Permutator;
module.exports = Utils;