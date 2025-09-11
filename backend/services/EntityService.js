const Calendarhandler = require("../calendar/calendarhandler");
const Utils = require("../generic/utils");
const { Tasks, Contains, Work_In, Assigned_To, Projects, Todos, Composed_By, Users } = require("../models");



const FLAG_USER     = "flag_user";
const FLAG_PROJECT  = "flag_project";
const FLAG_TASK     = "flag_task";
const FLAG_TODO     = "flag_todo";


function overrideMethod( obj, method, callback ) {
    let newkey = "_" + method;

    Object.defineProperty( obj, newkey, {
        value: obj[method],
        enumerable: false,
        configurable: true,
    } )

    Object.defineProperty( obj, method, {
        value : (...args) => {
            return callback(  obj[newkey], ...args );
        }
    } )
}



/**
 * GUIDA:
 * 
 * Gli ARRAY rappresentano le relazioni e devono essere gestiti dall'entità chiamante
 *              sono da considerarsi sempre SAFE
 * Gli OBJECT sono di utility e vengono gestiti dall'entità chiamata link()/unlink(), 
 *              se un entità contiene un array allora l'OBJECT NON è SAFE
 * 
 * 
 *              
 */



class Todo {
    ID;
    name;
    description;
    creation_date;
    expiration_date;
    completed;

    assigned_to = [];

    users = {};
    project = null;
    task = null;

    constructor(obj = {}){
        this.ID = obj.ID;
        this.name = obj.name;
        this.description = obj.description;
        this.creation_date = obj.creation_date;
        this.expiration_date = obj.expiration_date;
        this.completed = obj.completed;

    }

    async update( obj = {} ){
        let ret = this._copy();
        let params = {};
        let flag_params = false;
        let flag_add = false;
        let flag_rem = false;

        for ( let f of [ "name", "description", "expiration_date", "completed" ] )
            if ( obj[f] !== undefined )
                this[f] = params[f] = obj[f], flag_params = true;

        if ( obj.assign_user instanceof Array && obj.assign_user.length  > 0 )
            flag_add = true
        
        if ( obj.unassign_user instanceof Array && obj.unassign_user.length  > 0 )
            flag_rem = true;


        if ( flag_params )
            await Todos.update( params, { ID: this.ID } )[0];

        if ( flag_add ) {
            let user_arr = this._toEntitiesArray( obj.assign_user );
            this.linkUser(user_arr)
            for ( let user of user_arr ) {

               
                user.assigned_to.push( this.ID );
                this.assigned_to.push( user.ID );
            }

            Assigned_To.insert( { TID: this.ID, UID: Utils.rowsToArray(user_arr, "ID") } );
        }

        if ( flag_rem ) {
            let user_arr = this._toEntitiesArray( obj.unassign_user );

            this.unlinkUser(user_arr);

            for ( let user of user_arr ) {
                Utils.removeItem( user.assigned_to, this.ID );
                Utils.removeItem( this.assigned_to, user.ID );
            }

            Assigned_To.delete( {TID: this.ID, UID: Utils.rowsToArray( user_arr, "ID" )} );
        }

        return ret;
    }

    linkUser( users ) {
        let user_arr = this._toEntitiesArray(users);
        for ( let userObj of user_arr ){
          if(userObj.calendar!=null && userObj.calendar!='' && this.expiration_date!=null){
            Calendarhandler.addEvent(userObj, this);
          }
            userObj.todos[this.ID] = this;
            this.users[ userObj.ID ] = userObj;
        }
    }

    unlinkUser( users ){
        let user_arr = this._toEntitiesArray(users);

        for ( let userObj of user_arr ){
          if(this.expiration_date!=null&&userObj.calendar!=null && userObj.calendar!=''){
            Calendarhandler.removeEvent(userObj, this)
          }
            delete this.users[userObj.ID];
            delete userObj.todos[this.ID];
        }
    }

    _copy(){
        let copy = Object.defineProperties({}, Object.getOwnPropertyDescriptors(this));
        copy.assigned_to = Object.assign({} , copy.assigned_to );
        copy.users = Object.assign({} , copy.users );
        return copy;
    }

