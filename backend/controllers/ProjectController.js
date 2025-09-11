
const Response = require('../generic/response');
const Utils = require('../generic/utils');
const { Projects, Work_In, Contains, Users} = require('../models');
const { ActivityService, ActivityEvent } = require('../services');
const { EntityService } = require('../services');

class ProjectController {

    static async listProject(req, res, next) {
        const proj_data = [];

        try{

            let pids = req.user.work_in;
            for ( let pid of pids ) {
                let proj = await EntityService.getProject(pid);

                let total_todos = 0;
                let completed_todos = 0;
                
                for ( let todo of Object.values(proj.todos) ){
                    total_todos += 1;
                    if (todo.completed)
                        completed_todos += 1;
                }

                let ret = Utils.convertProjectForClient(proj);
                ret.total_todos = total_todos;
                ret.completed_todos = completed_todos

                proj_data.push( ret );
            }

            return Response.Standard(res, "Projects list", true, proj_data);
        
        } catch(err){
            return next(err);
        }
    }

    static async createProject( req, res, next ) {


        const projName = req.body.name;
        const projDesc = req.body.description;
        const projColor = req.body.color;
        try{
            let newProj = await EntityService.createProject({
                name: projName || '',
                description: projDesc || '',
                color: projColor || ''
            });
            let roles_obj = {};       
            roles_obj[req.user.email] = "admin";
            await newProj.update( { add_user: [req.user] , update_role:roles_obj } );
            
            ActivityService.notifyActivity( ActivityEvent.PROJECT_CREATE, req.user, newProj );

            return Response.Standard( res, "Project created", true, Utils.convertProjectForClient(newProj) );

        }catch(err){
            return next(err);
        }
    
    }
}



module.exports = ProjectController;