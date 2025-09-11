//Variabili globali
let proj = {};
let proj_activities;
let proj_tasks;
let proj_todos = [];
let todo_cards = [];
let tooltipTriggerList, tooltipList;
let NServ;
let current_user = JSON.parse(window.localStorage.getItem("user_data"));

//Listener che esegue un unica request alla prima apertura, il resto dei cambiamenti sono gestiti tramite websocket
window.addEventListener("DOMContentLoaded", async () => {
    await request()
    project_dashboard_render();
});
window.addEventListener("hashchange", () => {
    removeAlertOf(document.getElementById("dashboardAlertPlaceholder"));
     project_dashboard_render();
});


//Funzione che esegue il primo rendering della pagina facendo una request, successive modifiche arrivano attraverso le notifiche delle websocket
async function project_dashboard_render() {

    document.getElementById('todo_card_cont').replaceChildren();
    document.getElementById('not_col').replaceChildren();
    document.getElementById('done_col').replaceChildren();
    document.getElementById('active_col').replaceChildren();
    document.getElementById('act_container').replaceChildren();

    id = location.hash.replace("#", "");
    url = BACKEND + '/project-manager/' + id;
    res = await getData(url);
    if (res.ok) {

        title_container = document.createElement("div");
        Object.assign(proj, res.data[0]);
        console.log(proj);
        proj_tasks = proj.tasks;    // DA RIMUOVERE
        let proj_users = proj.users;
        let proj_activities = proj.activities;
        let proj_roles = proj.roles;
        

        
        
        proj.completed_todos = 0;   
        proj.todos = {};            
        proj.tasks = {};
        proj.users = {};
        proj.activities = [];

        for ( let user of proj_users ){
            user.role=proj_roles[user.email];
            proj.users[user.email] = user;
        }
        

        for (let act of proj_activities)
            proj.activities = proj.activities.concat(Activity.parseActivities(act));


        active_proj = proj;
        sidebar.active(proj);
        
        proj_tasks.forEach(task => {
            let todos_list = task.todos;
            task.todos = {};
            todos_list.forEach((todo) => {
                if (todo.completed > 0)
                    proj.completed_todos += 1;
                todo.task = task;
                proj.todos[todo.ID] = todo;
                task.todos[todo.ID] = todo;
            })
            proj.tasks[task.ID] = task;
        });

        set_bg(proj);
        project_resume();
        handle_activities();
        render_tasks();
        await init_notification_service();
        initialize_search();
        //funzione che filtra cosa e' visibile all'utente
        initialize_view();
    }
    else {
        print_alert(document.getElementById("dashboardAlertPlaceholder"), "Impossibile aprire il progetto");
    }
}

//funzione che filtra cosa e' visibile all'utente
function initialize_view(){
    let current_role=proj.users[current_user.email].role;
    let AdminBtn=document.getElementsByClassName("OnlyAdmin");
    let EditorBtn=document.getElementsByClassName("OnlyEditor");
    let CollaboratorBtn=document.getElementsByClassName("OnlyCollaborator");
    if(current_role=="admin"){}
    else if(current_role=="editor"){
        while(AdminBtn.length>0){
            elem=AdminBtn[0];
            console.log(elem);
            if(current_role!="admin"){
                elem.parentNode.removeChild(elem);
            }
        }
    }else if(current_role=="collaborator"){
        while(AdminBtn.length>0){
            elem=AdminBtn[0];
            console.log(elem);
            if(current_role!="admin"){
                elem.parentNode.removeChild(elem);
            }
        }
        while(EditorBtn.length>0){
            console.log(EditorBtn);
            elem=EditorBtn[0];
            console.log(elem);
            if(current_role!="admin" && current_role!="editor"){
                elem.parentNode.removeChild(elem);
            }
        }
    }else if(current_role=="viewer"){
        while(AdminBtn.length>0){
            elem=AdminBtn[0];
            console.log(elem);
            if(current_role!="admin"){
                elem.parentNode.removeChild(elem);
            }
        }
        while(EditorBtn.length>0){
            console.log(EditorBtn);
            elem=EditorBtn[0];
            console.log(elem);
            if(current_role!="admin" && current_role!="editor"){
                elem.parentNode.removeChild(elem);
            }
        }
        while(CollaboratorBtn.length>0){
            elem=CollaboratorBtn[0];
            if(current_role!="admin" && current_role!="editor" && current_role!="collaborator"){
                elem.parentNode.removeChild(elem);
            }
        }
    }
    
    
}


