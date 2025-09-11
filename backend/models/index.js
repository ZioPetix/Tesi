
const {
    TableModel,
    StandardTableModel,
    ReactiveTableModel,

    DB_CONCAT_ASSIGN,
    DB_CONCAT_COMPARE,
    
    DB_TABLE_DELETE,
    DB_TABLE_INSERT,
    DB_TABLE_UPDATE,
} = require('./Model');
const Utils = require('../generic/utils');
const conf = JSON.parse( JSON.stringify( require('../conf.json') ) );
const sql = require('sqlite3').verbose();

const DB_NAME = conf.database;
const DB_REFRESH_INTERVAL = conf.database_update_interval_minutes * 60 * 1000 // n minutes

// SETUP

const db = new sql.Database(DB_NAME, err => {
    if (err)
        console.error("Cannot open database");

    // SETUP
    db.run( "pragma foreign_keys=1" );
})

async function db_update(){
    return new Promise( (res, rej) => {
        db.run( "pragma wal_checkpoint(truncate)", (err) => {
            if ( err )
                return rej(err);
            return res();
        } )
    })
}

const db_update_interval = setInterval(() => {
        db_update().catch( console.error );
}, DB_REFRESH_INTERVAL );

process.on( 'exit', () => {
    clearInterval( db_update_interval );
    db_update.then( () => {
        db.close( (err) => {
            if ( err.errno != 21 )
                throw err;
        } );
    } ).catch( console.error );
} )


// CLASSI

let Users = new ReactiveTableModel(db);
Users.tableName = "users";
Users.tableFields = {
    ID:         Utils.isInteger,
    email:      Utils.isString,
    password:   Utils.isString,
    name:       Utils.isString,
    surname:    Utils.isString,
    isgoogle:   Utils.isBoolean,
    calendar:   Utils.isString,
};

let Projects = new ReactiveTableModel(db);
Projects.tableName = "projects";
Projects.tableFields = {
        ID:             Utils.isInteger,
        name:           Utils.isString,
        description:    Utils.isString,
        color:          Utils.isString,
        creation_date:  Utils.isDate,
};


let Tasks = new ReactiveTableModel(db);
Tasks.tableName = "tasks";
Tasks.tableFields = {
    ID:             Utils.isInteger,
    name:           Utils.isString,
    description:    Utils.isString,
    creation_date:  Utils.isDate,
}

let Todos = new ReactiveTableModel(db);
Todos.tableName = "todos";
Todos.tableFields = {
    ID:             Utils.isInteger,
    name:           Utils.isString,
    description:    Utils.isString,
    creation_date:  Utils.isDate,
    expiration_date:(v) => Utils.isDate(v) || Utils.isNull(v),
    completed:      Utils.isInteger,
}

let Activities = new ReactiveTableModel(db);
Activities.tableName = "activities";
Activities.tableFields = {
    ID:             Utils.isInteger,
    type:           Utils.isString,
    description:    Utils.isString,
    date:           Utils.isDate,
}
/*
/////////////// RELAZIONI ////////////////
*/

let Work_In = new StandardTableModel(db);
Work_In.tableName = "work_in";
Work_In.tableFields = {
    UID:             Utils.isInteger,
    PID:           Utils.isInteger,
    role:    Utils.isString,
    date:  Utils.isDate,
}

let Assigned_To = new StandardTableModel(db);
Assigned_To.tableName = "assigned_to";
Assigned_To.tableFields = {
    UID:   Utils.isInteger,
    TID:   Utils.isInteger,
    date:  Utils.isDate,
}

let Composed_By = new StandardTableModel(db);
Composed_By.tableName = "composed_by";
Composed_By.tableFields = {
    taskID:             Utils.isInteger,
    todoID:           Utils.isInteger,
    date:  Utils.isDate,
}

let Contains = new StandardTableModel(db);
Contains.tableName = "contains";
Contains.tableFields = {
    TID:             Utils.isInteger,
    PID:           Utils.isInteger,
    date:  Utils.isDate,
}

let Performed_By = new StandardTableModel(db);
Performed_By.tableName = "performed_by";
Performed_By.tableFields = {
    UID:           (v) => ! Utils.isInteger(v) ? Utils.isNull(v) : true,
    AID:           Utils.isInteger,
    date:  Utils.isDate,
}

let Prog_Act = new StandardTableModel(db);
Prog_Act.tableName = "prog_act";
Prog_Act.tableFields = {
    PID:             (v) => ! Utils.isInteger(v) ? Utils.isNull(v) : true,
    AID:           Utils.isInteger,
    date:  Utils.isDate,
}

module.exports = {
    Users,
    Projects,
    Tasks,
    Todos,
    Activities,

    Work_In,
    Assigned_To,
    Composed_By,
    Contains,
    Performed_By,
    Prog_Act,

    DB_CONCAT_ASSIGN,
    DB_CONCAT_COMPARE,
    
    DB_TABLE_DELETE,
    DB_TABLE_INSERT,
    DB_TABLE_UPDATE,
}