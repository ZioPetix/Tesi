
const Utils = require('../generic/utils');
const ErrorInvalidFields = require('../generic/exceptions').ErrorInvalidFields;
const { EventEmitter } = require('events');

const DB_CONCAT_COMPARE = 0;
const DB_CONCAT_ASSIGN = 1;
const DB_TABLE_INSERT = "db_table_insert";
const DB_TABLE_DELETE = "db_table_delete";
const DB_TABLE_UPDATE = "db_table_update";


function _promiseCallback( resolve, reject ){
    return ( err, rows ) => {
        if (err) return reject(err);
        resolve(rows);
    }
}


class TableModel extends EventEmitter {

    db;

    tableFields;
    tableName;

    constructor ( dbconn ) {
        super();
        this.db = dbconn;
    }

    // { a: 'A', b: 'B' } -> { a: "$a", b: "$b" }, { $a: 'A', $b: 'B' }
    // Talvolta può essere necessario remappare le chiavi
    // su reference differenti per evitare collisioni,
    // per esempio in UPDATE dove i nomi dei campi da
    // aggiornare e filtrare possono coincidere
    _objectToFieldsAndParams(obj, remap=false){

        let queryFields = {};
        let queryParams = {};
        let _added = false;

        for ( let fname of Object.keys(this.tableFields) ){
            if ( obj[fname] !== undefined ) {
                let key = "$" + fname;
                if ( remap )
                    key += "_remapped";
                
                if ( obj[fname] instanceof Array ){
                    queryFields[fname] = [];
                    for ( let i = 0; i < obj[fname].length; i++ ) {
                        let arr_key = key + "_array_" + i;
                        queryFields[fname].push(arr_key);
                        queryParams[arr_key] = obj[fname][i];
                    }
                }
                else {
                    // Se un campo è NULL, allora non appare tra i parametri
                    /*if ( obj[fname] === null )
                        queryFields[fname] = null;
                    else {
                        queryFields[fname] = key;
                        queryParams[key] = obj[fname];
                    }*/
                    queryFields[fname] = key;
                    queryParams[key] = obj[fname];
                    
                }
                _added = true;
            }
        }

        return [ queryFields, queryParams ];
    }

    /**
     * Concatena i campi inseriti separandoli con 'sep'
     * 
     * @param {Object || Array} fields 
     * @param {String} sep              Stringa che separa i campi
     * @param {String} start            Stringa inserita prima dei campi
     * @returns                         Stringa dei campi concatenati da 'sep'
     */
    _concatFields( fields, sep=", ", start="", end="" ) {
        if ( ! (fields instanceof Array) )
            fields = Object.keys(fields);
        
        let query = "";
        let _added = false;

        for ( let f of fields ){
            if ( _added )
                query += sep;
            else
                query += start;
            
            query += f;
            _added = true;
        }

        query += end;

        return query;
    }

    _concatPermutationFields( fields, sep=", ", start="", end="" ){
        
        let query = "";
        let _added = false;
        let _added_block = false;

        const perm = new Utils.Permutator();

        do {
            if ( _added_block )
                query += sep;
            
            for ( let f in fields ){
                if ( _added )
                    query += sep;
                else
                    query += start;
                
                let elem = fields[f];
                if ( elem instanceof Array )
                    elem = perm.getNextElement(elem);
                
                query += elem;
                _added = true;
            }
            query += end;
            _added_block = true;
            _added = false;
        } while (perm.hasNext());

        return query;
    }

    /*
        Associa i campi alle reference e li concatena usando AND,
        se uno dei valori è un array, allora lo concatena usando
        IN e inserisce nelle parentesi i valori dell'array;
        { a: "A", b: "B" } -> "a=A AND b=B"
        { a: ['1', '2'], b: "B" } -> a in (1,2) AND b=B
    */
    _concatConditionalFields( fields, flag=DB_CONCAT_COMPARE , sep=" AND ", start="" ){
        
        let query = "";
        let _added = false;

        for ( let f of Object.keys(fields) ){
            if ( _added )
                query += sep;
            else
                query += start;
        
            if ( fields[f] instanceof Array ) {
                query += f + " in ( ";
                _added = false
                for ( let val of fields[f] ) {
                    if ( _added )
                        query += ", ";
                    query += val;
                    _added = true;
                }
                query += " ) "
            }
            else {
                let operator = ' is ';

                if ( flag === DB_CONCAT_COMPARE )
                    operator = ' is ';
                else if ( flag === DB_CONCAT_ASSIGN )
                    operator = ' = ';

                query += f + operator + fields[f];;

            }
            _added = true;
        }

        return query;
    }

    validFields(fields) {
        // Late binding dei tableFields
        if ( this._tableFieldsArray === undefined )
            this._tableFieldsArray = Object.keys(this.tableFields);

        if ( fields instanceof Array ){
            for( let f of fields )
                if ( /*('*' !== f) &&*/ ! (this._tableFieldsArray.includes(f)) )
                    return false;
            return true;
        }
        let fieldsArray = Object.keys(fields);
        
        let validFields = [];

      for (let f of this._tableFieldsArray)
        if (fields[f] !== undefined) {
          validFields.push(f);
        }
               
                
        // Tutti i campi di fields devono essere corretti
        if ( validFields.length !== fieldsArray.length )
            return false;
        
        for( let f of validFields ) {
            let container = [];
            if ( ! (fields[f] instanceof Array) )
                container.push(fields[f]);
            else
                container = fields[f];
            
            for ( let val of container )
                if ( ! (this.tableFields[f])(val) )
                    return false;
        }

        return true;
    }