    _toEntitiesArray( objs, flag=FLAG_USER ) {
        let objs_arr = [];
        let targetEntiity;
        let targetMap;

        if ( Array.isArray( objs ) )
            objs_arr = objs;
        else
            objs_arr.push( objs );
        
        switch( flag ){
            case FLAG_USER:
                targetEntiity   = User;
                targetMap       = this.project.users;
                break;
        }

        return objs_arr.map((obj) => {
            if ( obj instanceof targetEntiity ){
                if ( obj.ID in targetMap )
                    return targetMap[obj.ID]
                else
                    return obj;
            }
            else {
                if ( isFinite(obj) ) {
                    if ( obj in targetMap )
                        return targetMap[obj];
                    
                    let nobj = new targetEntiity();
                    nobj.ID = obj;
                    return nobj;
                }
                else
                    return new targetEntiity( obj );
            }
        })
    }
}

class Task {
    ID;
    name;
    description;
    creation_date;

    todos = {};
    project = null;

    constructor(obj = {}){
        this.ID = obj.ID;
        this.name = obj.name;
        this.description = obj.description;
        this.creation_date = obj.creation_date;
    }

    async update( obj = {} ){
        let ret = this._copy();
        let params = {};
        let flag_params = false;

        for ( let f of [ "name", "description" ] )
            if ( obj[f] !== undefined )
                this[f] = params[f] = obj[f], flag_params = true;
        
        if ( flag_params )
            await Tasks.update( params, { ID: this.ID } );

        return ret;
    }

    async addTodo( todo ){
        let todo_arr = this._toEntitiesArray(todo);
        let ret = [];

        try {
            for ( let todoObj of todo_arr ) {
                let params = {};
                todoObj.name                && (params.name = todoObj.name) ;
                todoObj.description         && (params.description = todoObj.description) ;
                todoObj.expiration_date     && (params.expiration_date = todoObj.expiration_date);
                todoObj.completed           && (params.completed = todoObj.completed)
                ret = ret.concat(await Todos.insert( params ) );
                if ( todoObj.assigned_to.length > 0 )
                    Assigned_To.insert( { TID: todoObj.ID, UID: todoObj.assigned_to } );
            }

            this.linkTodo(ret);

            Composed_By.insert( {taskID: this.ID, todoID: Utils.rowsToArray(ret, 'ID')} )

            return ret.map( (obj) => this.todos[obj.ID] );
        } catch(err) {
            if ( ret.length > 0 ) {
                this.unlinkTodo(ret);
                await Todos.delete( { ID: Utils.rowsToArray( ret, 'ID' ) } );
                await Composed_By.delete( { taskID: this.ID, todoID: Utils.rowsToArray(ret, 'ID') } );
            }
            throw err;
        }
    }

    async removeTodo( todos ) {
        let todo_arr = this._toEntitiesArray(todos);
      for (let todo of todo_arr) {
        for (let user of Object.values(todo.users)) {
          Utils.removeItem(user.assigned_to, todo.ID);
        }
        this.unlinkTodo(todo_arr);
      }
        await Todos.delete( { ID: Utils.rowsToArray(todo_arr, "ID") } );
        return todo_arr;
    }


    linkTodo( todos ){
        let todo_arr = this._toEntitiesArray(todos);
        
        for ( let todoObj of todo_arr ){
            todoObj.task = this;
            todoObj.project = this.project;
            this.todos[todoObj.ID] = todoObj;
            this.project.todos[todoObj.ID] = todoObj;
        }
    }

    unlinkTodo( todos ){
        let todo_arr = this._toEntitiesArray(todos);

        for ( let todoObj of todo_arr ){
            todoObj.unlinkUser(Object.values(todoObj.users));
            
            delete todoObj.project;
            delete todoObj.task;
            delete this.todos[todoObj.ID];
            delete this.project.todos[todoObj.ID];
        }
    }

    _copy(){
        let copy = Object.defineProperties({}, Object.getOwnPropertyDescriptors(this));
        copy.todos = Object.assign({} , copy.todos );
        return copy;
    }


