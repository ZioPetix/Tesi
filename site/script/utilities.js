//variabili globali utili alle funzioni su più pagine
let HOSTNAME = "http://" + location.hostname;
const PORT = ":5050";
const BACKEND = HOSTNAME + PORT;
let user_projects;
let active_proj;
let sidebar;
//Listener per il rendering della barra e dello sfondo adattivo
window.addEventListener("DOMContentLoaded", () => set_bg() );
window.addEventListener("DOMContentLoaded", () => {
  sidebar = document.getElementById("sidebar");
});
//Funzioni di comunicazione col backend, una per tipo di richiesta
async function getData(url = "") {
  const response = await fetch(url, {
    method: "GET",
    mode: "cors", 
    cache: "no-cache", 
    credentials: "include", 
    headers: {
      "Content-Type": "application/json",
         },
    redirect: "follow", 
    referrerPolicy: "no-referrer", 
  });
  res = await response.json(); 

  return res;
}

async function deleteData(url = "") {
  const response = await fetch(url, {
    method: "DELETE", 
    mode: "cors", 
    cache: "no-cache",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
       },
    redirect: "follow", 
    referrerPolicy: "no-referrer",
  });
  res = await response.json(); 

  return res;
}


async function postData(url = "", data = {}) {

  const response = await fetch(url, {
    method: "POST",
    mode: "cors", 
    cache: "no-cache",
    credentials: "include", 
    headers: {
      "Content-Type": "application/json",
      },
    redirect: "follow", 
    referrerPolicy: "no-referrer", 
    body: JSON.stringify(data), 
  });
  res = await response.json();
  return res;
}

async function putData(url = "", data = {}) {
  const response = await fetch(url, {
    method: "PUT",
    mode: "cors",
    cache: "no-cache",
    credentials: "include", 
    headers: {
      "Content-Type": "application/json",
      },
    redirect: "follow", 
    referrerPolicy: "no-referrer",
    body: JSON.stringify(data), 
  });
  res = await response.json();
  return res;
}
//Funzioni di rendering degli alert grafici
function print_alert(obj, message) {
  const wrapper = document.createElement('div')
  wrapper.innerHTML = [
    `<div id="alertChild" class="text-center alert alert-danger alert-dismissible" role="alert" height="12px">`,
    `   <div>${message}</div>`,
    '</div>'
  ].join('')
  obj.replaceChildren(wrapper);

}

function removeAlertOf(alertNode) {
  if (document.getElementById("alertChild")) {
    alertNode.replaceChildren("");
  }
}
//Funzione eseguita ad ogni primo rendering delle pagine che recupera le informazioni dal backend e chiama le varie funzioni di rendering, gestisce anche gli errori
async function request() {
  let response = await getData(BACKEND + "/project/list");
  if (response.ok) {
    user_projects = response.data;
    project_buttons();
    if (window.location.href.includes("homepage.html")) {
      project_cards();
      add_listeners();
    }
  }
  else if(response.message=="You are not logged in"){
    alert("Devi rieffettuare l'accesso");
    window.location="/";
    } 
}
//Funzione che esegue il logout al click sull'apposito tasto della sidebar
async function logout() {
  let resp = await postData(BACKEND + "/user/logout");
  if (resp.ok) {
    window.location = "../index.html";
    window.localStorage.clear();
  }
  else{
    alert("Non è stato possibile effettuare il logout, riprova più tardi")
  }
}
//imposta il gradiente di sfondo dinamicamente
function set_bg(proj) {
  if ( isFinite(proj)  ) {
    for (let i of user_projects) {
      if (i.ID == proj)
        window.localStorage.setItem("bg", i.color);
    }
  }
  else if (proj instanceof Object) {
    window.localStorage.setItem("bg", proj.color);
  }
  document.documentElement.style.setProperty("--dynamic-bg-color", "var(" + window.localStorage.getItem("bg") + ")");
}
//Funzioni chiamate dai tasti della sidebar
function go_home() {
  window.location = "./homepage.html"
}
function open_profile() {
  window.location = "./profile.html"
}
function open_proj(id) {
    window.location = "./dashboard.html#" + id;
}
//Renderizza i bottoni dei progetti nella sidebar
function project_buttons() {
  container = sidebar;
  for ( let proj of user_projects )
    container.addProj( proj );
}
//Elemento custom della navbar
class Navbar extends HTMLElement {
  constructor() { super(); }
  connectedCallback() {
    this.innerHTML = '<nav class="navbar navbar-light sticky-top px-4 justify-content-between"><div class="d-flex  justify-content-lg-start"><img src="../img/Logo.png" alt="" height="50"></div><div class="d-flex"><a class="btn text-white text-decoration-none d-flex flex-fill bi bi-list m-0 p-0" data-bs-toggle="offcanvas"data-bs-target="#navbar" style="font-size: 50px;" aria-controls="navbar"style="background-color:transparent"></a></div></nav>';
  }

}
customElements.define('planit-nav', Navbar);
//Elemento custom della sidebar
class Sidebar extends HTMLElement {

  proj_arr = [];
  active_proj = null;

  styleSheet = null;
  mainContainer = null;

  constructor() { 
    super();
  }

