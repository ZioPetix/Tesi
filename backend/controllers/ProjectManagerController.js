
const Response = require('../generic/response')
const Utils = require('../generic/utils');
const { Users, Projects, Tasks, Todos,
    Contains, Composed_By, Assigned_To, Work_In, DB_TABLE_DELETE } = require('../models');
const { EntityService, SessionService, ActivityService, ActivityEvent } = require('../services');


class ProjectManagerController {

    static openProjects = {};
    static openUsers = {};



    /***************************************************************************************
     * UTILS
    */


    /*
        Parameter parser middlewares
    */

    static async parseProject(req, res, next) {

        if (!Utils.isString(req.params.pid))
            return Response.InvalidField(res);

        let pid = parseInt(req.params.pid);

        if (!req.user.work_in.includes(pid))
            return Response.InvalidField(res);

        req.pid = pid;
        req.project = await EntityService.getProject(pid);

        return next();
    }

    static parseTask(req, res, next) {
        if (!Utils.isString(req.params.taskid))
            return Response.InvalidField(res);

        let taskid = parseInt(req.params.taskid);

        if (!req.project.tasks[taskid])
            return Response.InvalidField(res);

        req.taskid = taskid;
        req.task = req.project.tasks[taskid];

        return next();
    }

    static parseTodo(req, res, next) {
        if (!Utils.isString(req.params.todoid))
            return Response.InvalidField(res);

        let todoid = parseInt(req.params.todoid);

        if (!req.task.todos[todoid])
            return Response.InvalidField(res);

        req.todoid = todoid;
        req.todo = req.task.todos[todoid];

        return next();
    }
    static checkProjectAccess(req, res, next) {
      let task = req.project.tasks[req.params.taskid];
      let todo = req.project.todos[req.params.todoid]; 
      if (!req.project || !req.project.users[req.user.ID]) {
            //console.log("Non esiste il progetto o l'utente non e nel progetto");
            return Response.InvalidField(res);
        }
        else if (req.project.roles[req.user.email] === 'admin' || req.method === 'GET') {
          //console.log("Secondo if");
            return next();
        }

        else if (req.method === 'POST' && (task||todo)&&req.project.roles[req.user.email] === 'editor') {
            //console.log("Quarto if");
            return next();
        }
      
      else if (req.method === 'POST' && req.project.roles[req.user.email] === 'collaborator' && (Object.keys(todo.users).length==0 || todo.users[req.user.ID])) {
            //console.log("Quinto if");
            if (Object.keys(req.body).length === 1 && req.body.hasOwnProperty('completed'))
                return next();
        }
        else {
            //console.log("ELSE");
            return Response.InvalidField(res);
        }
    }
    /***************************************************************************************
        MAIN SERVICE
    */

    /***************************************************************************************
     *  SERVIZI PROJECT
    */
    static async removeuserfromtodo(user, project) {
        let uid=0;
        for (let u of Object.values(project.users)) {
            if (u.email === user) {
                uid = u.ID;
            }
        }
        let userentity = await EntityService.getUser(uid);
        for(let todo of Object.values(project.todos)){
            if(todo.assigned_to.includes(uid)){
                await ProjectManagerController.updateTodo({"body": {"unassign_user": [user]}, "todo": todo, "task": todo.task, "project": project, "user": userentity}, {}, ()=>{});
            }
        }
    }

    static async overviewProject(req, res, next) {

        let users_list = [];
        let tasks_list = [];

        let users_map = {};


        try {

            users_map = req.project.users;

            for (let uid in users_map) {
                let userObj = req.project.users[uid];
                users_list.push(Utils.convertUserForClient(userObj));
            }

            for (let tid in req.project.tasks) {
                let taskObj = req.project.tasks[tid];
                let task = Utils.convertTaskForClient(taskObj)
                task.todos = [];

                for (let todoid in taskObj.todos) {
                    let todoObj = taskObj.todos[todoid];
                    let todo = Utils.convertTodoForClient(todoObj);
                    todo.assigned_to = [];

                    for (let uid of todoObj.assigned_to)
                        todo.assigned_to.push(users_map[uid].email);


                    task.todos.push(todo);
                }

                tasks_list.push(task);
            }

            let proj_data = Utils.convertProjectForClient(req.project);


            // Trova attività

            let activities_list = [];
            let actData = await ActivityService.getActivities({ PID: proj_data.ID, count: 5, offset: -1, last: true });
            for (let act of actData) {

                let newAct = { ...act };
                newAct.user = (act.user) ? Utils.convertUserForClient(newAct.user) : null;
                newAct.project = (act.project) ? Utils.convertProjectForClient(newAct.project) : null;

                act.setUserTranslator((user) => (user) ? Utils.convertUserForClient(user) : null);
                newAct.info = act.info;

                activities_list.push(newAct);
            }

            Response.Standard(res, "Project", true, {
                ...proj_data,

                users: users_list,
                tasks: tasks_list,
                activities: activities_list,
            })
        } catch (err) {
            return next(err);
        }
    }