    _toEntitiesArray( objs, flag=FLAG_TODO ) {
        let objs_arr = [];
        let targetEntiity;
        let targetMap;

        if ( Array.isArray( objs ) )
            objs_arr = objs;
        else
            objs_arr.push( objs );
        
        switch( flag ){
            case FLAG_TODO:
                targetEntiity   = Todo;
                targetMap       = this.todos;
                break;
        }

        return objs_arr.map((obj) => {
            if ( obj instanceof targetEntiity ){
                if ( obj.ID in targetMap )
                    return targetMap[obj.ID]
                else
                    return obj;
            }
            else {
                if ( isFinite(obj) ) {
                    if ( obj in targetMap )
                        return targetMap[obj];
                    
                    let nobj = new targetEntiity();
                    nobj.ID = obj;
                    return nobj;
                }
                else
                    return new targetEntiity( obj );
            }
        })
    }
}

class User {
    ID;
    email;
    name;
    surname;
    isgoogle;
    calendar;
    work_in = [];  // pid
    assigned_to = [];

    projects = {};  // pid -> Project
    todos = {};

    exists = true;
    isActive = false;

    constructor( obj = {} ){
        this.ID = obj.ID;
        this.name = obj.name;
        this.email = obj.email;
        this.surname = obj.surname;
        this.isgoogle=obj.isgoogle;
        this.calendar = obj.calendar;
    }

    async update( obj = {} ){
        let ret = this._copy();
        let params = {};
        let flag_params = false;

        for ( let f of [ "name", "surname", "password" ,"isgoogle","calendar"] )
            if ( obj[f] !== undefined ){
                params[f] = obj[f], flag_params = true;
                if ( f !== "password" )
                    this[f] = params[f];
            }
        
        if ( flag_params )
            await Users.update( params, { ID: this.ID } );

        return ret;
    }

    async delete(){

        this.exists = false;

        await Users.delete({ID: this.ID});
        
        for ( let proj of Object.values( this.projects ) )
            proj.unlinkUser(this);

        for ( let todo of Object.values(this.todos) ) {
            Utils.removeItem( todo.assigned_to, this.ID )
            todo.unlinkUser(this)
        }

        return this;
    }

    inactive(){
        if ( this.isActive ) {
            this.isActive = false;
            for ( let proj of Object.values( this.projects ) )
                proj.activeUsers -= 1;
        }
    }

    active(){
        if ( ! this.isActive ) {
            this.isActive = true;
            for ( let proj of Object.values( this.projects ) )
                proj.activeUsers += 1;
        }
    }

    _copy(){
        let copy = Object.defineProperties({}, Object.getOwnPropertyDescriptors(this));
        copy.work_in = Object.assign({} , copy.work_in );
        copy.assigned_to = Object.assign({} , copy.assigned_to );
        copy.projects = Object.assign({} , copy.projects );
        copy.todos = Object.assign({} , copy.todos );
        return copy;
    }
}

class Project {
    ID;
    name;
    description;
    color;
    creation_date;

    users = {}; // email -> User
    tasks = {};
    todos = {};

    //
    roles = {} 
    //

    usersCount = 0;
    activeUsers = 0;

    constructor(obj = {}){
        this.ID         = obj.ID;
        this.name       = obj.name;
        this.description= obj.description;
        this.color      = obj.color;
        this.creation_date = obj.creation_date;
    }


