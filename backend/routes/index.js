const express = require('express');
const { ErrorInvalidFields } = require('../generic/exceptions');
const Response = require('../generic/response');
const router = express.Router();

router.use('/user',             require('./user'));
router.use('/project',          require('./project'));
router.use('/project-manager',  require('./project-manager'));
router.use('/notifications',    require('./notifications'));
router.use('/oauth',            require('./oauth'));

 

router.use( (err, req, res, next) => {
    if ( err ){
        console.error("[ ERROR ]",err)
        if ( err instanceof ErrorInvalidFields )
            Response.InvalidField(res);
        else
            Response.InternalError(res);
    }
} )

module.exports = router;
