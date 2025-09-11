
const { EventEmitter } = require('events');
const Response = require('../generic/response')
const Utils = require('../generic/utils');
const { Activities, Performed_By, Prog_Act } = require('../models');
const EntityService = require('./EntityService');


class ActivityEvent {
    static USER_UPDATE = "user_update";          
    static USER_DELETE =  "user_delete";            

    static PROJECT_CREATE =  "project_create";      
    static PROJECT_UPDATE =  "project_update";      
    static PROJECT_DELETE =  "project_delete";      

    static TASK_CREATE =  "task_create";        
    static TASK_UPDATE =  "task_update";        
    static TASK_DELETE =  "task_delete";        
   
    static TODO_CREATE =  "todo_create";        
    static TODO_UPDATE =  "todo_update";        
    static TODO_DELETE =  "todo_delete"; 
}


class Activity {

    type;
    date;
    user;
    project;

    constructor( type, user=null, proj=null, info={}, date=(new Date()) ){
        let args;
        if ( typeof type === 'object' )
            args = type;
        else
            args = {
                type:   type,
                user:   user,
                project:   proj,
                info:   info,
                date:   date
            }

        this.type = args.type;
        this.date = args.date;
        this.user = args.user;
        this.project = args.project;

        Object.defineProperty( this, "uidTranslator", {
            value: (user) => user,
            enumerable: false,
            writable: true,
        } )

        Object.defineProperty( this, "_info", {
            value: args.info,
            enumerable: false,
            writable: true,
        } )



        Object.defineProperty( this, "info", {
            enumerable: true,
            get () {
                let ret = { ...this._info };
        
                let dynamicObjects = [];
        
                switch ( this.type ){
                    case ActivityEvent.PROJECT_UPDATE :
                        if ( "add_user" in ret )
                            dynamicObjects.push( { obj: ret, prop: "add_user" } );
                        
                        if ( "remove_user" in ret )
                            dynamicObjects.push( { obj: ret, prop: "remove_user" } );
                        
                        if( "update_role" in ret ){
                            ret.update_role = { ...ret.update_role };
                        }   
                        break;
                    case ActivityEvent.TODO_UPDATE :
                    case ActivityEvent.TODO_CREATE :
                        ret.todo = { ...ret.todo };
                        let todo = ret.todo;
                        if ( "assigned_to" in todo )
                            dynamicObjects.push( {obj: todo, prop: "assigned_to"} );
                        
                        todo.update = { ...todo.update };
                        todo = todo.update || {};
                        if ( "assign_user" in todo )
                            dynamicObjects.push( {obj: todo, prop: "assign_user"} );
                        if ( "unassign_user" in todo )
                            dynamicObjects.push( {obj: todo, prop: "unassign_user"} );
                        break;
                }
                
                for ( let scheme of dynamicObjects ) {
                    let obj = scheme.obj;
                    let prop = scheme.prop;     
                    if ( obj[prop] instanceof Array )
                        obj[prop] = obj[prop].map( this.uidTranslator );
                    else
                        obj[prop] = this.uidTranslator( obj[prop] );

                }
                return ret;
            }
        } )
    }

    setUserTranslator( callback ){
        this.uidTranslator = callback;
    }

}



class ActivityService extends EventEmitter {
    constructor(){
        super();
    }


    async notifyActivity( type, user, project, info = {} ) {

        let uid;
        let pid;

        if ( isFinite( user ) )
            user = await EntityService.getUser(user);
        
        if ( isFinite( project ) )
            project = await EntityService.getProject(project);

        uid = (user) ? user.ID : null;
        pid = (project) ? project.ID : null;

        let actev = type;
        let act = new Activity( type, user, project , info );

        act.setUserTranslator( (user) => user.ID );

        let rows;

        try {
            switch( actev ) {
                case ActivityEvent.USER_DELETE :
                    await Performed_By.update( {UID: null}, { UID: uid } );
                    break;
                case ActivityEvent.PROJECT_DELETE :
                    rows = await Prog_Act.select( [ 'AID' ], {PID: pid} );
                    Prog_Act.delete( {PID: pid} );
                    Activities.delete( { ID: Utils.rowsToArray(rows, 'AID') });
                    Performed_By.delete({ AID: Utils.rowsToArray(rows, 'AID') });
                    break;
                case ActivityEvent.USER_UPDATE:
                    break;
                default:
                    rows = await Activities.insert(  { type: act.type, description: JSON.stringify(act.info) } );
                    let actID = rows[0].ID;
                    act.date = rows[0].date;
                    rows = await Prog_Act.insert( { AID: actID, PID: pid } );
                    rows = await Performed_By.insert( {AID: actID, UID: uid} );
                    break;
            }
        }
        catch( err ) {
            throw err;
        }

        act.setUserTranslator( (user) => user );

        this.emit( actev, act );
    }

    async getActivities( params={ UID: undefined, PID: undefined, count: -1, offset: -1, last: false } ) {

        let qParams = {};
        let ret = [];

        qParams.$count = params.count || -1;
        qParams.$offset = params.offset || -1;
        qParams.$UID = params.UID;
        qParams.$PID = params.PID;

        let query = '';
        query += "select perf.UID as UID, prog.PID as PID, act.* ";
        query += "from performed_by as perf ";
        query += "join activities as act on perf.AID = act.ID ";
        if ( qParams.$UID !== undefined )
            query += " and perf.UID = $UID ";
        query += "join prog_act prog on act.ID = prog.AID ";
        if ( qParams.$PID !== undefined )
            query += " and prog.PID = $PID ";
        if ( params.last === true );
            query += " order by act.ID desc ";
        query += " limit $count offset $offset ";

        try{
            let rows = await Activities.execute( query, qParams );
            for ( let row of rows ){
                let srcUser = await EntityService.getUser( row.UID ) || null;
                let srcProj = await EntityService.getProject( row.PID ) || null;
                let nact = new Activity( row.type, srcUser, srcProj, JSON.parse(row.description), row.date );

                // prima risolvo gli utenti, poi traduco
                let user_map = {}
                nact.setUserTranslator( (uid) => {
                    if ( ! (uid in user_map) )
                        user_map[uid] = EntityService.getUser(uid).then( (user) => user_map[uid] = user );
                    return uid;
                } )
                // trigger per popolare user_map
                nact.info;
                await Promise.all( Object.values(user_map) );
                nact.setUserTranslator( (uid) => user_map[uid] || null ) // vero traduttore

                ret.push ( new Activity(nact) );
            }
            return ret;
        }
        catch(err){
            throw err;
        }
    }
}


module.exports.ActivityEvent = ActivityEvent;
module.exports.ActivityService = new ActivityService();