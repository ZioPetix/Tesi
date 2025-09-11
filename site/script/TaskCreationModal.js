let addTodoBtn=document.getElementById("addTodoBtn");
const addTodoNode = addTodoBtn.parentNode;
var editActive=false;
addTodoBtn.onclick=function(){TodoCreateSection("create")};

let todoList ={};
let selectedUser=[];

//funzione per generare all'interno del modal, la todo appena creata (ma ancora non salvata) 
function newTodo(toAddName=""){
    
    const todoDiv=document.createElement("div");
    todoDiv.setAttribute("class","row g-0 px-3 todo");
    todoDiv.setAttribute("id",toAddName);
    
    const nameDiv=document.createElement("div");
    nameDiv.className="col-auto align-self-center";
    todoDiv.appendChild(nameDiv);

    const nametodo=document.createElement("div");
    nametodo.innerHTML=toAddName;
    nameDiv.appendChild(nametodo);

    const editTodo = document.createElement("div");
    editTodo.className="col-auto btn bi bi-pencil p-1 ms-2";
    editTodo.style.color="green";
    editTodo.onclick=function(){
        if (editActive) { }
        else {
            todoDiv.setAttribute("hidden", "true");
            TodoCreateSection("edit", todoDiv, todoList[toAddName].nome, todoList[toAddName].descrizione, todoList[toAddName].data, todoList[toAddName].utenti);
        }
        
    }
    todoDiv.appendChild(editTodo);

    const removeTodo = document.createElement("div");
    removeTodo.className="col-auto btn bi bi-trash3 p-1";
    removeTodo.style.color="red";
    removeTodo.onclick=function(){
        if (editActive) { }
        else {
            todoDiv.parentNode.removeChild(todoDiv);
            delete todoList[toAddName];
        }
    }
    todoDiv.appendChild(removeTodo);


    return todoDiv;
}

//funzione che si occupa di mostrare gradualmente la creazione delle todo(ed eventuale correzione in fase di creazione)
function TodoCreateSection(uses="",element="",todoname="",tododesc="",tododate="",users){
    removeAlertOf(document.getElementById("TCAlertPlaceholder"));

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
    inputDate.setAttribute("min",today);
    inputDate.setAttribute("onkeydown","return false");
    inputDate.setAttribute("onclick","this.showPicker()");



    inputDate.className = "form-control textbox-n";
    dateDiv.appendChild(inputDate);

    const labelDate = document.createElement("label");
    labelDate.setAttribute("for","todoDate");
    labelDate.innerHTML="Scadenza";
    dateDiv.appendChild(labelDate);

    //imposto i tasti del modal dell'assegnazione per l'uso di queste funzioni
    assignCancel=document.getElementById("assignCancel");
    assignCancel.setAttribute("href","#taskCreation");    
    
    assignSave=document.getElementById("assignSave");
    assignSave.setAttribute("onclick","saveAssignment();");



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
    }else{selectedUser=[];}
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
        addTodoNode.insertAdjacentElement( "beforebegin", moduleBorder );
    }
    addTodoNode.setAttribute("hidden","true");


    //click listener per l'annullamento della modifica/creazione
    cancelBtn.onclick=function(){
        if(uses=="edit"){
            element.removeAttribute("hidden");
        }
        else{selectedUser=[];}
        addTodoNode.parentNode.removeChild(moduleBorder);
        addTodoNode.removeAttribute("hidden");
        removeAlertOf(document.getElementById('TCAlertPlaceholder'));
        editActive=false;
    };

    //click listener per la conferma di modifica/creazione
    confirmBtn.onclick=function(){
        if(inputName.value==""||inputDesc.value==""){
            print_alert(document.getElementById("TCAlertPlaceholder"),"Perfavore inserisci un nome e una descrizione alla tua todo");
        }else{
            addTodoNode.parentNode.removeChild(moduleBorder);
            if(uses=="edit"){//se sono in modalita' modifica
                delete todoList[todoname];
                if(inputName.value in todoList){//controllo se gia esiste una todo con lo stesso nome 
                    //in caso positivo notifico l'utente e annullo l'operazione ripristinando la todo a prima delle modifiche
                    print_alert(document.getElementById("TCAlertPlaceholder"),"Non puoi creare 2 todo con lo stesso nome");
                    
                    element.nextSibling.insertAdjacentElement("beforebegin",newTodo(todoname));
                    element.parentNode.removeChild(element);
                    todoList[todoname]={};
                    todoList[todoname].nome=todoname;
                    todoList[todoname].descrizione=tododesc;
                    todoList[todoname].data=tododate;
                    todoList[todoname].utenti=users; 
                }else{//in caso di esito negativo, sostituisco la todo da modificare con quella nuova
                    element.nextSibling.insertAdjacentElement("beforebegin",newTodo(inputName.value));
                    element.parentNode.removeChild(element);
                    todoList[inputName.value]={};
                    todoList[inputName.value].nome=inputName.value;
                    todoList[inputName.value].descrizione=inputDesc.value;
                    todoList[inputName.value].data=inputDate.value;
                    todoList[inputName.value].utenti=selectedUser; 
                }   
            }else{//se sono in modalita' creazione
    
                if(inputName.value in todoList){//verifico se gia esiste una todo con lo stesso nome
                    //in caso positivo notifico l'utente e non creo la todo
                    print_alert(document.getElementById("TCAlertPlaceholder"),"Non puoi creare 2 todo con lo stesso nome");
                    
                }else{//in caso negativo creo la todo
                    todoList[inputName.value]={};
                    todoList[inputName.value].nome=inputName.value;
                    todoList[inputName.value].descrizione=inputDesc.value;
                    todoList[inputName.value].data=inputDate.value;  
                    todoList[inputName.value].utenti=selectedUser;           
                    
                    addTodoNode.insertAdjacentElement("beforebegin",newTodo(inputName.value));
                } 
            }
            addTodoNode.removeAttribute("hidden");
            editActive=false;
        }
        
    };
}

