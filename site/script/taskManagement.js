
let newTodoBtn=document.getElementById("newTodoBtn");
const newTodoNode = newTodoBtn.parentNode;
newTodoBtn.onclick=function(){TMtodoCreateSection("create")};
let todoDiv=document.getElementById("todoDiv");

let idTask="";
let todoRemoveList={};
let assigned=[];
let removed=[];

//funzione per inizializzare la gestione della task
function loadTask(taskid){
    TMclearForm('taskManagementForm');
    
    idTask=taskid;
    task=proj.tasks[taskid];

    for(let todo of Object.values(task.todos)){

        todoList[todo.ID]={};
        todoList[todo.ID].nome=todo.name;
        todoList[todo.ID].desc=todo.description;
        todoList[todo.ID].scadenza=todo.expiration_date;
        todoList[todo.ID].utenti=Array.from(todo.assigned_to);
        todoList[todo.ID].completa=todo.completed;
        todoList[todo.ID].status="nochange";
        todoList[todo.ID].update={};
        //status e update sono utilizzati per riconoscere le todo modificate e le rispettive modifiche apportate da comunicare al backend
    }
    document.getElementById("TMName").value=task.name;
    document.getElementById("TMDesc").value=task.description;
    generaTodo(todoDiv);
    
    assignCancel=document.getElementById("assignCancel");
    assignCancel.setAttribute("href","#manageTask");    
    
    assignSave=document.getElementById("assignSave");
    assignSave.setAttribute("onclick","TMsaveAssignment();");

}

//funzione per generare nella schermata tutte le todo contenute nella task (e il loro aggiornamento durante la modifica)
function generaTodo(todoSection) {
    todoSection.innerHTML = "";
    for (let todoID in todoList) {
        
        let todoToShow={};
        if (("name" in todoList[todoID].update) && (todoList[todoID].nome != todoList[todoID].update.name)) {
            todoToShow.name = todoList[todoID].update.name;
        } else {
            todoToShow.name = todoList[todoID].nome;
        }

        if (("description" in todoList[todoID].update) && (todoList[todoID].desc != todoList[todoID].update.description)) {
            todoToShow.description = todoList[todoID].update.description;
        } else {
            todoToShow.description = todoList[todoID].desc;
        }

        if (("expiration_date" in todoList[todoID].update) && (todoList[todoID].scadenza != todoList[todoID].update.expiration_date)) {
            todoToShow.expiration_date = todoList[todoID].update.expiration_date;
        } else {
            todoToShow.expiration_date = todoList[todoID].scadenza;
        }

        if (("completed" in todoList[todoID].update) && (todoList[todoID].completa != todoList[todoID].update.completed)) {
            todoToShow.completed = todoList[todoID].update.completed;
        } else {
            todoToShow.completed = todoList[todoID].completa;
        }

        if ("assign_user" in todoList[todoID].update) {
            
            todoToShow.users = Array.from(todoList[todoID].utenti);
            todoToShow.users.push(...todoList[todoID].update.assign_user);

            if ("unassign_user" in todoList[todoID].update) {

                todoToShow.users.push(...todoToShow.users.filter(utente => {
                    return !todoList[todoID].update.unassign_user.includes(utente);
                }));

            }


        } else if ("unassign_user" in todoList[todoID].update) {
            
            todoToShow.users=[];
            todoToShow.users.push(...todoList[todoID].utenti.filter(utente => {
                return !todoList[todoID].update.unassign_user.includes(utente);
            }));

        } else {
            
            todoToShow.users = Array.from(todoList[todoID].utenti);
        }

    

        
        let to_do = document.createElement("div");
        to_do.className = "container d-flex align-items-center";
        let to_do_name = document.createElement("div");
        let to_do_btn = document.createElement("div");
        todoSection.appendChild(to_do);
        if (todoToShow.completed) {
            to_do_btn.className = "col-1 p-1 bi bi-x-circle btn bg-none text-danger";
            to_do_btn.setAttribute("onclick", "updateTodo(" + todoID + ",0);");
            to_do.appendChild(to_do_btn);
            to_do_name.className = "p text-decoration-line-through";
            to_do_name.setAttribute("data-bs-toggle", "tooltip");
            to_do_name.setAttribute("data-bs-title", todoToShow.description);
            to_do_name.innerHTML = todoToShow.name;
            to_do.appendChild(to_do_name);
        } else {
            to_do_btn.className = "col-1 p-1 bi bi-check-lg btn bg-none text-success";
            to_do_btn.setAttribute("onclick", "updateTodo(" + todoID + ",1);");
            to_do.appendChild(to_do_btn);
            /////
            to_do_name.className = "p";
            to_do_name.innerHTML = todoToShow.name;
            to_do_name.setAttribute("data-bs-toggle", "tooltip");
            to_do_name.setAttribute("data-bs-title", todoToShow.description);
            to_do.appendChild(to_do_name);
            if (todoToShow.expiration_date != null && todoToShow.expiration_date != "") {
                let to_do_exp = document.createElement("div");
                to_do_exp.className = "bi bi-alarm text-warning mx-2";
                to_do_exp.setAttribute("data-bs-toggle", "tooltip");
                to_do_exp.setAttribute("data-bs-title", handle_date(todoToShow.expiration_date));
                to_do.appendChild(to_do_exp);

            }
            if (todoToShow.users.length != 0) {
                var responsabili = "";
                for (let k of todoToShow.users) {
                    user = proj.users[k];
                    string = user.name + " " + user.surname + "</br>";
                    responsabili += string;
                }
                let to_do_user = document.createElement("div");
                to_do_user.className = "bi bi-person mx-2";
                to_do_user.setAttribute("data-bs-toggle", "tooltip");
                to_do_user.setAttribute("data-bs-html", true);
                to_do_user.setAttribute("data-bs-title", responsabili);
                to_do.appendChild(to_do_user);
            }
        }
        const editTodo = document.createElement("div");
        editTodo.className = "col-auto btn bi bi-pencil p-1 ms-2";
        editTodo.style.color = "green";
        editTodo.setAttribute("onclick", ``)
        editTodo.addEventListener("click", function () {
            if (editActive) { }
            else {
                to_do.classList.remove("d-flex");
                to_do.setAttribute("hidden", "true");
                
                TMtodoCreateSection("edit", to_do, todoID, todoToShow.name, todoToShow.description, todoToShow.expiration_date, todoToShow.users, todoToShow.completed);
            }

        })
        to_do.appendChild(editTodo);

        const removeTodo = document.createElement("div");
        removeTodo.className = "col-auto btn bi bi-trash3 p-1";
        removeTodo.style.color = "red";
        removeTodo.onclick = function () {
            if (editActive) { }
            else {
                to_do.parentNode.removeChild(to_do);
                if(todoList[todoID].status=="new"){
                    delete todoList[todoID];
                }else{
                    todoRemoveList[todoID] = todoList[todoID];
                    delete todoList[todoID];
                }
                
            }
        }
        to_do.appendChild(removeTodo);
    }
    const tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltip"]')
    const tooltipList = [...tooltipTriggerList].map(tooltipTriggerEl => new bootstrap.Tooltip(tooltipTriggerEl))
}


