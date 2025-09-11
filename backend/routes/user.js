
const express = require('express');

const Response = require('../generic/response');
const { UserController } = require('../controllers');
const { UserService } = require('../services');
const { ErrorInvalidFields } = require('../generic/exceptions');

const router = express.Router();


router.post('/login', UserController.loginUser );
router.post('/register', UserController.createUser );

// Login-Only endpoints

router.use( UserController.isLoggedIn );

router.post('/logout', UserController.logoutUser );
router.route("/profile"  )
.get(  UserController.profileUser )
.post(  UserController.updateUser )
.delete(  UserController.deleteUser );



module.exports = router;
