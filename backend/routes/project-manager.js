
const express = require('express');
const Response = require('../generic/response');
const { ErrorInvalidFields } = require('../generic/exceptions');
const { UserController, ProjectManagerController } = require('../controllers');
const router = require('.');

const mainRoute = express.Router();



mainRoute.use( UserController.isLoggedIn )
mainRoute.param('pid', ProjectManagerController.parseProject );
mainRoute.param('taskid', ProjectManagerController.parseTask );
mainRoute.param('todoid', ProjectManagerController.parseTodo );
mainRoute.param('pid',ProjectManagerController.checkProjectAccess);

mainRoute.route( '/:pid(\\d+)/task/:taskid/todo/:todoid(\\d+)' )
.get( ProjectManagerController.getTodo )
.post(  ProjectManagerController.updateTodo )
.delete(  ProjectManagerController.deleteTodo )

mainRoute.route( '/:pid(\\d+)/task/:taskid(\\d+)/todo' )
.put(  ProjectManagerController.createTodo )

mainRoute.route( '/:pid(\\d+)/task/:taskid(\\d+)' )
.get( ProjectManagerController.getTask )
.post( ProjectManagerController.updateTask )
.delete( ProjectManagerController.deleteTask )

mainRoute.route('/:pid(\\d+)/task')
.put( ProjectManagerController.createTask )

mainRoute.route('/:pid(\\d+)/activity')
.get( ProjectManagerController.getActivity )

mainRoute.route( '/:pid(\\d+)/' )
.get( ProjectManagerController.overviewProject )
.post( ProjectManagerController.updateProject )
.delete( ProjectManagerController.deleteProject )



module.exports = mainRoute;

