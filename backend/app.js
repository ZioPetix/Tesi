const express = require("express");
const session = require("express-session");
const cors = require("cors");
const passport = require("passport");
const bodyparser = require("body-parser");
require("./oauth/google_login.js");
const Response = require("./generic/response");
const Routes = require("./routes");
const { SessionService } = require("./services");
const conf = JSON.parse(JSON.stringify(require("./conf.json")));
const HOST = conf.host;
const PORT = conf.port || process.env.PORT;

const CORS_OPTIONS = {
  origin: [
    "http://localhost:8000",
    "http://127.0.0.1:8000",
    "http://localhost:5500",
    "http://127.0.0.1:5500",
    "http://kurt-pop.local:5500",
    "http://kurt-pop.local:8000",
    "http://dark-pop.local:5500",
    "http://192.168.1.54:5500",
  ],
  credentials: true,
};

const SESSION_OPTIONS = {
  secret: "PlanitSession",
  name: "PlanitSession",
  resave: true,
  saveUninitialized: true,
  cookie:{
    maxAge: 120*60*1000,
  }
};

const app = express();
const expws = require("express-ws")(app);

app.use(express.static("../site"));

app.use(bodyparser.json());
app.use(cors(CORS_OPTIONS));
app.use(session(SESSION_OPTIONS));
app.use(SessionService.enterSession);
app.use(Routes); // Routers
  app.use((req, res) => {
    Response.NotFound(res);
  }),
  app.on("error", (err, req, res, next) => {
    console.error(err);
    Response.InternalError(res);
  });

const httpServer = app.listen(PORT, HOST, () => {
  console.log("Listening on ", PORT);
});
