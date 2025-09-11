const session = require("express-session");
const Utils = require('../generic/utils');
const { EventEmitter } = require('events');
const EntityService = require("./EntityService");
const conf = JSON.parse( JSON.stringify( require('../conf.json') ) );

const SESSION_TIMEOUT = conf.session_timeout_minutes * 60 * 1000 // n * minutes



class SessionServiceClass extends EventEmitter {

    SESSION_START = "session_start";
    SESSION_CLOSED = "session_closed";



    openUserSockets = new Map();



    assignSocket( req, ws ){
        let session = req.session;
        let user = req.user;

        ws.sessionID = session.id;



        if ( ! ("_sockets" in user) )
            Object.defineProperty( user, "_sockets",{
                value: [],
                enumerable: false,
                configurable: true,
            } )

        ws.user = user;
        user._sockets.push(ws);

        if ( ! this.openUserSockets.has( user.ID ) )
            this.openUserSockets.set( user.ID, {} );

        let skts = this.openUserSockets.get(user.ID)

        if ( ! (session.id in this.openUserSockets.get(user.ID)) )
            this.openUserSockets.get(user.ID)[ session.id ] = [];

        this.openUserSockets.get(user.ID)[ session.id ].push(ws);


        ws.on('close', () => {
            SessionService.unassignSocket(ws);
        })
        
        ws.isAssigned = true;
    }

    unassignSocket( ws ){
        if ( ! ws.isAssigned )
            return;
        
        let skts = this.openUserSockets.get( ws.user.ID );

        Utils.removeItem(ws.user._sockets, ws);

        Utils.removeItem( skts[ws.sessionID], ws );
        if ( skts[ws.sessionID].length < 1 )
            delete skts[ws.sessionID];


        if ( Object.keys(skts).length < 1 ) {
            delete ws.user._sockets;
            this.openUserSockets.delete( ws.user.ID );
        }
        
        delete ws.sessionID;

        ws.isAssigned = false;
    }



    async enterSession( req, res, next ) {

        if ( ! req.session.userID )
            return next();

        let userData = await EntityService.getUser(req.session.userID);

        if ( ! userData || ! userData.exists ) {
            req.session.loggedIn = false;
            req.session.userID = null;
            return next();
        }

        req.user = await SessionService.openUser( userData.ID );

        Object.defineProperty( req.session, 'userExists', {
            configurable: true,
            enumerable: false,

            get: () => userData.exists
        } )


        return next();
    }


    async openUser( uid ) {
        let userData = await EntityService.getUser(uid);
        if ( ! userData )
            return;
        
        if ( ! userData.isActive ) {
            Object.defineProperties( userData, 
            {
                sessionsCount: {
                    value: 0,
                    configurable: true,
                    enumerable: false,
                    writable: true,
                },
                inactivityTimeout: {
                    value: null,
                    configurable: true,
                    enumerable: false,
                    writable: true,
                }
            })

            userData.active();
        }

        if ( userData.inactivityTimeout )
            clearTimeout( userData.inactivityTimeout );
        
        userData.inactivityTimeout = setTimeout( async () => {
            userData.sessionsCount = 0;
            await this.closeUser(userData.ID);
            SessionService.emit( SessionService.SESSION_CLOSED, userData );    
        }, SESSION_TIMEOUT );

        return userData;
    }

    async closeUser( uid ){
        let userData = await EntityService.getUser(uid);

        if ( ! userData )
            return;

        if ( (userData.sessionsCount < 1) /*|| ! userData.exists*/ ) // Poi gestirò la chiusura dei socket in cancellazione, per adesso è sufficiente che il client sia inaccessibile dagli endpoint
            userData.inactive();
        

        if ( ! userData.isActive ) {
            clearTimeout( userData.inactivityTimeout );
            delete userData.sessionsCount;
            delete userData.inactivityTimeout;

            if ( this.openUserSockets.has( userData.ID ) )
                for ( let ws of userData._sockets ) {
                    this.unassignSocket(ws);
                    ws.close();
                }
        }
    }



    async loginUser( req, uid ){
        let session = req.session;
        let userData = await this.openUser(uid);

        Object.defineProperty( session, 'userExists', {
            configurable: true,
            enumerable: false,

            get: () => userData.exists
        } )

        session.userID = uid;
        session.loggedIn = true;
        userData.sessionsCount += 1;
        req.user = userData;
        if(req.body.rememberme){
          session.cookie.maxAge = 1000 * 60 * 60 * 24 * 31;
        }
        return session;
    }

    logoutUser( req ){

        let tmp = req.session;
        req.session.destroy();
        req.session = tmp;

        req.session.loggedIn = false;
        req.user.sessionsCount -= 1;


        if ( this.openUserSockets.has( req.user.ID ) && ( req.session.id in this.openUserSockets.get( req.user.ID) ) ){

            for ( let ws of this.openUserSockets.get( req.user.ID)[req.session.id] ) {
                this.unassignSocket(ws);
                ws.close();
            }
        }
        

        this.closeUser(req.session.userID);

        return req.session;
    }

}

const SessionService = new SessionServiceClass();


module.exports = SessionService;