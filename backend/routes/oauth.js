const express = require('express');
const Response = require('../generic/response');
const passport = require("passport");
const auth=require('../oauth/google_login.js');
const router = express.Router();
const Calendarsync = require('../calendar/calendar.js');

router.get(
  "/googlelogin",
  function(req,res,next){
    let middle=passport.authenticate(
      "google",
      {
        scope: ["email", "profile"],
      }
      , function () { res.redirect('../html/homepage.html')}
    )
    middle(req, res, next); 
  },
);
router.get('/calendarsync', Calendarsync.calendar_auth);
router.get('/calendarsynccallback', Calendarsync.calendar_callback);
router.get('/calendarunsync', Calendarsync.unsyncCalendar);

module.exports = router;