//funzione per aggiornare il completamento di una todo
function updateTodo(todo,stato){
    if(stato==todoList[todo].completa){
        delete todoList[todo].update.completed;
    }else{
        todoList[todo].update.completed=stato;
        if(todoList[todo].status=="nochange"){todoList[todo].status="edited";}
        else if(todoList[todo].status=="new"){todoList[todo].status="new";}
    }
    generaTodo(todoDiv);
}


//funzione che si occupa di mostrare gradualmente la creazione/modifica delle todo(ed eventuale correzione in fase di creazione/modifica)
function TMtodoCreateSection(uses="",element="",todoID,todoname="",tododesc="",tododate="",users,todocompleted=0){
    removeAlertOf(document.getElementById("TMAlertPlaceholder"));
    
    if(uses=="edit"){
        
    }
    
    editActive=true;
    const moduleBorder = document.createElement("div");
    moduleBorder.className = "module-border-wrap rounded-2";

    const todoCreateForm = document.createElement("div");
    todoCreateForm.className = "container rounded-2 p-1 bg-white";
    moduleBorder.appendChild(todoCreateForm);

    //sezione nome
    const nameDiv = document.createElement("div");
    nameDiv.className = "form-floating mb-2";
    todoCreateForm.appendChild(nameDiv);

    const inputName= document.createElement("input");
    inputName.setAttribute("type","name");
    inputName.setAttribute("id","todoName");
    inputName.setAttribute("placeholder","TodoName");
    inputName.value=todoname;
    inputName.className = "form-control";
    nameDiv.appendChild(inputName);

    const labelName = document.createElement("label");
    labelName.setAttribute("for","todoName");
    labelName.innerHTML="Dai un nome alla tua Todo";
    nameDiv.appendChild(labelName);


    //sezione Descrizione
    const descDiv = document.createElement("div");
    descDiv.className = "form-floating mb-2";
    todoCreateForm.appendChild(descDiv);

    const inputDesc= document.createElement("input");
    inputDesc.setAttribute("type","description");
    inputDesc.setAttribute("id","todoDesc");
    inputDesc.setAttribute("placeholder","TodoDesc");
    inputDesc.value=tododesc;
    inputDesc.className = "form-control";
    descDiv.appendChild(inputDesc);

    const labelDesc = document.createElement("label");
    labelDesc.setAttribute("for","todoDesc");
    labelDesc.innerHTML="Inserisci una descrizione";
    descDiv.appendChild(labelDesc);

    //sezione data
    const dateDiv = document.createElement("div");
    dateDiv.className = "form-floating mb-2";
    todoCreateForm.appendChild(dateDiv);

    const inputDate= document.createElement("input");
    inputDate.setAttribute("type","date");
    inputDate.value=tododate;    
    inputDate.setAttribute("id","todoDate");
    inputDate.setAttribute("placeholder","todoDate");
    today = new Date();
    dd = today.getDate();
    mm = today.getMonth() + 1; //January is 0!
    yyyy = today.getFullYear();

    if (dd < 10) {
        dd = '0' + dd;
    }

    if (mm < 10) {
        mm = '0' + mm;
    }

    today = yyyy + '-' + mm + '-' + dd;
    //impongo all'utente l'utilizzo del calendario per evitare inserimento di date non consentite
    inputDate.setAttribute("min",today);
    inputDate.setAttribute("onkeydown","return false");
    inputDate.setAttribute("onclick","this.showPicker()");



    inputDate.className = "form-control textbox-n";
    dateDiv.appendChild(inputDate);

    const labelDate = document.createElement("label");
    labelDate.setAttribute("for","todoDate");
    labelDate.innerHTML="Scadenza";
    dateDiv.appendChild(labelDate);

    //inserisco la lista degli utenti se assegnati
    const userSectionDiv=document.createElement("div");
    userSectionDiv.id="Userlist";
    if(uses=="edit"){
        showUsers(userSectionDiv,users);
    }
    
    todoCreateForm.appendChild(userSectionDiv);
    
    //sezione assegna utenti
    const addUserDiv= document.createElement("div");
    addUserDiv.className="row g-1";
    todoCreateForm.appendChild(addUserDiv);

    const addUserBtn= document.createElement("div");
    addUserBtn.className= "col-auto btn bi bi-person-plus-fill";
    addUserBtn.setAttribute("style","font-size: 1.7em;");
    addUserBtn.setAttribute("data-bs-toggle","modal");
    addUserBtn.setAttribute("href","#assignModal");
    if(uses=="edit"){
        selectedUser=users;
    } else {
        selectedUser = [];
        assigned = [];
        removed = [];
    }
    addUserBtn.setAttribute("onclick","initializeAssignModal(selectedUser)");
    addUserDiv.appendChild(addUserBtn);

    const adduserTxt = document.createElement("div");
    adduserTxt.className="col-auto flex align-self-center addusertext";
    adduserTxt.innerHTML="Gestisci assegnazione utenti";
    addUserDiv.appendChild(adduserTxt);

    //sezione bottoni
    const todoBtnDiv = document.createElement("div");
    todoBtnDiv.className= "row flex justify-content-center";
    todoCreateForm.appendChild(todoBtnDiv);

    const cancelBtn = document.createElement("div");
    cancelBtn.className="col-auto mx-1 btn btn-danger";
    cancelBtn.innerHTML="Annulla";
    todoBtnDiv.appendChild(cancelBtn);

    const confirmBtn= document.createElement("div");
    confirmBtn.className="col-auto mx-1 btn btn-success";
    if(uses=="edit"){
        confirmBtn.innerHTML="Salva";
    }else{
        confirmBtn.innerHTML="Crea Todo";
    }
    
    todoBtnDiv.appendChild(confirmBtn);

    if(uses=="edit"){//se sono in modalita' edit posiziono il blocco di modifica esattamente dove si trova la todo da modificare
        element.insertAdjacentElement("afterend",moduleBorder);
    }else{//se sono in modalita create posiziono il blocco di creazione alla fine della lista delle todo
        newTodoNode.insertAdjacentElement( "beforebegin", moduleBorder );
    }
    newTodoNode.setAttribute("hidden","true");


    //click listener per l'annullamento della modifica/creazione
    cancelBtn.onclick=function(){
        if(uses=="edit"){
            element.removeAttribute("hidden");
            element.classList.add("d-flex");
        }
        else{
            selectedUser=[];
            assigned=[];
            removed=[];
        }
        moduleBorder.parentNode.removeChild(moduleBorder);
        newTodoNode.removeAttribute("hidden");
        removeAlertOf(document.getElementById('TMAlertPlaceholder'));
        editActive=false;
    };

    //click listener per la conferma di modifica/creazione
    confirmBtn.onclick=function(){
        if(inputName.value==""||inputDesc.value==""){
            print_alert(document.getElementById("TMAlertPlaceholder"),"Perfavore inserisci un nome e una descrizione alla tua todo");
        }else{
            moduleBorder.parentNode.removeChild(moduleBorder);
            if(uses=="edit"){//se sono in modalita' modifica
                actualTodoStatus=todoList[todoID].status; 
                exist=0;
                for(key in todoList){
                    if(todoList[key].nome==inputName.value){ exist++;}
                }
                if(exist>1){//controllo se gia esiste una todo con lo stesso nome 
                    //in caso positivo notifico l'utente e annullo l'operazione ripristinando la todo a prima delle modifiche
                    print_alert(document.getElementById("TMAlertPlaceholder"),"Non puoi creare 2 todo con lo stesso nome");
                    
                    if(actualTodoStatus=="nochange"){todoList[todoID].status="nochange";}
                    else if(actualTodoStatus=="new"){todoList[todoID].status="new";}
                    generaTodo(todoDiv);
                    
                }else{//in caso di esito negativo, sostituisco la todo da modificare con quella nuova
                    

                    if (actualTodoStatus == "new") {
                        todoList[todoID].nome = inputName.value;
                        todoList[todoID].desc = inputDesc.value;
                        todoList[todoID].scadenza = inputDate.value;
                        todoList[todoID].utenti = selectedUser;
                        todoList[todoID].completa = todocompleted;
                        todoList[todoID].status = "new";
                        todoList[todoID].update = {};
                    }
                    else{
                        todoList[todoID].status="edited";
                        
                        //se in selectedUser ci sono utenti non presenti in todoList[todoid].utenti li inserisco in update assign_user
                        if(selectedUser.filter(utente=>{ return !todoList[todoID].utenti.includes(utente);}).length!=0){
                            todoList[todoID].update.assign_user=[];
                            todoList[todoID].update.assign_user.push(...selectedUser.filter(utente=>{ return !todoList[todoID].utenti.includes(utente);}));
                        }

                        //se in todoList[todoid].utenti sono presenti utenti assenti in selectedUser, li inserisco in update unassign_user
                        if(todoList[todoID].utenti.filter(utente=>{return !selectedUser.includes(utente);}).length!=0){
                            todoList[todoID].update.unassign_user=[];
                            todoList[todoID].update.unassign_user.push(...todoList[todoID].utenti.filter(utente=>{return !selectedUser.includes(utente);}));
                        }

                        if(inputName.value!= todoList[todoID].nome){
                            todoList[todoID].update.name=inputName.value;
                        }
                        if(inputDesc.value!= todoList[todoID].desc){
                            todoList[todoID].update.description=inputDesc.value;
                        }
                        if(inputDate.value!="" && inputDate.value!= todoList[todoID].scadenza){
                            todoList[todoID].update.expiration_date=inputDate.value;
                        }
                 
                        

                    }


                    
                    generaTodo(todoDiv);
                    
                }   
            }else{//se sono in modalita' creazione
                exist=false;
                for(key in todoList){
                    if(todoList[key].nome==inputName.value){ exist=true;}
                }
                if(exist){//verifico se gia esiste una todo con lo stesso nome
                    //in caso positivo notifico l'utente e non creo la todo
                    print_alert(document.getElementById("TMAlertPlaceholder"),"Non puoi creare 2 todo con lo stesso nome");
                    
                }else{//in caso negativo creo la todo
                    todoList[inputName.value]={};
                    todoList[inputName.value].nome=inputName.value;
                    todoList[inputName.value].desc=inputDesc.value;
                    todoList[inputName.value].scadenza=inputDate.value;  
                    todoList[inputName.value].utenti=selectedUser;   
                    todoList[inputName.value].completa=todocompleted;
                    todoList[inputName.value].status="new";
                    todoList[inputName.value].update={};  
                    generaTodo(todoDiv);
                    
                } 
            }
            newTodoNode.removeAttribute("hidden");
            editActive=false;
            
        }
        
    };
}


