
const Response = require('../generic/response')
const { Users } = require('../models');
const { ActivityService, ActivityEvent, SessionService, EntityService } = require('../services');


/**
 * ADATTARE Il Controller ad EntityService
 */



class UserController {

    /****************************************************************
    */

    static async loginUser( req, res, next ) {
        const session = req.session;
    
        try{
            let rows = await Users.select( [ "*" ], {
                email:      req.body.email,
                password:   req.body.password,
            } )
                
            if ( rows.length < 1 )
                return Response.Standard(res, "Invalid credentials");
    
            let uid = rows[0].ID;
            if ( req.session.loggedIn )
                SessionService.logoutUser(req)
            await SessionService.loginUser(req, uid);
            Response.Standard(res, "Found", true );
    
        } catch( err ){
            return next(err);
        }
    }

    static async logoutUser( req, res, next ) {
        SessionService.logoutUser(req);
        Response.Standard(res, "You are logged out", true);
    }

    static async isLoggedIn( req, res, next ){
        const session = req.session;
        
        if ( ! session.userExists || ! session.loggedIn )
            Response.Standard(res, "You are not logged in");
        else
            next();
    }

    /*****************************************************************
     * DATA HANDLERS
    */

    static async createUser( req, res, next ) {

        const email = req.body.email || '';
        const pass = req.body.password || '';
        const name = req.body.name || '';
        const surname = req.body.surname || '';
        const isgoogle = req.body.isgoogle || false;
        const calendar = false;
        try{
            let rows = await Users.select( ['*'], {email: email})
            
            if ( rows.length > 0 )
                return Response.Standard(res, "User already exists");
    
            await EntityService.createUser({email: email, password: pass, name: name, surname: surname,isgoogle:isgoogle,calendar:calendar})
                
            Response.Standard(res, "User created succesfully", true);
    
        } catch( err ){
          return next(err);
        }
    }

    static async updateUser( req, res, next ){
        const session = req.session;

        const UID = session.userID;
        const fields = [
            "password",
            "name",
            "surname", 
            "isgoogle",
        ]
        let params = {};
        let flagParam = false;
    
        for ( let field of fields )
            if ( req.body[field] !== undefined )
                params[field] = req.body[field], flagParam = true;
        
        try{

            if ( flagParam ) {
                await req.user.update( params);

                delete params['password'];
                for( let field in params )
                    req.session[field] = params[field];

                await ActivityService.notifyActivity( ActivityEvent.USER_UPDATE, req.user, null, params );
            }
            Response.Standard(res, "User updated", true);
        } catch( err ){
            return next(err);
        }
    }

  static async profileUser(req, res, next) {
    const session = req.session;
    const UID = req.session.userID;

    try {
      let udata = req.user;
      let query = '';
      query += "SELECT DISTINCT count(T.ID ) as count "
      query += "FROM CONTAINS Con "
      query += "JOIN composed_by Com ON Con.TID = Com.taskID AND Con.PID IN (" + Users._concatFields(req.user.work_in) + ") "
      query += "JOIN todos T ON Com.todoID = T.ID AND T.completed = 0 "
      query += "LEFT JOIN assigned_to A ON A.TID = T.ID where (A.UID = " + UID + " OR A.UID IS NULL) "

      let ret = await Users.execute(query);
      ret = ret[0]
      let cal = false;
      if (udata.calendar != null && udata.calendar != '') 
        {
          cal = true;
        }
        return Response.Standard(res, "User Profile", true, {
          email: udata.email,
          name: udata.name,
          surname: udata.surname,
          pending_todos: ret.count,
          isgoogle: udata.isgoogle,
          calendar: cal
        });
      } catch (err) {
        return next(err);
      }
    }

    static async deleteUser( req, res, next ){
    
        try{
            let oldUser = await req.user.delete()
            await ActivityService.notifyActivity(ActivityEvent.USER_DELETE, oldUser,  null);
            SessionService.logoutUser(req);
            Response.Standard(res, "User deleted", true);
    
        } catch(err){
            return next(err);
        }
    }
    
}



module.exports = UserController;