//funzione per mostrare gli utenti assegnati alle todo nella fase di creazione/modifica
function showUsers(section,users){
    section.innerHTML="";
    if(users.length>0){
        users.forEach(email => {
            const itemDiv = document.createElement("div");
            itemDiv.className = "px-2 m-1";

            const item = document.createElement("div");
            item.className = "bi bi-person-circle";
            item.setAttribute("id", email);
            itemDiv.appendChild(item);

            const itemLabel = document.createElement("label");
            itemLabel.setAttribute("for", email);
            itemLabel.style = "margin-left: 5px";
            itemLabel.innerHTML = proj.users[email].name + " " + proj.users[email].surname;
            item.appendChild(itemLabel);

            section.appendChild(itemDiv);
        })
    }
}

//funzione per inizializzare la gestione degli utenti distinguendo, se presenti, gli utenti gia assegnati o che si possono assegnare
function initializeAssignModal(array){
    mod=document.getElementById("assignModal");
    modUncheckedUser=mod.querySelector(".multiselect-items.unchecked");
    modCheckedUser=mod.querySelector(".multiselect-items.checked");
    
    if (array.length == 0) {

        modUncheckedUser.innerHTML = "";
        modCheckedUser.innerHTML = "";

        Object.values(proj.users).forEach(utente => {
            if(utente.role!="viewer"){
                const itemDiv = document.createElement("div");
                itemDiv.className = "px-1 m-1 multiselect-item"

                const item = document.createElement("div");
                item.className = "bi bi-person-circle notActive";
                item.setAttribute("id", utente.email);
                itemDiv.appendChild(item);

                const itemLabel = document.createElement("label");
                itemLabel.setAttribute("for", utente.email);
                itemLabel.style = "margin-left: 5px";
                itemLabel.innerHTML = utente.name + " " + utente.surname;
                item.appendChild(itemLabel);

                modUncheckedUser.appendChild(itemDiv);
            }
        });
        uncheckedUpdate();
        checkedUpdate();
    }else{
        modUncheckedUser.innerHTML = "";
        modCheckedUser.innerHTML = "";
        Object.values(proj.users).forEach(utente => {
            if(utente.role!="viewer"){
                const itemDiv = document.createElement("div");
                itemDiv.className = "px-1 m-1 multiselect-item"
    
                if (array.includes(utente.email)) {
                    const item = document.createElement("div");
                    item.className = "bi bi-person-circle notActive";
                    item.setAttribute("id", utente.email);
                    itemDiv.appendChild(item);
    
                    const itemLabel = document.createElement("label");
                    itemLabel.setAttribute("for", utente.email);
                    itemLabel.style = "margin-left: 5px";
                    itemLabel.innerHTML = utente.name + " " + utente.surname;
                    item.appendChild(itemLabel);
    
                    modCheckedUser.appendChild(itemDiv);
                }
                else {
                    const item = document.createElement("div");
                    item.className = "bi bi-person-circle notActive";
                    item.setAttribute("id", utente.email);
                    itemDiv.appendChild(item);
    
                    const itemLabel = document.createElement("label");
                    itemLabel.setAttribute("for", utente.email);
                    itemLabel.style = "margin-left: 5px";
                    itemLabel.innerHTML = utente.name + " " + utente.surname;
                    item.appendChild(itemLabel);
    
                    modUncheckedUser.appendChild(itemDiv);
                }
            }
            
            
        });

        uncheckedUpdate();
        checkedUpdate();
    }
};