//salvo le modifiche di gestione assegnazione utenti
async function TMsaveAssignment(){
    mod=bootstrap.Modal.getInstance(document.getElementById("assignModal"));
    selectedUser=[];
    assigned=[];
    removed=[];
    checkedList = document.querySelector('.multiselect-items.checked');
    checkedItems = checkedList.querySelectorAll('.multiselect-item');
    checkedItems.forEach(item =>{
        item=item.querySelector('div');
        selectedUser.push(item.id);
    })

    
    mod.hide();
    mod=bootstrap.Modal.getInstance(document.getElementById("manageTask"));
    mod.show();
    showUsers(document.getElementById("Userlist"),selectedUser);
    

}

//funzione per pulire il modal al completamento delle modifiche
function TMclearForm(id){
    form=document.getElementById(id);
    form.reset();
    if(form.querySelector(".module-border-wrap")){form.removeChild(form.querySelector(".module-border-wrap"))}
    document.getElementById("todoDiv").innerHTML="";
    todoList ={};
    selectedUser=[];
    idTask="";
    newTodoNode.removeAttribute("hidden");
}

//funzione per l'eliminazione delle task
async function removeTask(){
    text="Stai per eliminare completamente la Task dal progetto...\nConfermi?";
    if(confirm(text)==true){
        id = location.hash.replace("#", "");
        res=await deleteData(BACKEND + '/project-manager/' + id + '/task/'+ idTask);
        if(res.ok){
            mod=bootstrap.Modal.getInstance(document.getElementById("manageTask"));
            mod.hide();
            request();
        }
    }
}