    static async deleteProject(req, res, next) {
        try {
            let oldProj = await req.project.delete();
            await ActivityService.notifyActivity(ActivityEvent.PROJECT_DELETE, req.user, oldProj);
            return Response.Standard(res, "Project deleted", true);
        } catch (err) {
            return next(err);
        }
    }

    static async updateProject(req, res, next) {
        const fields = [
            "name",
            "description",
            "color",
        ];
        let params = {};
        let add_user_list = [];
        let remove_user_list = [];
        let flagParam = false;
        let rows;
        let miss;


        for (let field of fields)
            if (req.body[field] !== undefined) {
                params[field] = req.body[field];
                flagParam = true;
            }
        try {
            let flagAdd = false;
            let flagRem = false;
            let all_user_list = [];

            // Remove duplicates

            if (req.body['add_user'] instanceof Array)
                req.body['add_user'] = Array.from(new Set(req.body['add_user']))
            else
                req.body['add_user'] = [];

            if (req.body['remove_user'] instanceof Array)
                req.body['remove_user'] = Array.from(new Set(req.body['remove_user']));
            else
                req.body['remove_user'] = [];
            if (req.body['update_role'] instanceof Object) {
                params.update_role = req.body['update_role'];
            }
            else
                params.update_role = {}
            // Find non-existing users
            if (true) {
                all_user_list = [...req.body['add_user'], ...req.body['remove_user']];

                rows = await Users.select(['*'], { email: all_user_list });

                miss = Utils.subtractArrays(all_user_list, Utils.rowsToArray(rows, 'email'));

                if (miss.length > 0)
                    return Response.InvalidField(res, "User does not exists", false, miss);

                add_user_list = Utils.findMissingRows('email', req.body['remove_user'], rows);
                remove_user_list = Utils.findMissingRows('email', req.body['add_user'], rows);

                if (add_user_list.length > 0)
                    flagAdd = true;

                if (remove_user_list.length > 0)
                    flagRem = true;
            }

            // Find users already in project
            if (flagAdd) {
                miss = [];
                for (let user of add_user_list)
                    if (req.project.users[user.ID])
                        miss.push(user.email);

                if (miss.length > 0)
                    return Response.Standard(res, "User already in project", false, miss);
            }

            // Find users not in project
            if (flagRem) {
                miss = [];
                for (let user of remove_user_list)
                    if (req.project.users[user.ID] === undefined)
                        miss.push(user.email);

                if (miss.length > 0)
                    return Response.Standard(res, "User not in project", false, miss);
            }



            if (flagAdd) {
                params['add_user'] = [];
                for (let u of add_user_list)
                    params.add_user.push(await EntityService.getUser(u.ID))
            }

            if (flagRem) {
                params['remove_user'] = [];
                for (let u of remove_user_list)
                    params.remove_user.push(await EntityService.getUser(u.ID))
            }
            if (Object.keys(params.update_role) != 0) {
                for (let user of Object.keys(params.update_role)) {
                    if (!["admin", "collaborator", "viewer", "editor"].includes(params.update_role[user])) {
                        return Response.Standard(res, "Invalid Role", false, miss);
                    }
                    if (req.project.roles[user] !== "viewer" && params.update_role[user] === "viewer") {
                        //console.log("user", user)
                        //console.log("project", req.project)
                        await ProjectManagerController.removeuserfromtodo(user, req.project);
                    }
                }
            }
            await req.project.update(params);

            if (flagAdd || flagRem || flagParam || Object.keys(params.update_role).length > 0)
                ActivityService.notifyActivity(ActivityEvent.PROJECT_UPDATE, req.user, req.project, params)

            return Response.Standard(res, "Project updated", true);

        } catch (err) {
            return next(err);
        }
    }


    /***************************************************************************************
     *  SERVIZI TASK
    */
    static async createTask(req, res, next) {
        try {

            let newTask = await req.project.addTask({
                name: req.body.name || '',
                description: req.body.description || '',
            });
            newTask = newTask[0];

            newTask = Utils.convertTaskForClient(newTask);

            ActivityService.notifyActivity(ActivityEvent.TASK_CREATE, req.user, req.project, newTask)

            return Response.Standard(res, "Task created", true, newTask);

        } catch (err) {
            return next(err);
        }
    }