    async update( obj = {} ){
        let ret = this._copy();
        let params = {};
        let flag_params = false;

        for ( let f of [ "name", "description", "color" ] )
            if ( obj[f] !== undefined )
                this[f] = params[f] = obj[f], flag_params = true;
        
        if ( flag_params )
            await Projects.update( params, { ID: this.ID } );


        if ( obj.add_user instanceof Array ){
            let user_arr = this._toEntitiesArray( obj.add_user );

            for ( let user of user_arr )
                user.work_in.push(this.ID);

            this.linkUser( user_arr );

            await Work_In.insert( { PID: this.ID, UID: Utils.rowsToArray( user_arr, "ID" )} );
            
        }
        
        if ( obj.remove_user instanceof Array ){
            let user_arr = this._toEntitiesArray( obj.remove_user );
            let todoid_arr = [];

            for ( let user of user_arr ) {
                todoid_arr = todoid_arr.concat( Object.keys(user.todos).filter( (tid) => tid in this.todos ) ).map( (n) => parseInt(n) )
                Utils.removeItem( user.work_in, this.ID );
                delete this.roles[user.email];
            }

            for ( let tid of todoid_arr ) {
                let todo = this.todos[tid];
                for ( let user of user_arr ) {
                    Utils.removeItem( user.assigned_to, todo.ID );
                    Utils.removeItem( todo.assigned_to, user.ID );
                }
                todo.unlinkUser()
            }
            
            this.unlinkUser( user_arr );
            
            await Work_In.delete( { PID: this.ID, UID: Utils.rowsToArray(user_arr, "ID") } );
            await Assigned_To.delete( { TID: todoid_arr, UID : Utils.rowsToArray(user_arr, "ID") } );

        }      
        if(obj.update_role instanceof Object){
            for (let user of Object.keys(obj.update_role)){
                let user_id= await Users.select(['ID'],{email:user});
                user_id=user_id[0];
                user_id=user_id.ID;
                let res=await Work_In.update({role: obj.update_role[user]}, {PID: this.ID, UID: parseInt(user_id)});
                //console.log("res",res);
                this.roles[user]=obj.update_role[user];
            }
        }
        //console.log(this)
        return ret;

    }

    async delete(){
        let task_arr = Object.keys( this.tasks );
        let todo_arr = Object.keys( this.todos );

        for ( let user of Object.values(this.users) )
            Utils.removeItem( user.work_in, this.ID );

        for ( let todo of Object.values(this.todos) ){
            for ( let uid of todo.assigned_to ) {
                let user = this.users[uid];
                Utils.removeItem( user.assigned_to, todo.ID )
                todo.unlinkUser( user );
            }
        }
        
        this.close();


        await Projects.delete( { ID: this.ID } );
        if ( task_arr.length > 0 )
            await Tasks.delete( { ID: task_arr.map(Number) } );
        if ( todo_arr.length > 0 )
            await Todos.delete( {ID: todo_arr.map(Number)} );

        return this;
    }

    async addTask( task ){
        let task_arr = this._toEntitiesArray(task, FLAG_TASK);
        let ret = [];

        try{

            for ( let task of task_arr )
                ret = ret.concat( await Tasks.insert({
                    name: task.name,
                    description: task.description
                }) );

            this.linkTask(ret);

            Contains.insert( { PID: this.ID, TID: Utils.rowsToArray(ret, "ID") } );
            return ret.map( (obj) => this.tasks[obj.ID] );

        }catch(err){
            if ( ret.length > 0 ) {
                this.unlinkTask( ret );
                await Tasks.delete( { ID: Utils.rowsToArray( ret, 'ID' ) } );
                await Contains.delete( { PID: this.ID, TID: Utils.rowsToArray( ret, 'ID' ) } )
            }
            throw err;
        }
    }

    async removeTask( task ) {

        let task_arr = this._toEntitiesArray( task, FLAG_TASK );
        let todo_arr = [];

        task_arr.forEach( (task) => todo_arr.push( ...Object.values( task.todos ) ) );

        this.unlinkTask(task_arr);
        await Tasks.delete( { ID: Utils.rowsToArray(task_arr, 'ID') } );
        await Todos.delete( { ID: Utils.rowsToArray( todo_arr, 'ID' ) } );

        return task_arr;
    }

    close() {
        let user_arr = Object.keys( this.users );
        let task_arr = Object.keys( this.tasks );

        this.unlinkUser(user_arr);
        this.unlinkTask( task_arr );

        for ( let uid in this.users ) {
            let user = this.users[uid];
            delete user.projects[this.ID];

            for( let tid in user.todos )
                if ( this.todos[tid] ){
                    delete this.todos[tid].users[uid];
                    delete user.todos[tid];
                }
        }
    }

    // Scollega l'utente dall'entità, non dal database
    unlinkUser( user ){

        let user_arr = this._toEntitiesArray(user);

        for ( let userObj of user_arr ) {

            for( let tid in userObj.todos )
                if ( this.todos[tid] ){
                    delete this.todos[tid].users[ userObj.ID ];
                    delete userObj.todos[tid];
                }
    
            if ( userObj.isActive )
                this.activeUsers -= 1
            
            delete userObj.projects[this.ID];
            delete this.users[ userObj.ID ];
            delete this.roles[userObj.email];
            this.usersCount -= 1;
        }
    }

