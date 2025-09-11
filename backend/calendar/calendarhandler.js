const { google } = require("googleapis");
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

class Calendarhandler {
  static async updatetokens(user, refresh) {
    oauth2Client.setCredentials({ refresh_token: refresh });
    try {
    let new_tokens = await oauth2Client.refreshAccessToken();
      new_tokens = new_tokens.credentials;
      let response = await user.update({ calendar: JSON.stringify(new_tokens) });
      if (response.calendar == new_tokens) {
        user.calendar = JSON.stringify(new_tokens);
        return new_tokens;
      }
    } catch (error) {
      //console.log(error);
      return;
    }

  }
  static async createCalendar(user) {
    let tokens = await Calendarhandler.gettokens(user);
    oauth2Client.setCredentials(tokens);
    const calendarhandler = google.calendar({
      version: "v3",
      auth: oauth2Client,
    });
    let calendarlist = await calendarhandler.calendarList.list();
    if (calendarlist.status == 200) {
      for (let cal of calendarlist.data.items) {
        if (cal.summary == "Planit Calendar") {
          return true;
        }
      }
      
      const calendardata = {
        summary: "Planit Calendar",
        timeZone: "Europe/Rome",
        
      };
      try{
      let response = await calendarhandler.calendars.insert({
        resource: calendardata
      });
      }
      catch(error){
        console.log(error);
      }
      if (response.status == 200) {
        
        const res = await calendarhandler.calendarList.insert({ resource: response.data.id });
        
        if (res.status == 200) {
          for(let cal of res.data.items){
            if(cal.summary=="Planit Calendar"){
              return true;
            }
          }
        }
      }
    }
  }
  static async gethandler(user) {
    let tokens = await Calendarhandler.gettokens(user);
    //console.log("Original token", tokens);
    oauth2Client.setCredentials(tokens);
    const handler = google.calendar({
      version: "v3",
      auth: oauth2Client,
    });
    try {
      const response = await handler.calendarList.list();
      if (response.status == 200) {
        for (let cal of response.data.items) {
          if (cal.summary == "Planit Calendar") {
            return handler;
          }
        }
        const resp=await Calendarhandler.createCalendar(user);
        if(resp==true){
          return handler;
        }
      }
    } catch (error) {
      //if(response.status==401){
      //console.log(error.response);
      //console.log("REFRESH TOKEN",tokens.refresh_token)
      //console.log("ERRORE TOKEN");
      tokens = await Calendarhandler.updatetokens(user, tokens.refresh_token);
      //console.log("new tokens", tokens);
      oauth2Client.setCredentials(tokens);
      return handler;
    }
  }

  static async gettokens(user) {
    //console.log("User di get tokens",user);
    //console.log("Calendar", user.calendar);
    //console.log(user.calendar);
    return JSON.parse(user.calendar);
  }
  static async deletecalendar(user) {
    // oauth2Client.setCredentials(await Calendarhandler.gettokens(user));
    // const calendarhandler = google.calendar({
    //   version: "v3",
    //   auth: oauth2Client,
    // });
    const calendarhandler = await Calendarhandler.gethandler(user);
    const calendarlist = await calendarhandler.calendarList.list();
    for (let cal of calendarlist.data.items) {
      if (cal.summary == "Planit Calendar") {
        const response = await calendarhandler.calendars.delete({
          calendarId: cal.id,
        });
        if (response.status == 200 || response.status == 204) {
          return true;
        } else {
          return false;
        }
      }
    }
  }
  static async getCalendar(user) {
    // const token = await Calendarhandler.gettokens(user);
    // oauth2Client.setCredentials(token);
    // const calendarhandler = google.calendar({
    //   version: "v3",
    //   auth: oauth2Client,
    // });
    const calendarhandler = await Calendarhandler.gethandler(user);
    let calendarlist = await calendarhandler.calendarList.list();
    //console.log("Lista Calendari",calendarlist.data.items);
    if (calendarlist.status == 200) {
      for (let cal of calendarlist.data.items) {
        if (cal.summary == "Planit Calendar") {
          return cal;
        }
      }
    } 
  }
  static async checkPresent(user, task) {
    // const tokens = await Calendarhandler.gettokens(user);
    // oauth2Client.setCredentials(tokens);
    // const calendarhandler = google.calendar({
    //   version: "v3",
    //   auth: oauth2Client,
    // });
    const calendarhandler = await Calendarhandler.gethandler(user);
    const calendar = await Calendarhandler.getCalendar(user);
    let eventslist = await calendarhandler.events.list({
      calendarId: calendar.id,
    });
    for (let event of eventslist.data.items) {
      if (
        event.summary == task.name &&
        event.description == task.description &&
        event.start.date == task.expiration_date &&
        event.end.date == task.expiration_date
      ) {
        return event;
      }
    }
    return false;
  }
  static async removeEvent(user, task) {
    const event = await this.checkPresent(user, task);
    if (!event) {
      return false;
    }
    // const tokens = await Calendarhandler.gettokens(user);
    // oauth2Client.setCredentials(tokens);
    // const calendarhandler = google.calendar({
    //   version: "v3",
    //   auth: oauth2Client,
    // });
    const calendarhandler = await Calendarhandler.gethandler(user);
    const calendar = await Calendarhandler.getCalendar(user);
    const response = calendarhandler.events.delete({
      calendarId: calendar.id,
      eventId: event.id,
    });
    if (response.status == 410) {
      return true;
    } else {
      return false;
    }
  }
  static async addEvent(user, task) {
    if ((await this.checkPresent(user, task)) != false) {
      return;
    }
    const event = {
      summary: task.name,
      description: task.description,
      start: {
        date: task.expiration_date,
      },
      end: {
        date: task.expiration_date,
      },
    };
    // const tokens = await Calendarhandler.gettokens(user);
    // oauth2Client.setCredentials(tokens);
    // const calendarhandler = google.calendar({
    //   version: "v3",
    //   auth: oauth2Client,
    // });
    const calendarhandler = await Calendarhandler.gethandler(user);
    const calendar = await Calendarhandler.getCalendar(user);
    //console.log("Planit Calendar",calendar)
    const response = await calendarhandler.events.insert({
      calendarId: calendar.id,
      resource: event,
    });
    if (response.status == 200) {
      return true;
    } else {
      //console.log(response);
      return false;
    }
  }
}
module.exports = Calendarhandler;
