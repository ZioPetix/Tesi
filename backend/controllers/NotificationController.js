
const SessionService = require('../services/SessionService');
const { ActivityService, ActivityEvent } = require('../services/ActivityService');
const EntityService = require('../services/EntityService');
const Response = require('../generic/response');
const Utils = require('../generic/utils');

class NotificationController {

    /*
     *  UTILS
    */

    static removeUserFromProject( user, proj ) {
        if ( ! ("_sockets" in user) || !( "_sockets" in proj ) )
            return;
        
        let ws_arr = user._sockets;
        proj._sockets = Utils.subtractArrays( proj._sockets, ws_arr );

        if ( "_openSockets" in proj ) {
            proj._openSockets = Utils.subtractArrays( proj._openSockets, ws_arr );
            if ( proj._openSockets.length < 1 )
                delete proj._openSockets;
        }

        if ( proj._sockets.length < 1 )
            delete proj._sockets;
    }

    static addUserToProject( user, proj ) {
        if ( ! ("_sockets" in user) )
            return;

        let ws_arr = user._sockets;
        
        if ( ! ("_sockets" in proj) )
            Object.defineProperty( proj, "_sockets", {
                value: [],
                enumerable: false,
                configurable:true
            } )
    
        for ( let ws of ws_arr ) {
            proj._sockets.push( ws );
            ws.projects.push( proj )
        }
        
    }


    /*
     *  SERVICE
     */

    static isLoggedIn( ws, req, next ) {
        const session = req.session;
        if ( ! session.userExists || ! session.loggedIn ) {
            ws.send("[FAILED] You are not logged in");
            return ws.close();
        }
        return next()
    }

    static async parseProject( req, res, next ) {
        let pid = parseInt( req.params.pid );
        
        if ( isNaN(pid) || ( ! req.user.work_in.includes(pid) ) ) {
            req.ws.send("[FAILED] Invalid project");
            return req.ws.close();
        }
        
        req.pid = pid;
        req.openProject = await EntityService.getProject(pid);

        return next();
    }

    static async startConnection(...args) {
        return NotificationController._startConnection.call( NotificationController, ...args )
    }

    static async _startConnection(ws, req) {

        let user = req.user;
        let openProject = req.openProject;  // progetto aperto

        
        SessionService.assignSocket( req, ws );

        
        ws.projects = [];
        ws.openProject = null;
        ws.notificationOpen = true;


        ws.on( "close", () => {

            for ( let proj of ws.projects )
                Utils.removeItem( proj._sockets , ws );

            if ( ws.openProject )
                Utils.removeItem(ws.openProject._openSockets, ws);
            
        } )



        let pList = [];

        for ( let pid of user.work_in )
                pList.push( EntityService.getProject(pid) );
            
        pList = await Promise.all( pList );
        for ( let proj of pList )
            if ( proj ){
                if ( ! ("_sockets" in proj) )
                    Object.defineProperty( proj, "_sockets", {
                        value: [],
                        enumerable: false,
                        configurable:true
                    } )
                proj._sockets.push( ws );
                ws.projects.push( proj )
            }

        if ( openProject ){
            if ( ! ("_openSockets" in openProject) )
                Object.defineProperty( openProject, "_openSockets", {
                    value: [],
                    enumerable: false,
                    configurable: true,
                } )

            ws.openProject = openProject;
            openProject._openSockets.push( ws );
        }
    
    }


    /*
     *  WRAPPERS
    */

    static notifyToSelf( ...args ) {
        return NotificationController._notifyToSelf.call( NotificationController, ...args );
    }

    static notifyToParticipants( ...args ) {
        return NotificationController._notifyToParticipants.call( NotificationController, ...args );
    }

    static notifyToOpenParticipants(...args){
        return NotificationController._notifyToOpenParticipants.call( NotificationController, ...args );
    }

    /*
     *  NOTIFIERS
    */

    static async _notifyToSelf( act ) {
        if ( ! ("_sockets" in act.user) )
            return;
        
        let newAct = Utils.convertActivityForClient(act);

        for ( let sock of act.user._sockets )
            if ( sock.notificationOpen )
                sock.send(JSON.stringify(newAct));
    }