    // Collega l'utente nei registri dell'entià, non del database
    linkUser( user ){
        let user_arr = this._toEntitiesArray( user, FLAG_USER );

        for ( let userObj of user_arr ) {
            if ( userObj.isActive )
                this.activeUsers += 1;

            userObj.projects[this.ID] = this;
            this.users[ userObj.ID ] = userObj;
            this.usersCount += 1;
        }
    }

    linkTask( task ){
        let task_arr = this._toEntitiesArray(task, FLAG_TASK);

        for ( let task of task_arr ) {
            task.project = this;
            this.tasks[ task.ID ] = task;
        }
    }

    unlinkTask(task){
        let task_arr = this._toEntitiesArray( task, FLAG_TASK );

        for ( let task of task_arr ) {
            task.unlinkTodo( Object.values( task.todos ) );
            delete task.project;
            delete this.tasks[task.ID];
        }
    }

    _copy(){
        let copy = Object.defineProperties({}, Object.getOwnPropertyDescriptors(this));
        copy.users = Object.assign({} , copy.users );
        return copy;
    }

    _toEntitiesArray( objs, flag=FLAG_USER ) {
        let objs_arr = [];
        let targetEntiity;
        let targetMap;

        if ( Array.isArray( objs ) )
            objs_arr = objs;
        else
            objs_arr.push( objs );
        
        switch( flag ){
            case FLAG_USER:
                targetEntiity   = User;
                targetMap       = this.users;
                break;
            case FLAG_TASK:
                targetEntiity   = Task;
                targetMap       = this.tasks;
                break;
            case FLAG_TODO:
                targetEntiity   = Todo;
                targetMap       = this.todos;
                break;
        }

        return objs_arr.map((obj) => {
            if ( obj instanceof targetEntiity ){
                if ( obj.ID in targetMap )
                    return targetMap[obj.ID]
                else
                    return obj;
            }
            else {
                if ( isFinite(obj) ) {
                    if ( obj in targetMap )
                        return targetMap[obj];
                    
                    let nobj = new targetEntiity();
                    nobj.ID = obj;
                    return nobj;
                }
                else
                    return new targetEntiity( obj );
            }
        })
    }
}



class EntityService {

    static openProjects = new Map();
    static openUsers = new Map();


    static _projectEntitySetup( project ) {
        overrideMethod( project, "update", async (oldUpdate, obj) => {
            if ( obj.add_user instanceof Array ){
                let add_user_obj = [];
                
                for ( let user of obj.add_user ) {
                    let userObj ;

                    if ( user instanceof User )
                        userObj = user;
                    else
                        if ( isFinite(user) )
                            userObj = await this.getUser(user);
                        else
                            userObj = await this.getUser(user.ID);
                    
                    add_user_obj.push(userObj);
                }

                obj.add_user = add_user_obj;
            }

            return oldUpdate.call(project, obj);
        } )
    }