    static async getTask(req, res) {
        let task = Utils.convertTaskForClient(req.task);
        task.todos = [];
        for (let todoObj of Object.values(req.task.todos)) {
            let todo = Utils.convertTodoForClient(todoObj);
            todo.assigned_to = [];
            for (let userObj of Object.values(todoObj.users))
                todo.assigned_to.push(Utils.convertUserForClient(userObj));

            task.todos.push(todo);
        }
        return Response.Standard(res, "Task", true, task);
    }

    static async updateTask(req, res, next) {
        try {
            const validFields = ['name', 'description'];
            let params = {};

            for (let f of validFields)
                if (req.body[f] !== undefined)
                    params[f] = req.body[f];

            let oldTask = await req.task.update(params);
            oldTask = Utils.convertTaskForClient(oldTask);
            oldTask.update = params;

            ActivityService.notifyActivity(ActivityEvent.TASK_UPDATE, req.user, req.project, oldTask);

            Response.Standard(res, "Task updated", true);
        } catch (err) {
            return next(err);
        }
    }

    static async deleteTask(req, res, next) {
        try {

            let actData = (await req.project.removeTask(req.task))[0];
            actData = Utils.convertTaskForClient(actData);

            await ActivityService.notifyActivity(ActivityEvent.TASK_DELETE, req.user, req.project, actData);

            return Response.Standard(res, "Task deleted", true);
        } catch (err) {
            return next(err);
        }
    }

    /***************************************************************************************
     *  SERVIZI TODO
    */


    static async _getUsersMaps(email_list, pid) {
        let miss = [];
        let user_email_map = {};
        let user_id_map = {};
        let rows;

        rows = await Work_In.select(['UID'], { PID: pid });
        rows = await Users.select(['ID', 'email'], { ID: Utils.rowsToArray(rows, 'UID'), email: email_list });

        for (let user of rows) {
            user_email_map[user.email] = user;
            user_id_map[user.ID] = user;
        }

        for (let em of email_list) {
            let user = user_email_map[em];
            if (user === undefined)
                miss.push(em);
        }

        return [user_email_map, user_id_map, miss];
    }

    static async createTodo(req, res, next) {
        let params = {
            name: req.body.name || '',
            description: req.body.description || '',
        };
        let assigned_to = [];

        if (Utils.isDate(req.body.expiration_date))
            params.expiration_date = req.body.expiration_date;

        try {

            let flagAdd = false;

            if (req.body['assigned_to'] instanceof Array && req.body['assigned_to'].length > 0) {
                req.body['assigned_to'] = Array.from(new Set(req.body['assigned_to']));
                flagAdd = true;
            } else
                req.body['assigned_to'] = [];

            if (flagAdd) {
                let miss = [];

                let users_map = {};
                for (let uid in req.project.users) {
                    let user = req.project.users[uid];
                    users_map[user.email] = user;
                }

                for (let email of req.body['assigned_to'])
                    if (users_map[email] === undefined)
                        miss.push(email);
                    else
                        assigned_to.push(users_map[email]);

                if (miss.length > 0)
                    return Response.Standard(res, "User not found", false, miss);
            }

            let newTodo = await req.task.addTodo(params);
            newTodo = newTodo[0];


            if (flagAdd)
                newTodo.update({ assign_user: Utils.rowsToArray(assigned_to, 'ID') });



            let actData = Utils.convertTaskForClient(req.task);
            actData.todo = Utils.convertTodoForClient(newTodo);
            actData.todo.assigned_to = assigned_to;

            ActivityService.notifyActivity(ActivityEvent.TODO_CREATE, req.user, req.project, actData),

                Response.Standard(res, "Todo created", true, {
                    ID: newTodo.ID,
                    name: newTodo.name,
                    description: newTodo.description,
                    creation_date: newTodo.creation_date,
                    expiration_date: newTodo.expiration_date,
                    assigned_to: req.body.assigned_to || [],
                })
        } catch (err) {
            return next(err);
        }
    }

    static async getTodo(req, res, next) {
        let todo = Utils.convertTodoForClient(req.todo);
        todo.assigned_to = [];

        for (let user of Object.values(req.todo.users))
            todo.assigned_to.push(Utils.convertUserForClient(user));

        return Response.Standard(res, "Todo", true, todo);
    }

