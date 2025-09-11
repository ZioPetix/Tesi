
const express = require('express');
const Response = require('../generic/response');
const { ErrorInvalidFields } = require('../generic/exceptions');
const { UserController, ProjectController } = require('../controllers');

const router = express.Router();


router.use( UserController.isLoggedIn );

router.get( '/list', ProjectController.listProject );

router.post( '/create', ProjectController.createProject );


module.exports = router;