  connectedCallback(){

    this.innerHTML =  `
      <div class="offcanvas overflow-x-hidden  d-flex  offcanvas-end my-5 me-auto" data-bs-scroll="true"
        data-bs-backdrop="true" tabindex="-1" id="navbar" aria-labelledby="Navbar"
        style="background-color: var(--container-white);">
        <div class="offcanvas-body d-flex overflow-x-hidden col flex-column  p-3">
          
          <div class="p-1 row mb-2 justify-content-center">
            <div class="col btn fw-bold btn-circle text-decoration-none bi bi-house  text-black text-center"
              onclick="go_home()" style="font-size: 2em;">
            </div>
            <div class="col btn fw-bold rounded-5 text-decoration-none bi bi-person-gear text-black text-center"
              onclick="open_profile()" style="font-size: 2em;"></div>
            <div class="col btn fw-bold rounded-5 text-decoration-none bi bi-box-arrow-right text-center text-danger"
              onclick="logout()" style="font-size: 2em;"></div>
          </div>
          <div class="mt-1 h4 bg-transparent text-center">I tuoi progetti</div>
          <div class="container-fluid flex-column justify-content-center" id="projects_container"
            style="max-height: 100% ;overflow-x:hidden;overflow-y:auto;"></div>
          </div>
          
      </div>`;

    let css = `

    .offcanvas{
      max-width: 60%;
      border-radius: 30px 0 0 30px ;
    }
    .btn:hover {
      cursor: pointer;
      transform: scale(1.10);
    }

    .btn {
      border: none !important;
    }

    .btn:focus {
      border: none !important;
      outline: none !important;
      box-shadow: none !important;
    }

    @media (min-width: 500px){
      .offcanvas{max-width: 25%;}
    }
    
    .proj_row:hover{
      background-image:var(--sidebar-bg-color);
      -webkit-background-clip: text; 
      color:transparent;
      background-clip: text;
    }

    `;
    var style = document.createElement('style');

    if (style.styleSheet) {
        style.styleSheet.cssText = css;
    } else {
        style.appendChild(document.createTextNode(css));
    }

    this.appendChild(style);

    this.styleSheet = style;
    this.mainContainer = document.getElementById("projects_container");

  }


  update_info(){
    for ( let proj of this.proj_arr )
      proj.sidebar_row.firstChild.innerHTML = proj.name;
  }

  refreshProj( obj ) {
    let ref = this.proj_arr.filter( (p) => p.ID == obj.ID )[0];

    if ( ! ref )
      return;

    Object.assign( ref, obj );

    ref.sidebar_row.firstChild.innerText = obj.name;
  }

  addProj(proj) {

    proj = { ...proj };

    if ( this.proj_arr.some( (p) => p.ID == proj.ID ) ) {
      this.refreshProj(proj);
      return;
    }


    let proj_card = document.createElement("div");
    let divIn = document.createElement("div");
    let flagActive = false;

    if ( this.active_proj && (proj.ID == this.active_proj.ID) )
      flagActive = true;
  
    divIn.className = "row my-2 rounded-5 btn d-flex text-center justify-content-center fw-bold p-0";
    divIn.style.transform = "none";

    if ( flagActive ){
      divIn.classList.add( "text-white" );
      divIn.style.setProperty("background-image", `var(--dynamic-bg-color)`);
    }
    else {
      divIn.onmouseover = () => {
        divIn.classList.add( "text-white" );
        divIn.style.setProperty("background-image", `var(--dynamic-bg-color)`)
      }
      divIn.onmouseleave = () => {
        divIn.classList.remove("text-white")
        divIn.style.removeProperty("background-image");
      }
    }

    divIn.onclick = () => {
      divIn.classList.add( "text-white" );
      divIn.style.setProperty("background-image", `var(${proj.color})`)
      divIn.onmouseleave = null;
      divIn.onclick = null;

      open_proj(proj.ID);
    }
    divIn.innerText = proj.name;

    proj_card.appendChild(divIn)

    proj.sidebar_row = proj_card;



    let acc = { creation_date: new Date(-879000000000) };
    for ( let elem of this.proj_arr ) {
      if ( this.active_proj && ( this.active_proj.ID == elem.ID ) )
        continue;
      
      let eDate = new Date(elem.creation_date);
      let pDate = new Date( proj.creation_date );
      let aDate = new Date( acc.creation_date);
      
      if ( eDate < pDate &&   eDate > aDate )
        acc = elem;
    }

    this.proj_arr.push(proj);

    if ( this.proj_arr.length < 2 ) {
      this.mainContainer.append( proj_card );
      return;
    }

    if ( !('ID' in acc) && this.active_proj )
      acc = this.active_proj;


    if ( flagActive )
      this.mainContainer.insertAdjacentElement( 'afterbegin', proj_card );
    else if ( 'ID' in acc )
      acc.sidebar_row.insertAdjacentElement( 'afterend', proj_card );
    else
      this.mainContainer.prepend( proj_card );
  }

  removeProj(obj){
    let pid;

    if ( typeof obj == 'object' )
      pid = obj.ID;
    
    pid = parseInt( pid );

    if ( isNaN(pid) )
      throw new Error("Sidebar.removeProj: invalid project");

    let rem = this.proj_arr.filter( (p) => p.ID == pid );
    for ( let p of rem ) {
      p.sidebar_row.remove();
      delete p.sidebar_row;
      if ( this.active_proj && (p.ID == this.active_proj.ID) )
        this.active_proj = null;

      this.proj_arr = this.proj_arr.filter( (proj) => proj.ID != p.ID );
    }

  }

  active( proj ) {
    
    proj = this.proj_arr.filter( (p) => p.ID == proj.ID )[0];
    
    if ( ! proj )
      throw new Error( "Sidebar.active: Argument 1 is not part of the sidebar"+proj );

    this.inactive();

    this.removeProj(proj);
    this.active_proj = proj;
    this.addProj(proj);

  }

  inactive() {

    if ( ! this.active_proj )
      return;

    let old = this.active_proj;

    this.removeProj( old );

    this.addProj( old );

  }

}
customElements.define('planit-sidebar', Sidebar);