    buildInsertQuery( qFields ) {
            let query = "insert into ";
            query += this.tableName;
            query += " ( " + this._concatFields(qFields) +" ) ";
            query += " values";
            query += this._concatPermutationFields(qFields, ", ", "(", ")") ;

            return query;
    }

    buildDeleteQuery( qFields ) {
            let query = "delete from ";
            query += this.tableName;
            query += " where ";
            query += "(" + this._concatConditionalFields(qFields) + ")";
            
        return query;
    }

    buildUpdateQuery(qTargetFields, qSearchFields ) {
            let query = "update ";
            query += this.tableName;
            query += " set ";
            query += " " + this._concatConditionalFields(qTargetFields, DB_CONCAT_ASSIGN, ", ") + " ";
            query += " where ";
            query += this._concatConditionalFields(qSearchFields);

        return query;
    }

    buildSelectQuery( targetFields = ['*'], qFields, groupby ) {

            let query = "select ";
            query += this._concatFields(targetFields);
            query += " from " + this.tableName;

            if ( qFields ) {
                query += " where ";
                query += this._concatConditionalFields(qFields);
            }

            if ( groupby ){
                query += " group by ";
                query += this._concatFields( groupby );
            }

        return query;

    }

    async execute( ...args ){
        return new Promise( (resolve, reject) => this.db.all( ...args, _promiseCallback(resolve, reject) ) )
    }

}

class StandardTableModel extends TableModel {
    constructor(){
        super(...arguments);
    }
    async insert(fields){
        if ( ! super.validFields(fields) )
            throw (new ErrorInvalidFields("Invalid insert fields in " + this.tableName));

        const [ qFields, qParams ] = this._objectToFieldsAndParams(fields);
        let query = this.buildInsertQuery(qFields);

        return await this.execute(query, qParams);
    }

    async delete( fields ) {
        if ( ! this.validFields(fields) )
            throw (new ErrorInvalidFields("Invalid delete fields in " + this.tableName));

        const [ qFields, qParams ] = this._objectToFieldsAndParams(fields);
        let query = this.buildDeleteQuery( qFields )
        return await this.execute(query, qParams);
    }

    async update(targetFields, searchFields ) {
        if ( ! this.validFields(targetFields) )
                throw (new ErrorInvalidFields("Invalid update target fields in "+ this.tableName));

            if ( ! this.validFields(searchFields) )
                throw (new ErrorInvalidFields("Invalid update search fields in " + this.tableName));

            let [ qTargetFields, qTargetParams ] = this._objectToFieldsAndParams(targetFields);
            let [ qSearchFields, qSearchParams ] = this._objectToFieldsAndParams(searchFields, true);
            let query = this.buildUpdateQuery( qTargetFields, qSearchFields );

            for ( let f of Object.keys( qSearchParams ) )
                qTargetParams[f] = qSearchParams[f];

        return await this.execute(query, qTargetParams);
    }

    async select( targetFields = ['*'], searchFields, groupby ) {
        if ( typeof searchFields === "function" )
                searchFields = undefined;

            if ( ! (targetFields instanceof Array) )
                throw (new ErrorInvalidFields("Invalid select target fields in " + this.tableName) );

            let qFields; 
            let qParams;

            if ( searchFields ) {
                if ( ! this.validFields(searchFields) )
                    throw (new ErrorInvalidFields("Invalid select search fields in " + this.tableName));
                
                [ qFields, qParams] = this._objectToFieldsAndParams(searchFields);
            }

            let query = this.buildSelectQuery( targetFields, qFields, groupby );

            return await this.execute( query, qParams );
    }
}

class ReactiveTableModel extends StandardTableModel {
    constructor(){
        super(...arguments);
    }
    buildInsertQuery(){ return super.buildInsertQuery(...arguments) + " returning * " };
    buildUpdateQuery(){ return super.buildUpdateQuery(...arguments) + " returning * " };
    buildDeleteQuery(){ return super.buildDeleteQuery(...arguments) + " returning * " };

    async insert(){ let ret = await super.insert(...arguments); this.emit(DB_TABLE_INSERT, ret); return ret; };
    async delete(){ let ret = await super.delete(...arguments); this.emit(DB_TABLE_DELETE, ret); return ret; };
    async update(){ let ret = await super.update(...arguments); this.emit(DB_TABLE_UPDATE, ret); return ret; };
}



module.exports = {
    TableModel,
    StandardTableModel,
    ReactiveTableModel,

    DB_CONCAT_ASSIGN,
    DB_CONCAT_COMPARE,

    DB_TABLE_DELETE,
    DB_TABLE_INSERT,
    DB_TABLE_UPDATE,
}