//funzione per il salvataggio delle assegnazioni
async function saveAssignment(){
    mod=bootstrap.Modal.getInstance(document.getElementById("assignModal"));
    selectedUser=[];
    checkedList = document.querySelector('.multiselect-items.checked');
    checkedItems = checkedList.querySelectorAll('.multiselect-item');
    checkedItems.forEach(item =>{
        item=item.querySelector('div');
        selectedUser.push(item.id);
    })

    mod.hide();
    mod=bootstrap.Modal.getInstance(document.getElementById("taskCreation"));
    mod.show();
    showUsers(document.getElementById("Userlist"),selectedUser);
}

//funzione per ripulire il form della creazione delle task
function TCclearForm(id){
    form=document.getElementById(id);
    form.reset();
    if(form.querySelector(".module-border-wrap")){form.removeChild(form.querySelector(".module-border-wrap"))}
    if(todos=form.querySelectorAll(".todo")){
        todos.forEach(element => {
            form.removeChild(element);
        });
    }
    todoList={};
    
    addTodoNode.removeAttribute("hidden");
}

//funzione per applicare la creazione della task
async function TCCreate(){
    
    form=document.getElementById("taskCreationForm");
    mod=bootstrap.Modal.getInstance(document.getElementById("taskCreation"));
    //controllo se tutto i valori inseriti sono corretti
    if(!form.querySelector(".todo")){
        print_alert(document.getElementById("TCAlertPlaceholder"), "Devi creare almeno 1 todo");
    }else if(document.getElementById("TCName").value=='' || document.getElementById("TCDesc").value==''){
        print_alert(document.getElementById("TCAlertPlaceholder"), "Perfavore assegna alla task sia nome che descrizione");
    }else if(proj_tasks.filter(element => element.name == document.getElementById("TCName").value).length > 0){
        print_alert(document.getElementById("TCAlertPlaceholder"), "La task "+document.getElementById("TCName").value+" è già esistente!");
    }else {//se e' tutto corretto proseguo con la creazione della task e le sue todo
        id = location.hash.replace("#", "");
        res=await putData(BACKEND+'/project-manager/'+id+'/task',{name: document.getElementById("TCName").value, description: document.getElementById("TCDesc").value});
        if(res.ok){
            task=res.data[0];
            todoErrate=[];
            errori=false;
            for (let todoID in todoList){
                obj=todoList[todoID];

                res=await putData(BACKEND+'/project-manager/'+id+'/task/'+task.ID+'/todo',{name:obj["nome"],description:obj["descrizione"],expiration_date:obj["data"], assigned_to:obj["utenti"]});
                if(!res.ok){
                    todoErrate.push(todolist[todoID].nome);
                    errori=true;
                }
            };
                TCclearForm("taskCreationForm");
                mod.hide();
            if(errori){
                alert("C'è stato un problema e le seguenti todo non sono state caricate: "+todoErrate);
            }
        }
               
    }
}