//Funzione che inserisce una card della task nella colonna di stato corrispondente
function push_task(task) {
    if (!task.elem) {
        task.elem = new TaskRow(task);
    }
    let not_col = document.getElementById("not_col");
    let active_col = document.getElementById("active_col");
    let done_col = document.getElementById("done_col");
    let elem = task.elem;
    let todos = task.todos;
    let all = Object.values(todos).length;
    
    let completed = Object.values(todos).filter(element => element.completed == 1).length;
    if (completed == all) {
        if (elem.parentNode != done_col)
            done_col.appendChild(elem);
    }
    else if (completed == 0) {
        if (elem.parentNode != not_col)
            not_col.appendChild(elem);
    }
    else {
        if (elem.parentNode != active_col)
            active_col.appendChild(elem);
    }

    elem.calculate_bar();
    elem.refresh_order();
}
//Funzione che gestisce la ricerca nel testo delle task e delle todo, per la barra di ricerca 
function initialize_search() {
    document.getElementById("find_tasks").addEventListener("input", () => {
        let filter = document.getElementById("find_tasks").value.toLowerCase();
        searchables = document.querySelectorAll(".searchable");
        searchables.forEach(element => {
            if (element.textContent.toLowerCase().includes(filter)) {
                element.classList.toggle("d-flex", true);
                element.style.display = "flex";
            }
            else {
                element.classList.toggle("d-flex", false);
                element.style.display = "none";
            }
        })
    })
}
//Funzione che decide quali card delle todo inserire nella sezione delle todo personali e/o in scadenza
function place_cards() {
    let card_cont=document.getElementById("todo_card_cont")
    let all     =Object.values(proj.todos).filter(element=>element.completed==0)
    let mine_expiring=all.filter(element=>element.assigned_to.includes(current_user.email)&&element.expiration_date).sort((a,b)=>new Date(a.expiration_date)-new Date(b.expiration_date));
    let mine    =all.filter(element=>element.assigned_to.includes(current_user.email)&&!element.expiration_date);
    let expiring=all.filter(element=>element.assigned_to.length==0&&element.expiration_date).sort((a,b)=>new Date(a.expiration_date)-new Date(b.expiration_date));;
    
    mine_expiring.forEach(element=>card_cont.appendChild(element.todo_card));
    mine.forEach(element=>card_cont.appendChild(element.todo_card));
    expiring.forEach(element=>card_cont.appendChild(element.todo_card));
}
//Funzione che crea i componenti task card per tutte le task del progetto
function render_tasks() {
    for (let task of Object.values(proj.tasks)) {
        push_task(task);
        for (let tid in task.todos) {
            let todo = task.todos[tid];
            task.elem.add_todo(todo);
        }
        task.elem.refresh_order();
    }
    place_cards();
    handle_tooltips();
}
function handle_tooltips() {
    tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltip"]')
    tooltipList = [...tooltipTriggerList].map(tooltipTriggerEl =>  new bootstrap.Tooltip(tooltipTriggerEl) )
}
//Funzione di formattazione della data
function handle_date(data, mode) {

    data = new Date(Date.parse(data));

    data.setMonth(data.getMonth() + 1);
    data.setHours(data.getHours() + 1);

    let day = data.getDate();
    let year = data.getFullYear();
    let hours = data.getHours();
    let minutes = data.getMinutes() <10 ? "0" + data.getMinutes() : data.getMinutes();

   let month = data.getMonth() <10 ? "0" + data.getMonth() : data.getMonth();

   month = month === "00" ? 12 : month;

   if(mode == "full"){
    return `${day}/${month}/${year} ${hours}:${minutes}`;
   }else {
    return `${day}/${month}/${year}`;
   }
}
//Funzione per il primo riempimento della sezione Ultime Attività
function handle_activities() {
    let container = document.getElementById("act_container")

    for (let i = 0; (proj.activities[i]) && i < 5; i++)
        container.appendChild(new ActivityCard(proj.activities[i]));
}