    static async _notifyToParticipants( act ){
        if ( ! ("_sockets" in act.project) )
            return;
        
        let newAct = Utils.convertActivityForClient(act);

        for ( let sock of act.project._sockets )
            if ( sock.notificationOpen )
                sock.send(JSON.stringify(newAct));
    }

    static async _notifyToOpenParticipants(act){
        if ( ! ("_openSockets" in act.project) )
            return;
        
        let newAct = Utils.convertActivityForClient(act);

        for ( let sock of act.project._openSockets )
            if ( sock.notificationOpen )
                sock.send(JSON.stringify(newAct));
    }

}

/*
 *  USER NOTIFICATIONS
*/

ActivityService.on( ActivityEvent.USER_UPDATE, async (act) => {
    NotificationController.notifyToSelf(act);

    let pList = [];
    let newAct;

    for ( let pid of act.user.work_in )
            pList.push( EntityService.getProject(pid) );
        
    pList = await Promise.all( pList );
    newAct = Utils.convertActivityForClient(act);

    pList.forEach( (proj) => {        
        if ( "_openSockets" in proj )
            for ( let sock of proj._openSockets )
                if ( sock.notificationOpen && (sock.user.ID !== act.user.ID) )
                    sock.send(JSON.stringify(newAct));
    } )


} );

ActivityService.on( ActivityEvent.USER_DELETE, (act) => {
    if ( ! ( "_sockets" in act.user) )
        return;

    // Poiché la chiamata a ws.close viene eseguita dopo, una funzione asincrona
    // il socket potrebbe rimanere attivo prima della chisura e mandare messaggi
    // indesiderati, perciò lo disconnetto prima
    
    let ws_arr = act.user._sockets;
    let proj_set = new Set() ;

    ws_arr.map( (ws) => ws.projects.forEach( proj_set.add, proj_set ) );

    proj_set.forEach( (proj) => {
        if ( proj._sockets )
            proj._sockets = Utils.subtractArrays(proj._sockets, ws_arr);
        if ( proj._openSockets )
            proj._openSockets = Utils.subtractArrays(proj._openSockets, ws_arr);
    } )


    NotificationController.notifyToSelf(act)
    .then(()=>{
        for ( let ws of act.user._sockets ){
            ws.notificationOpen = false;
            ws.close();
        }
    })
    .catch( (err) => console.error("[ ERROR ]", err) );
}  );

/*
 *  PROJECT NOTIFICATIONS
*/
ActivityService.on( ActivityEvent.PROJECT_CREATE, (act) => {
    NotificationController.addUserToProject( act.user, act.project );
    NotificationController.notifyToParticipants( act );
});

ActivityService.on( ActivityEvent.PROJECT_UPDATE, (act) => {
    if ( ! ( "_sockets" in act.user ) )
        return;
    

    if ( "add_user" in act.info ) {
        for ( let user of act.info.add_user ) 
            NotificationController.addUserToProject( user, act.project );
    }

    NotificationController.notifyToParticipants(act).then(() => {
        // Prima notifica l'utente della modifica, poi lo rimuove
        if ( "remove_user" in act.info ){
            for ( let user of act.info.remove_user )
                NotificationController.removeUserFromProject( user, act.project );
        }
    })
    
} );

ActivityService.on( ActivityEvent.PROJECT_DELETE, (act) => {
    NotificationController.notifyToParticipants(act).then( () => {
        Object.values(act.project.users).forEach( (user) => NotificationController.removeUserFromProject(user, act.project) )
    } )
} );

/*
 *  TASKS e TODOS
*/
ActivityService.on( ActivityEvent.TASK_CREATE, NotificationController.notifyToOpenParticipants );
ActivityService.on( ActivityEvent.TASK_UPDATE, NotificationController.notifyToOpenParticipants );
ActivityService.on( ActivityEvent.TASK_DELETE, NotificationController.notifyToOpenParticipants );

ActivityService.on( ActivityEvent.TODO_CREATE, NotificationController.notifyToOpenParticipants );
/* !!! SE VIENI ASSEGNATO O DISASSEGNATO DA UN PROGETTO LA HOMEPAGE DEVE CAMBIARE !!!  */
ActivityService.on( ActivityEvent.TODO_UPDATE, NotificationController.notifyToOpenParticipants );
ActivityService.on( ActivityEvent.TODO_DELETE, NotificationController.notifyToOpenParticipants );




module.exports = NotificationController;
