
const express = require('express');
const expressWS = require('express-ws');

const NotificationService = require('../controllers/NotificationController');
const { UserController } = require('../controllers');

const router = express.Router();
expressWS(router);

router.param("pid", NotificationService.parseProject );
router.ws('*', NotificationService.isLoggedIn);



router.ws( "/:pid(\\d+)" ,NotificationService.startConnection );
router.ws( "/", NotificationService.startConnection );



module.exports = router;