//funzione per la controllo/comunicazione al backend delle modifiche apportate 
async function TMCreate(){
    
    form=document.getElementById("taskManagementForm");
    mod=bootstrap.Modal.getInstance(document.getElementById("manageTask"));
    if(document.getElementById("TMName").value=='' || document.getElementById("TMDesc").value==''){
        print_alert(document.getElementById("TMAlertPlaceholder"), "Perfavore assegna alla task sia nome che descrizione");
    }else if(proj_tasks.filter(element => element.name == document.getElementById("TMName").value && element.ID!=idTask).length > 0 ){
        
        print_alert(document.getElementById("TMAlertPlaceholder"), "La task "+document.getElementById("TMName").value+" è già esistente!");
    } else{
        id = location.hash.replace("#", "");//proj.ID
        if (idTask != "") {
            task=proj_tasks.filter(element => element.ID==idTask);
            task=task[0];
            if(task.name!=document.getElementById("TMName").value){
                if(task.description!=document.getElementById("TMDesc").value){
                    res = await postData(BACKEND + '/project-manager/' + id + '/task/'+ idTask, { name: document.getElementById("TMName").value, description: document.getElementById("TMDesc").value });
                }else{
                    res = await postData(BACKEND + '/project-manager/' + id + '/task/'+ idTask, { name: document.getElementById("TMName").value});
                }
            }
            else if(task.description!=document.getElementById("TMDesc").value){
                
                res = await postData(BACKEND + '/project-manager/' + id + '/task/'+ idTask, { description: document.getElementById("TMDesc").value });
            }
            if (res.ok || undefined ) {
                task = res.data[0];
                todoErrate=[];
                errori=false;
                for (let todoID in todoList) {
                    
                    if(todoList[todoID].status=="new"){
                        res = await putData(BACKEND + '/project-manager/' + id + '/task/' + idTask + '/todo', { name: todoList[todoID].nome, description: todoList[todoID].desc, expiration_date: todoList[todoID].scadenza, assigned_to: todoList[todoID].utenti, completed: todoList[todoID].completa});
                    }
                    else if(todoList[todoID].status=="edited"){
                        res = await requestTodoUpdate(proj.todos[todoID], todoList[todoID].update);
                    }
                    if(!res.ok){
                        todoErrate.push(todoList[todoID].nome);
                        
                        errori=true;
                    }
                }

                for(todoID in todoRemoveList){
                    res= await deleteData(BACKEND + '/project-manager/' + id + '/task/' + idTask + '/todo/'+todoID);
                }


                    TMclearForm("taskManagementForm");
                    mod.hide();
                if(errori) {
                    alert("C'è stato un problema e le modifiche effettuate alle seguenti todo non sono state caricate: "+todoErrate);
                }
            }
        }

    }
}