    static async updateTodo(req, res, next) {
        const req_body = req.body;
        const fields = [
            "name",
            "description",
            "completed",
            "expiration_date",
        ];
        let params = {};
        let add_user_list = [];
        let remove_user_list = [];
        let miss;
        let flagParam = false;

        for (let field of fields)
            if (req_body[field] !== undefined)
                params[field] = req_body[field], flagParam = true;


        try {

            let flagAdd = false;
            let flagRem = false;

            // Remove duplicates

            if (req.body['assign_user'] instanceof Array)
                req.body['assign_user'] = Array.from(new Set(req.body['assign_user']));
            else
                req.body['assign_user'] = [];

            if (req.body['unassign_user'] instanceof Array)
                req.body['unassign_user'] = Array.from(new Set(req.body['unassign_user']));
            else
                req.body['unassign_user'] = [];

            // Find non-existing users
            if (true) {
                let email_users_map = {};
                let all_user_list = [...req.body['assign_user'], ...req.body['unassign_user']];
                let users_map = {};
                miss = [];

                for (let uid in req.project.users) {
                    let user = req.project.users[uid];
                    email_users_map[user.email] = user;
                }

                for (let email of all_user_list)
                    if (email_users_map[email] === undefined)
                        miss.push(email);
                    else {
                        let user = email_users_map[email];
                        users_map[user.ID] = user;
                    }

                if (miss.length > 0)
                    return Response.InvalidField(res, "User not in project", false, miss);

                add_user_list = Utils.findMissingRows('email', req.body['unassign_user'], Object.values(users_map));
                remove_user_list = Utils.findMissingRows('email', req.body['assign_user'], Object.values(users_map));

                if (add_user_list.length > 0)
                    flagAdd = true;
                if (remove_user_list.length > 0)
                    flagRem = true;
            }

            // Find users already assigned
            if (flagAdd) {
                miss = [];
                for (let user of add_user_list)
                    if (req.todo.assigned_to.includes(user.ID))
                        miss.push(user.email);

                if (miss.length > 0)
                    return Response.Standard(res, "User already assigned to this todo", false, miss);
            }

            // Find users not assigned
            if (flagRem) {
                miss = [];
                for (let user of remove_user_list)
                    if (!req.todo.assigned_to.includes(user.ID))
                        miss.push(user.email);

                if (miss.length > 0)
                    return Response.Standard(res, "User not assigned to this todo", false, miss);
            }

            let oldTodo;


            if (flagAdd)
                params.assign_user = add_user_list;


            if (flagRem)
                params.unassign_user = remove_user_list;


            oldTodo = await req.todo.update(params);

            if (flagParam || flagAdd || flagRem) {
                let old_assigned_to = Object.values(oldTodo.users);
                oldTodo = Utils.convertTodoForClient(oldTodo);
                oldTodo.assigned_to = old_assigned_to;
                oldTodo.update = params;

                let actData = Utils.convertTaskForClient(req.task);
                actData.todo = oldTodo;

                ActivityService.notifyActivity(ActivityEvent.TODO_UPDATE, req.user, req.project, actData);
            }

            return Response.Standard(res, "Todo updated", true);

        } catch (err) {
            return next(err);
        }
    }

    static async deleteTodo(req, res, next) {
        try {
            let oldTodo = await req.task.removeTodo(req.todo);
            oldTodo = oldTodo[0];

            let actData = Utils.convertTaskForClient(req.task);
            actData.todo = Utils.convertTodoForClient(oldTodo);
            actData.todo.assigned_to = Object.values(oldTodo.users);

            await ActivityService.notifyActivity(ActivityEvent.TODO_DELETE, req.session.userID, req.pid, actData);

            return Response.Standard(res, "Todo deleted", true);
        } catch (err) {
            return next(err);
        }
    }

    /***************************************************************************************
     *  SERVIZI ACTIVITY
    */

    static async getActivity(req, res, next) {

        try {
            let activities_list = [];
            let actData = await ActivityService.getActivities({ PID: req.pid, offset: -1, last: true });
            for (let act of actData) {

                let newAct = { ...act };
                newAct.user = (act.user) ? Utils.convertUserForClient(newAct.user) : null;
                newAct.project = (act.project) ? Utils.convertProjectForClient(newAct.project) : null;

                newAct.setUserTranslator((user) => (user) ? Utils.convertUserForClient(user) : null);


                activities_list.push(newAct);
            }

            return Response.Standard(res, "Project activities", true, activities_list);
        } catch (err) {
            return next(err);
        }
    }

}




/*********************************************************************************
 *  GESTORI UTENTI
*/

ActivityService.on(ActivityEvent.USER_DELETE, async (act) => {
    let user = act.user;
    if (user.work_in.length < 1)
        return;


    let info = { remove_user: [user] };
    for (let pid of user.work_in)
        ActivityService.notifyActivity(ActivityEvent.PROJECT_UPDATE, user, pid, info);
})

/*********************************************************************************
 *  GESTORI PROGETTI
*/
ActivityService.on(ActivityEvent.PROJECT_UPDATE, async (act) => {

    let project = act.project;
    if (project.usersCount > 0)
        return;

    let pcopy = project.delete();
    ActivityService.notifyActivity(ActivityEvent.PROJECT_DELETE, act.user, pcopy);
})


module.exports = ProjectManagerController;