const express = require('express');
const router = express.Router();
const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const dotenv = require('dotenv');
dotenv.config();
const CLIENT_ID = process.env.CLIENT_ID;
const CLIENT_SECRET = process.env.CLIENT_SECRET;
const CALLBACK_URL = "http://localhost:5050/oauth/googlelogin";
const User = require("../controllers/UserController");
const EntityService = require('../services/EntityService');
const SessionService = require('../services/SessionService');
const Response = require('../generic/response');
const { Users } = require('../models');
const { Session } = require('express-session');

async function verifyCallback(request, profile) {
 
  let info={name:profile.name.givenName,surname:profile.name.familyName,email:profile.emails[0].value,password:profile.id,isGoogle:true}

  let rows = await Users.select( ['*'], {email: info.email})
      
  if (rows.length <= 0) {
    console.log("creating user");
    await EntityService.createUser({ email: info.email, password: info.password, name: info.name, surname: info.surname, isgoogle: true })
  }
    rows = await Users.select( ['*'], {email: info.email})
    let uid = rows[0].ID;
    if (rows[0].isgoogle == false){ 
      await Users.update({ isgoogle: true }, { ID: uid });
    }
    await SessionService.loginUser(request, uid);
    return true;

}

passport.use(
  new GoogleStrategy({
    clientID: CLIENT_ID,
    clientSecret: CLIENT_SECRET,
    callbackURL: CALLBACK_URL,
    passReqToCallback:true,
  },async function (request,accessToken, refreshToken, profile, done) {
    if(await verifyCallback(request,profile)==true){
    return done(null, profile ,request);}
    else{
      return done(new Error("Login non riuscito"));
    }
  }
  ));
 
passport.serializeUser(function(user, cb) {
  process.nextTick(function() {
    cb(null, { id: user.id, name: user.name, email: user.email });
  });
});

passport.deserializeUser(function(user, cb) {
  process.nextTick(function() {
    return cb(null, user);
  });
});