    //
    static async getProject( pid ) {
        pid = parseInt(pid);

        if ( isNaN(pid) )
            return null;

        try{
            
            if ( this.openProjects.has(pid) )
                return await this.openProjects.get(pid);
            
            return (await this.openProjects.set( pid, new Promise( async (resolve, reject ) => {
                try{
                let rows;
                let project;
    
    
                let queryTasks = '';
                queryTasks += "select T.* ";
                queryTasks += "from " + Tasks.tableName + " T ";
                queryTasks += "join " + Contains.tableName + " C on C.PID=$PID and C.TID=T.ID ";
    
                let queryTodos = '';
                queryTodos += "select T.*, Com.taskID "
                queryTodos += "from " + Todos.tableName + " T ";
                queryTodos += "join " + Composed_By.tableName + " Com on Com.todoID = T.ID ";
                queryTodos += "join " + Contains.tableName + " Con on Con.TID = Com.taskID and PID = $PID ";
    
    
    
                rows = await Projects.select( ['*'], { ID: pid } );
                if ( rows.length < 1 )
                    return resolve(null);
    
                rows = rows[0]
    
                project = new Project( rows );
    
    
                // Se gli utenti aggiunti si trovano gia tra gli utenti aperti,
                // usa questi
    
                this._projectEntitySetup(project)
    
    
                rows = await Work_In.select(['*'], { PID: pid });
                for ( let row of rows )
                    {
                        let user = await this.getUser( row.UID );
                        project.linkUser(user);
                        project.roles[user.email] = row.role;
                }
    
                rows = await Tasks.execute( queryTasks, { $PID: pid } );
                for ( let row of rows ){
                    let task = new Task(row);
                    project.linkTask(task);
                }
    
                rows = await Todos.execute( queryTodos, { $PID: pid } );
                for ( let row of rows ){
                    let todo = new Todo(row);
                    project.tasks[row.taskID].linkTodo(todo);
                }
    
                rows = await Assigned_To.select( ['*'], { TID: Utils.rowsToArray(rows, 'ID') } );
                for ( let row of rows ) {
                    project.todos[row.TID].assigned_to.push( row.UID )
                    project.todos[row.TID].linkUser( row.UID );
                }
    
                this.openProjects.set(project.ID, project);
    
                return resolve(project);
                }
                catch(err){
                    return reject(err);
                }

            } ) ).get(pid) ) || ( this.openProjects.delete(pid), null ) ;  // Se non è trovato, cancella entry


        } catch(err){
            throw err;
        }
    }
    

    static async getUser(uid){
        let n = uid
        uid = parseInt(uid);

        if ( isNaN(uid) )
            return null;

            
        try {
            if ( this.openUsers.has(uid) )
                return await this.openUsers.get(uid);


            // Necessario per concorrenza, piu sessioni potrebbero sta accedendo allo stesso
            // utente e a tutte apparirebbe come non esistente, in questo modo si indica che
            // esso sta venendo cercato
            return await this.openUsers.set( uid, new Promise( async (resolve, reject) => {
                try {
                    let queryUsers = '';
                    queryUsers += "select U.* , group_concat(distinct W.PID) as pids, group_concat(distinct A.TID) as tids "
                    queryUsers += "from " + Users.tableName + " U ";
                    queryUsers += "left join " + Work_In.tableName + " W on U.ID = W.UID ";
                    queryUsers += "left join " + Assigned_To.tableName + " A on U.ID = A.UID ";
                    queryUsers += "where U.ID = ? group by U.ID ";
        
                    let rows = await Users.execute( queryUsers, uid );
                    
                    if ( rows.length < 1 )
                        return resolve(null);
                    
                    rows = rows[0];
                    let user = new User( rows );
                    
                    if ( rows.tids )
                        user.assigned_to = user.assigned_to.concat( rows.tids.split(',').map( (n) => parseInt(n) ) );
                    if ( rows.pids )
                        user.work_in = user.work_in.concat( rows.pids.split(',').map( (n) => parseInt(n)  ) );
        
                    this.openUsers.set( user.ID, user );
        
                    overrideMethod( user, "inactive", ( oldInactive ) => {
                        let ret = oldInactive.apply(user);
                        for ( let proj of Object.values( user.projects ) )
                            if ( proj.activeUsers < 1 ){
                                proj.close();
                                this.openProjects.delete( proj.ID );
                            }
                        return ret;
                    } )
        
                    return resolve(user);
                }
                catch(err) {
                    return reject(err);
                }

            } ) ).get(uid) || ( this.openUsers.delete(uid), null )

        }
        catch(err){
            throw err;
        }
    }

    static async createProject( opt ) {
        let np;
        let ret;
        try {
            ret = await Projects.insert( {
                name: opt.name,
                description: opt.description,
                color: opt.color,
            } );
            ret = ret[0];
            np = new Project(ret);
            this._projectEntitySetup(np)
            this.openProjects.set( np.ID, np );
            return np;
        } catch (err) {
            throw err;
        }

    }

    static async createUser( opt ) {
        let nu;
        let ret;

        try{
            ret = await Users.insert({
                email: opt.email,
                password: opt.password,
                name: opt.name,
                surname: opt.surname,
                isgoogle: opt.isgoogle
            });
            ret = ret[0];
            nu = new User( ret );
            return nu;
        }catch(err){
            throw err;
        }
    }
}


module.exports = EntityService;