//Funzione per la gestione della sezione progetto
function project_resume() {
    if (!proj.elem) {
        proj.elem = new Project_card(proj);
        document.getElementById("proj_container").appendChild(proj.elem);
    } else {
        proj.elem.modifyProj();
    }
}

//la funzione proj settings gestisce le impostazioni del progetto quali modifica del nome, descrizione
//colore, utenti assegnati e eliminazione del progetto
let userToAdd=[];
let userToRemove=[];
let roleToAdd={};
function projSettings() {
    //prendo i vari elementi necessari
    let settingProjName = document.getElementById("proj_name");
    let settingProjDesc = document.getElementById("proj_desc");
    let settingProjBg = document.querySelectorAll('[name="options"]');
    let settingAddUser = document.getElementById("addProjUser");
    let settingAddUserBtn = document.getElementById("addProjUserBtn");
    let settingProjUsersDiv = document.getElementById("projUsersSection");
    let settingsApplyBtn = document.getElementById("projSettingApply");
    

    //inizializzo i valori
    userToAdd.splice(0, userToAdd.length);
    userToRemove.splice(0, userToRemove.length);
    

    settingProjName.value = proj.name;
    settingProjDesc.value = proj.description;
    
    settingProjBg.forEach(color => {
        if (color.value == proj.color) {
            color.checked = true;
        } else {
            color.checked = false
        }
    });

    //inserisco la lista di utenti che partecipano al progetto all'interno della schermata, assegnando loro i listener per la loro rimozione
    settingProjUsersDiv.innerHTML = "";
    Object.values(proj.users).forEach(utente => {
        const singleUserDiv = document.createElement("div");
        singleUserDiv.className = "row g-0";


        const singleUser = document.createElement("div");
        singleUser.className = "col-7 align-self-center bi bi-person-circle";
        singleUser.id = utente.email;
        singleUserDiv.appendChild(singleUser);

        const userLabel = document.createElement("label");
        userLabel.setAttribute("for", utente.email);
        userLabel.style = "margin-left: 5px"
        userLabel.innerHTML = utente.name + " " + utente.surname;
        singleUser.appendChild(userLabel);
        if(utente.email==current_user.email){}
        else{
            const editUser = document.createElement("div");
            editUser.className = "col-1 btn bi bi-pencil p-1 ms-2";
            editUser.style.color = "green";
            editUser.onclick = async function(){
                userRole.innerHTML="";
                let roleSelection=document.createElement("select");
                roleSelection.className="form-select";
                userRole.appendChild(roleSelection);
                adminRole=document.createElement("option");
                adminRole.setAttribute("value","admin");
                adminRole.innerHTML="Admin";
                roleSelection.appendChild(adminRole);
                editorRole=document.createElement("option");
                editorRole.setAttribute("value","editor");
                editorRole.innerHTML="Editor";
                roleSelection.appendChild(editorRole);
                collaboratorRole=document.createElement("option");
                collaboratorRole.setAttribute("value","collaborator");
                collaboratorRole.innerHTML="Collaborator";
                roleSelection.appendChild(collaboratorRole);
                viewerRole=document.createElement("option");
                viewerRole.setAttribute("value","viewer");
                viewerRole.innerHTML="Viewer";
                roleSelection.appendChild(viewerRole);
                roleSelection.value=utente.role;

                editUser.hidden=true;
                removeUser.hidden=true;

                let confirmBtn = document.createElement("div");
                confirmBtn.className="col-1 btn bi bi-check-circle p-1 ms-2";
                confirmBtn.style.color="green";
                confirmBtn.onclick= async function(){
                    if(roleSelection.value!=utente.role){
                        roleToAdd[utente.email]=roleSelection.value;
                    }
                    else{
                        roleToAdd = rolefilter(roleToAdd,[utente.email]);
                    }
                    singleUserDiv.removeChild(confirmBtn);
                    singleUserDiv.removeChild(cancelBtn);
                    userRole.innerHTML=roleSelection.value;
                    editUser.removeAttribute("hidden");
                    removeUser.hidden=false;
                    console.log(roleToAdd);
                }
                singleUserDiv.insertBefore(confirmBtn,userRole);

                let cancelBtn = document.createElement("div");
                cancelBtn.className="col-1 btn bi bi-slash-circle p-1";
                cancelBtn.style.color="red";
                cancelBtn.onclick= async function(){
                    singleUserDiv.removeChild(confirmBtn);
                    singleUserDiv.removeChild(cancelBtn);
                    userRole.innerHTML=utente.role;
                    editUser.removeAttribute("hidden");
                    removeUser.hidden=false;
                    console.log(roleToAdd);
                }

                singleUserDiv.insertBefore(cancelBtn,userRole);
            }
            singleUserDiv.appendChild(editUser);

            const removeUser = document.createElement("div");
            removeUser.className = "col-1 btn bi bi-trash3 p-1";
            removeUser.style.color = "red";
            removeUser.onclick = async function () {
                userToRemove.push(utente.email);
                singleUserDiv.remove();
            }
            singleUserDiv.appendChild(removeUser);
        }
        

        const userRole= document.createElement("div");
        userRole.className="col-2 align-self-center text-center";
        userRole.id="userRole";
        userRole.innerHTML=utente.role;
        singleUserDiv.appendChild(userRole);


        settingProjUsersDiv.appendChild(singleUserDiv);
    })



    //imposto l'aggiunta di un utente al progetto, ovvero una volta inserito la mail dell'utente da aggiungere
    //lo mostro nella schermata a seguito lo aggiungo nell'array di utenti da aggiungere al momento dell'applicazione
    //delle modifiche. gestisco anche l'aggiunta multipla dello stesso utente o la rimozione di un utente appena aggiunto
    settingAddUserBtn.onclick = async function () { aggiungiUtente();}

    function aggiungiUtente(){

        settingAddUserBtn.hidden=true;
        
        //email div

        let emailDiv=document.createElement("div");
        emailDiv.className="col-auto form-floating";
        settingAddUser.appendChild(emailDiv);
        let inputEmail=document.createElement("input");
        inputEmail.type="email";
        inputEmail.className="form-control"
        inputEmail.setAttribute("id","emailInput");
        inputEmail.placeholder="proj";
        emailDiv.appendChild(inputEmail);
        let labelEmail=document.createElement("label");
        labelEmail.setAttribute("for","emailInput");
        labelEmail.className="form-label ms-3";
        labelEmail.innerHTML="Inserisci Email";
        emailDiv.appendChild(labelEmail);
        
        //role div

        let roleDiv=document.createElement("div");
        roleDiv.className="col-auto";
        settingAddUser.appendChild(roleDiv);
        let roleSelection=document.createElement("select");
        roleSelection.className="form-select";
        roleDiv.appendChild(roleSelection);

        adminRole=document.createElement("option");
        adminRole.setAttribute("value","admin");
        adminRole.innerHTML="Admin";
        roleSelection.appendChild(adminRole);
        editorRole=document.createElement("option");
        editorRole.setAttribute("value","editor");
        editorRole.innerHTML="Editor";
        roleSelection.appendChild(editorRole);
        collaboratorRole=document.createElement("option");
        collaboratorRole.setAttribute("value","collaborator");
        collaboratorRole.innerHTML="Collaborator";
        roleSelection.appendChild(collaboratorRole);
        viewerRole=document.createElement("option");
        viewerRole.setAttribute("value","viewer");
        viewerRole.innerHTML="Viewer";
        roleSelection.appendChild(viewerRole);

        //bottone conferma utente
        let confirmUserBtn = document.createElement("button");
        confirmUserBtn.className="col-auto mt-2 mx-auto btn btn-success";
        confirmUserBtn.innerHTML="Inserisci Utente";
        settingAddUser.appendChild(confirmUserBtn);

        confirmUserBtn.onclick=async function(){
            let validRegex = /^(([^<>()[\]\.,;:\s@\"]+(\.[^<>()[\]\.,;:\s@\"]+)*)|(\".+\"))@(([^<>()[\]\.,;:\s@\"]+\.)+[^<>()[\]\.,;:\s@\"]{2,})$/i;
            if (inputEmail.value.match(validRegex)) {
                let emailUtente=inputEmail.value;
                const singleUserDiv = document.createElement("div");
                singleUserDiv.className = "row g-0";
        
        
                const singleUser = document.createElement("div");
                singleUser.className = "col-7 align-self-center bi bi-person-circle";
                singleUser.id = emailUtente;
                singleUserDiv.appendChild(singleUser);
        
                const userLabel = document.createElement("label");
                userLabel.setAttribute("for", emailUtente);
                userLabel.style = "margin-left: 5px"
                userLabel.innerHTML = emailUtente;
                singleUser.appendChild(userLabel);
                
                const editUser = document.createElement("div");
                editUser.className = "col-1 btn bi bi-pencil p-1 ms-2";
                editUser.style.color = "green";
                editUser.onclick = async function(){
                    let originalRole=userRole.innerHTML;
                    userRole.innerHTML="";
                    let roleSelection2=document.createElement("select");
                    roleSelection2.className="form-select";
                    userRole.appendChild(roleSelection2);
                    adminRole2=document.createElement("option");
                    adminRole2.setAttribute("value","admin");
                    adminRole2.innerHTML="Admin";
                    roleSelection2.appendChild(adminRole);
                    editorRole2=document.createElement("option");
                    editorRole2.setAttribute("value","editor");
                    editorRole2.innerHTML="Editor";
                    roleSelection2.appendChild(editorRole);
                    collaboratorRole2=document.createElement("option");
                    collaboratorRole2.setAttribute("value","collaborator");
                    collaboratorRole2.innerHTML="Collaborator";
                    roleSelection2.appendChild(collaboratorRole);
                    viewerRole2=document.createElement("option");
                    viewerRole2.setAttribute("value","viewer");
                    viewerRole2.innerHTML="Viewer";
                    roleSelection2.appendChild(viewerRole);
                    roleSelection2.value=originalRole;
        
                    editUser.hidden=true;
                    removeUser.hidden=true;
        
                    let confirmBtn = document.createElement("div");
                    confirmBtn.className="col-1 btn bi bi-check-circle p-1 ms-2";
                    confirmBtn.style.color="green";
                    confirmBtn.onclick= async function(){
                        if(roleSelection2.value!=originalRole){
                            roleToAdd[emailUtente]=roleSelection2.value;
                        }
                        else{
                            roleToAdd = rolefilter(roleToAdd,[emailUtente]);
                        }
                        singleUserDiv.removeChild(confirmBtn);
                        singleUserDiv.removeChild(cancelBtn);
                        userRole.innerHTML=roleSelection2.value;
                        editUser.removeAttribute("hidden");
                        removeUser.hidden=false;
                        console.log(roleToAdd);
                    }
                    singleUserDiv.insertBefore(confirmBtn,userRole);
        
                    let cancelBtn = document.createElement("div");
                    cancelBtn.className="col-1 btn bi bi-slash-circle p-1";
                    cancelBtn.style.color="red";
                    cancelBtn.onclick= async function(){
                        singleUserDiv.removeChild(confirmBtn);
                        singleUserDiv.removeChild(cancelBtn);
                        userRole.innerHTML=roleSelection2.value;
                        editUser.removeAttribute("hidden");
                        removeUser.hidden=false;
                        console.log(roleToAdd);
                    }
        
                    singleUserDiv.insertBefore(cancelBtn,userRole);
                }
                singleUserDiv.appendChild(editUser);

                const removeUser = document.createElement("div");
                removeUser.className = "col-1 btn bi bi-trash3 p-1";
                removeUser.style.color = "red";
                removeUser.onclick = async function () {
                    userToAdd = userToAdd.filter(email => email != emailUtente);
                    roleToAdd = rolefilter(roleToAdd,[emailUtente]);
                    singleUserDiv.remove();
                }
                singleUserDiv.appendChild(removeUser);


                const userRole= document.createElement("div");
                userRole.className="col-2 align-self-center text-center";
                userRole.id="userRole";
                userRole.innerHTML=roleSelection.value;
                singleUserDiv.appendChild(userRole);
                if(!userToAdd.includes(emailUtente)){
                    userToAdd.push(emailUtente);
                    settingProjUsersDiv.appendChild(singleUserDiv);
                }
                if(roleNotExist(emailUtente)){
                    // let obj={};
                    // obj[emailUtente]=roleSelection.value;
                    roleToAdd[emailUtente]=roleSelection.value;
                }
                console.log(userToAdd);
                console.log(roleToAdd);
                while(settingAddUser.lastChild){
                    if(settingAddUser.lastChild.id!="addProjUserBtn"){
                        settingAddUser.removeChild(settingAddUser.lastChild);
                    }else{
                        break;
                    }
                }
                
                settingAddUserBtn.hidden=false;
                    
            }
        }
    }

    settingsApplyBtn.addEventListener("click",(function(event){
        event.stopImmediatePropagation();
        console.log(userToAdd,userToRemove);
        applySettings(userToAdd,userToRemove);
    }));

}
function rolefilter(obj,arr){
    return Object.fromEntries(Object.entries(obj).filter(([k])=>!arr.includes(k)));
}

function roleNotExist(mail){
    for(let key in roleToAdd){
        if(key==mail){
            return false;
        }
    }
    console.log("ruolo inesistente");
    return true;
}

//funzione di rimozione del progetto tramite la quale chiedo conferma prima di eliminare il progetto
async function removeProject() {
    text = "Stai per eliminare completamente il progetto...\nConfermi?";
    if (confirm(text) == true) {
        id = proj.ID;
        res = await deleteData(BACKEND + '/project-manager/' + id);
        if (res.ok) {
            window.location = "homepage.html";
        }
    }
}




//funzione per applicare le modifiche apportate al progetto dove controllo la validita' delle modifiche e notifico la presenza di errori
let toSend={};
async function applySettings(userToAdd,userToRemove){
    settingProjName=document.getElementById("proj_name");
    settingProjDesc=document.getElementById("proj_desc");
    checkedBg=document.querySelector('input[name="options"]:checked');
    Object.keys(toSend).forEach(key=>{
        delete toSend[key];
    });
    console.log("userToAdd;UserToRemove;roleToAdd")
    console.log(userToAdd,userToRemove,roleToAdd);
    
    if(settingProjName.value!=proj.name && settingProjName.value!=""){toSend.name=settingProjName.value}
    if(settingProjDesc.value!=proj.description && settingProjDesc.value!=""){toSend.description=settingProjDesc.value}
    if(checkedBg.value!=proj.color){toSend.color= checkedBg.value}
    if(userToAdd.length>0){toSend.add_user=userToAdd}
    if(userToRemove.length>0){toSend.remove_user=userToRemove}
    if(Object.keys(roleToAdd).length>0){toSend.update_role=roleToAdd}
//aggiungere ruoli da inviare al backend
    
    if(Object.keys(toSend).length>0){
        console.log(toSend);
        let response="";

        response= await requestProjectUpdate(toSend);

        if (response.ok) {
            set_bg(checkedBg.value);
            mod = bootstrap.Modal.getInstance(document.getElementById("project_settings"));
            mod.hide();
            // location.reload();
        }else if(!response.ok){
            alert("C'è stato un problema alcune modifiche al progetto potrebbero non essere state effettuate...")
            mod = bootstrap.Modal.getInstance(document.getElementById("project_settings"));
            mod.hide();
        }
    }else{
        mod = bootstrap.Modal.getInstance(document.getElementById("project_settings"));
        mod.hide();
    }
    
    

}



/*****************************************************************************************************
 * ACTIVITY PROJECT DELETE MANAGEMENT
*/
function notifyProjectDelete( act ){
    alert(act.user.name + " ha eliminato questo progetto!");
    window.location = "homepage.html";
}


/*****************************************************************************************************
 * ACTIVITY USER KICKED MANAGEMENT
*/

function notifyUserKicked( act ){
    let removedUsers = act.old_users;
    if(removedUsers.some(utente => utente.email == current_user.email )){
        alert(act.user.name + " ti ha cacciato dal progetto");
        window.location = "homepage.html";
    }

}

function notifyUserQuit( act ) {
    alert( "Sei uscito dal progetto" );
    window.location = "homepage.html";
}




/*****************************************************************************************************
 * ACTIVITY PANNEL MANAGEMENT
*/

function prependActivityCard(act) {
    let actCard;

    if (!(act instanceof ActivityCard))
        actCard = new ActivityCard(act);

    let container = document.getElementById("act_container");
    let method = container.prepend;

    if (!container.childElementCount)
        method = container.appendChild;

    method.call(container, actCard);

    return actCard;
}

function popActivityCard() {
    let container = document.getElementById("act_container");
    let act = container.children[container.childElementCount - 1];

    if (act)
        act.remove();

    return act;
}


/*****************************************************************************************************
 * UTILITY BACKEND REQUEST
*/

async function requestTodoUpdate(model, fields) {
    let task = model.task;
    let url = new URL(BACKEND);
    url.pathname = "/project-manager/" + proj.ID;
    url.pathname += "/task/" + task.ID;
    url.pathname += "/todo/" + model.ID;

    return await postData( url.href, fields ) ;
}
async function requestTaskUpdate(model, fields) {
    let task = model.task;
    let url = new URL( BACKEND );
    url.pathname = "/project-manager/" + proj.ID;
    url.pathname += "/task/" + task.ID;

    return await postData(url.href, fields);
}
async function requestProjectUpdate( fields ) {
    let url = new URL( BACKEND );
    url.pathname = "/project-manager/" + proj.ID;

    return await postData(url.href, fields);
}


/*****************************************************************************************************
 * NOTIFICATION LISTENERS
*/

async function init_notification_service(){
    if ( NServ && NServ.readyState == WebSocket.OPEN )
        await NServ.close();
    
    
    NServ = new NotificationService({
        url: BACKEND,
        pid: proj.ID,
    });

    NServ.on('*', (act) => {
        console.log("ACTIVITY", act)
        if (act instanceof ErrorEvent)
            return;
        if (act.project && (act.project.ID !== proj.ID))
            return;

        proj.activities.unshift(act);

        prependActivityCard( act );
        if ( Object.keys( proj.activities ).length > 5 )
            popActivityCard();
        
    } )

    

    NServ.on( Activity.USER_UPDATE, ( act ) => {
        Object.assign( proj.users[ act.user.email ], act.user );

        if ( act.user.email != current_user.email )
            return;
        
        let upUser = { ...act.user };
        current_user = upUser;
        localStorage.setItem('user_data', JSON.stringify(upUser));
    } )

/*
    PROJECT_QUIT
*/
    NServ.on( Activity.PROJECT_CREATE, (act) => {
        sidebar.addProj( act.project );
    } )

    NServ.on( Activity.PROJECT_UPDATE, (act) => {
        console.log("questa e' la proj Update",act);
        if ( act.project.ID === proj.ID ){
            Object.assign( proj, act.updates );
            proj.elem.modifyProj();
            set_bg( proj );
            if(act.updates["update_role"]){
                for(let key in act.updates["update_role"]){
                    proj.users[key].role=act.updates["update_role"][key];
                }
            }
        }
        
        sidebar.addProj( act.project );
    } )


    NServ.on( Activity.PROJECT_ADD_USER, (act) => {

        if ( act.new_users.some( (user) => user.email === current_user.email ) )
            sidebar.addProj( act.project );
        
        if ( act.project.ID !== proj.ID )
            return;

        for ( let user of act.new_users )
            proj.users[user.email] = { ...user };
    } )

    NServ.on( Activity.PROJECT_REMOVE_USER, (act) => {

        let rem_user = act.old_users;
        let rem_email = rem_user.map( (user) => user.email );

        if ( rem_email.includes( current_user.email ) ) {
            sidebar.removeProj( act.project );
            if ( act.project.ID != proj.ID )
                return;
        }

        for ( let user of rem_user )
            delete proj.users[user.email];

        for ( let todo of Object.values(proj.todos) ){
            todo.assigned_to = todo.assigned_to.filter( (em) => !rem_email.includes(em) )

            todo.todo_row.update_info();
            todo.todo_card.update_info();
        }

        if ( rem_email.includes( current_user.email ) )
            notifyUserKicked(act);

    } )

    NServ.on( Activity.PROJECT_QUIT, ( act ) => {

        let rem_user = act.old_users;
        let rem_email = rem_user.map( (user) => user.email );

        if ( rem_email.includes( current_user.email ) ) {
            sidebar.removeProj( act.project );
            if ( act.project.ID != proj.ID )
                return;
        }


        for ( let user of rem_user )
            delete proj.users[user.email];

        for ( let todo of Object.values(proj.todos) ){
            todo.assigned_to = todo.assigned_to.filter( (em) => !rem_email.includes(em) )

            todo.todo_row.update_info();
            todo.todo_card.update_info();
        }

        if ( rem_email.includes( current_user.email ) )
            notifyUserQuit(act);


    } )

    NServ.on( Activity.PROJECT_DELETE, (act) => {

        if ( act.project.ID === proj.ID ) {
            notifyProjectDelete( act );
            delete proj;
        }

        sidebar.removeProj( act.project );

    } )
    



    /*
     *  TASK Listeners
    */
    NServ.on(Activity.TASK_CREATE, (act) => {
        if (act.project.ID !== proj.ID)
            return;
        let ntask = {
            ...act.task,
            todos: [],
        };
        proj.tasks[ntask.ID] = ntask;
        proj_tasks.push(ntask);
        push_task(ntask);
    })


    NServ.on(Activity.TASK_UPDATE, (act) => {
        if (act.project.ID !== proj.ID)
            return;
        let task = proj.tasks[act.task.ID];
        Object.assign(task, act.updates);
        task.elem.update_info();
    })

    NServ.on(Activity.TASK_DELETE, (act) => {
        if (act.project.ID !== proj.ID)
            return;
        let task = proj.tasks[act.task.ID];

        delete proj.tasks[task.ID];
        task.elem.remove();
        for (let todo of Object.values(task.todos)) {
            if (todo.completed > 0)
                proj.completed_todos -= 1;

            //todo.todo_card.update_info();
            todo.todo_card.remove();
            //place_cards();
            delete proj.todos[todo.ID];
            delete todo.task;
        }

        proj.elem.modifyProj();
    })

    /*
     *  TODO Listeners
    */

    NServ.on(Activity.TODO_CREATE, (act) => {
        if (act.project.ID !== proj.ID)
            return;
        let todo = act.todo;
        let task = proj.tasks[act.task.ID];

        let ntodo = {
            ...todo,
            task: task,
            assigned_to: act.todo.assigned_to.map((u) => u.email),
        }

        task.todos[ntodo.ID] = ntodo;
        proj.todos[ntodo.ID] = ntodo;
        proj_todos.push(ntodo);

        task.elem.add_todo(ntodo);
        push_task(task);
        proj.elem.modifyProj();
        place_cards();
        handle_tooltips();

    })

    NServ.on(Activity.TODO_COMPLETED, (act) => {
        if (act.project.ID !== proj.ID)
            return;
        let todo = proj.todos[act.todo.ID];
        Object.assign(todo, act.updates);

        todo.todo_row.update_info();
        todo.todo_card.update_info();
        push_task(todo.task);
        proj.completed_todos += 1;
        proj.elem.modifyProj();
        place_cards();
    })

    NServ.on(Activity.TODO_UPDATE, (act) => {
        if (act.project.ID !== proj.ID)
            return;
        let todo = proj.todos[act.todo.ID];
        Object.assign(todo, act.updates);


        
        if (act.updates.completed < 1) {
            proj.completed_todos -= 1;
            proj.elem.modifyProj(); 
            
        }
        todo.todo_row.update_info();
        todo.todo_card.update_info();
        push_task(todo.task);
        todo.todo_row.update_info();
        place_cards();
        handle_tooltips();
    })


    NServ.on( Activity.TODO_ASSIGN_USER, (act) => {
        if ( act.project.ID !== proj.ID )
            return;
        
        let todo = proj.todos[act.todo.ID];

        for ( let user of act.new_users )
            todo.assigned_to.push( user.email);

        todo.todo_row.update_info();
        todo.todo_card.update_info();
        handle_tooltips();
        place_cards();
    } )

    NServ.on( Activity.TODO_UNASSIGN_USER, (act) => {
        if ( act.project.ID !== proj.ID )
            return;
        
        let todo = proj.todos[act.todo.ID];

        for ( let user of act.old_users )
            todo.assigned_to.splice( todo.assigned_to.indexOf(user.email), 1 );

        todo.todo_row.update_info();
        todo.todo_card.update_info();
        handle_tooltips();
        place_cards();
    } )

    NServ.on( Activity.TODO_DELETE, (act) => {
        if ( act.project.ID !== proj.ID )
            return;

        let todo = proj.todos[act.todo.ID];

        delete proj.todos[todo.ID];
        delete todo.task.todos[todo.ID];

        if ( todo.completed > 0 )
            proj.completed_todos -= 1;

        todo.todo_row.remove();
        push_task(todo.task);
        place_cards();
    } )
}
