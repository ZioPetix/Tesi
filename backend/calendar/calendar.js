const { google } = require("googleapis");
const Response = require("../generic/response");
const EntityService = require("../services/EntityService");
const Calendarhandler=require('./calendarhandler');
const dotenv = require('dotenv');
dotenv.config();
const CLIENT_ID = process.env.CLIENT_ID;
const CLIENT_SECRET = process.env.CLIENT_SECRET;
const CALENDAR_CALLBACK_URL =
  "http://localhost:5050/oauth/calendarsynccallback";
const oauth2Client = new google.auth.OAuth2(
  CLIENT_ID,
  CLIENT_SECRET,
  CALENDAR_CALLBACK_URL,
);

class Calendarsync {
  static async unsyncCalendar(req, res) {
    const id = req.session.userID;
    const user=await EntityService.getUser(id);
    try {
      
      const remove=await Calendarhandler.deletecalendar(user);
      if(remove==true){
      
      const update = await user.update({ calendar: "" });
      user.calendar = "";
        // console.log("Calendar Unsynced");
      return Response.Standard(res, "Calendar Unsynced", true);
      }}
    catch (error) {
      return Response.Standard(res, "Calendar Unsync Error"+error, false);
    }
  }
  static async savetoken(req, token) {
    const id = req.session.userID;
    try {
      const user = await EntityService.getUser(id);
      const res = await user.update({ calendar: token });
      if (res.calendar == token) {
        user.calendar = token;
        return true;
      }
    } catch (error) {
      return false;
    }
  }
  
  static async calendar_auth(req, res, next) {
    //console.log("richiesta ricevuta");
    const SCOPE = ["https://www.googleapis.com/auth/calendar"];
    const url = oauth2Client.generateAuthUrl({
      access_type: "offline",
      scope: SCOPE,
      prompt: "consent",
    });
    res.redirect(url);
  }

  static async calendar_callback(req, res) {
    const code = req.query.code;
    if (code) {
      const { tokens } = await oauth2Client.getToken(code);
      await Calendarsync.savetoken(req, JSON.stringify(tokens));
      oauth2Client.setCredentials(tokens);
      const calendarhandler = google.calendar({
        version: "v3",
        auth: oauth2Client,
      });
      let calendarlist = await calendarhandler.calendarList.list();
      if (calendarlist.status == 200) {
        for (let cal of calendarlist.data.items) {
          if (cal.summary == "Planit Calendar") {
            res.redirect("../html/homepage.html");
            return;
          }
        }
      }
      const calendardata = {
        summary: "Planit Calendar",
        timeZone: "Europe/Rome",
        
      };
      const response = await calendarhandler.calendars.insert({
        resource: calendardata,
      });
      if (response.status == 200) {
        //console.log("Calendar Created");
        res.redirect("../html/homepage.html");
      } else {
        //console.log(response);
        res.redirect("../html/profile.html");
      }
    }
  }
  
}
module.exports = Calendarsync;
