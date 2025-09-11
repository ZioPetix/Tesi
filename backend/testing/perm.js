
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

