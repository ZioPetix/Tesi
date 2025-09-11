//Classe per l'elemento custom task-row che rappresenta le task nella vista sezione Task della dashboard
class TaskRow extends HTMLElement {

    model;
    name_cont;
    desc_cont;
    todo_count;
    todo_cont;
    bar_cont;
    todo_butt;

    //Getters per le recuperare le informazioni dal modello
    get id() {
        return this.model.ID;
    }

    get name() {
        return this.model.name;
    }

    get desc() {
        return this.model.description;
    }
    //Costruttore che gestisce anche l'assegnazione dal modello
    constructor(model) {
        super();
        this.model = model;
        this.createComponent();
    }   
    //Funzione di rendering, si è deciso di non utilizzare una connected callback per evitare duplicazioni in caso di spostamento nel dom tramite javascript
    createComponent() {

        let task_row = document.createElement("div");
        task_row.className = "row animated-row d-flex justify-content-center searchable";
        let task_container = document.createElement("div");
        task_container.className = "container shadow-sm bg-white m-2 p-2 rounded-4";
        let task_header = document.createElement("div");
        task_header.className = "d-flex justify-content-between align-items-start mb-1";
        let task_button = document.createElement("div");
        task_button.className = "btn p-0 bi bi-three-dots-vertical OnlyEditor";
        task_button.setAttribute("data-bs-toggle", "modal");
        task_button.setAttribute("data-bs-target", "#manageTask");
        task_button.setAttribute("onclick", "loadTask(" + this.id + ");");
        let task_name = document.createElement("div");
        this.name_cont = task_name;
        task_name.className = "h5 m-0 text-break";
        task_name.innerText = this.name;
        task_header.appendChild(task_name);
        task_header.appendChild(task_button)
        task_container.appendChild(task_header);
        let task_desc = document.createElement("p");
        this.desc_cont = task_desc;
        task_desc.className = "mt-1 mb-0 text-break";
        task_desc.innerText = this.desc;
        task_container.appendChild(task_desc);
        let task_counter = document.createElement("div");
        this.todo_count = task_counter;
        task_counter.className = "mt-0 text-end text-break bi bi-list-task";
        let task_bar = document.createElement("div");
        task_bar.className = "progress";
        task_bar.style = "height:3px";
        this.bar_cont = task_bar;
        this.calculate_bar();
        task_container.appendChild(task_counter);
        task_container.appendChild(task_bar);
        let todo_container = document.createElement("div");
        this.todo_cont = todo_container;
        let todo_butt = document.createElement("div");
        this.todo_butt = todo_butt;
        todo_butt.className = "row d-flex btn bg-none bi bi-caret-down-fill justify-content-center";
        todo_butt.addEventListener("click", () => { this.toggle_visible() })
        task_container.appendChild(todo_butt);

        todo_container.className = "container mt-2";
        todo_container.hidden = true;

        task_container.appendChild(todo_container);
        task_row.appendChild(task_container);
        this.appendChild(task_row);
    }
    //Metodo che gestisce la visibilità delle todo al click sulla freccia
    toggle_visible() {
        if (this.todo_cont.hidden == true) {
            this.todo_butt.classList.replace("bi-caret-down-fill", "bi-caret-up");
            this.todo_cont.hidden = false;
        }
        else {
            this.todo_butt.classList.replace("bi-caret-up", "bi-caret-down-fill");
            this.todo_cont.hidden = true;
        }
    }
    //Metodo per aggiornare le informazioni visualizzate in caso di aggiornamenti del model
    update_info() {
        this.name_cont.innerText=this.name;
        this.desc_cont.innerText = this.desc;
        this.calculate_bar();
    }
    add_todo(todo) {
        if (!todo.todo_row) {
            todo.todo_row = new TodoRow(todo);
        }
        else { todo.todo_row.update_info() };
        
        if (!todo.todo_card) {
            todo.todo_card = new TodoCard(todo);
        }
        else {
            todo.todo_card.update_info()
            
        }
        this.calculate_bar();
    }
    //Metodo per il riordinamento delle todo interne alla task
    refresh_order() {
        for (let todo of Object.values(this.model.todos)) {
            if (todo.completed == 0) {
                if (todo.todo_row)
                    this.todo_cont.prepend(todo.todo_row)
            }
            else {
                if (todo.todo_row)
                    this.todo_cont.append(todo.todo_row)
            }
        }
    }
    //Metodo interno di calcolo e rendering della barra di avanzamento
    calculate_bar() {
        let all = Object.values(this.model.todos).length;
        let completed = Object.values(this.model.todos).filter(elem => elem.completed == 1).length;
        if (completed == all) {
            this.bar_cont.classList = "progress bg-success"
            this.bar_cont.style.setProperty("width", "100%");
            this.todo_count.innerText = " " + completed + "/" + all
        }
        else if (completed == 0) {
            this.bar_cont.classList = " progress bg-danger"
            this.bar_cont.style.setProperty("width", "100%");
            this.todo_count.innerText = " " + completed + "/" + all
        }
        else {
            this.bar_cont.classList = "progress bg-warning"
            this.bar_cont.style.setProperty("width", (completed * 100) / all + "%");
            this.todo_count.innerText = " " + completed + "/" + all
        }
    }


}
//Definizione dell'elemento custom
customElements.define('task-row', TaskRow);

//Classe custom che definisce l'elemento todo-row situato all'interno delle task-row
class TodoRow extends HTMLElement {
    model;
    to_do_cont;
    name_cont;
    btn_cont;
    user_cont;
    exp_cont;

    //Getters per le informazioni dal model
    get id() {
        return this.model.ID;
    }

    get name() {
        return this.model.name;
    }

    get desc() {
        return this.model.description;
    }

    get expi() {
        return this.model.expiration_date;
    }

    get assigned() {
        return this.model.assigned_to;
    }

    //costruttore che gestisce l'assegnazione del modello e richiama la funzione di rendering grafico
    constructor(todo) {
        super();
        this.model = todo;
        this.createComponent();
    }
    //Metodo di rendering grafico, si è deciso di non utilizzare le connectedCallback per le stesse motivazioni del precedente elemento
    createComponent() {
        
        let to_do = document.createElement("div");
        this.to_do_cont = to_do
        this.appendChild(to_do);
        to_do.className = "container d-flex align-items-center";
        let to_do_name = document.createElement("div")
        this.name_cont = to_do_name;
        let to_do_btn = document.createElement("div");
        this.btn_cont = to_do_btn
        let to_do_exp = document.createElement("div");
        this.exp_cont = to_do_exp;
        let to_do_user = document.createElement("div");
        this.user_cont = to_do_user;
        if (this.model.completed) {
            //CREAZIONE BOTTONE
            to_do_btn.className = "col-1 p-1 bi bi-x-circle btn bg-none text-danger OnlyCollaborator"
            /////
            to_do_name.className = "p text-decoration-line-through text-break"
            to_do_name.setAttribute("data-bs-toggle", "tooltip");
            to_do_name.onmouseover=()=>{to_do_name.setAttribute("data-bs-title", this.model.description); handle_tooltips();}
            to_do_name.innerText = this.model.name;
        }
        else {
            if (this.model.expiration_date != null) {
                //CREAZIONE BOTTONE
                to_do_btn.className = "col-1 p-1 bi bi-check-lg btn bg-none text-success text-break OnlyCollaborator"
                /////
                to_do_name.className = "p text-break"
                to_do_name.innerText = this.model.name;
                to_do_name.setAttribute("data-bs-toggle", "tooltip");
                to_do_name.onmouseover=()=>{to_do_name.setAttribute("data-bs-title", this.model.description); handle_tooltips();}
                to_do_exp.className = "bi bi-alarm text-warning mx-2"
                to_do_exp.setAttribute("data-bs-toggle", "tooltip");
                to_do_exp.onmouseover=()=>{to_do_exp.setAttribute("data-bs-title", handle_date(this.model.expiration_date)); handle_tooltips();}
            }
            else {
                //CREAZIONE BOTTONE
                to_do_btn.className = "col-1 p-1 bi bi-check-lg btn bg-none text-success OnlyCollaborator"
                /////
                to_do_name.className = "p text-break"
                to_do_name.innerText = this.model.name;
                to_do_name.setAttribute("data-bs-toggle", "tooltip");
                to_do_name.onmouseover=()=>{to_do_name.setAttribute("data-bs-title", this.model.description); handle_tooltips();} }

            if (this.model.assigned_to.length != 0) {
                to_do_user.className = "bi bi-person mx-2";
                to_do_user.setAttribute("data-bs-toggle", "tooltip");
                to_do_user.setAttribute("data-bs-html", true);
                to_do_user.onmouseover = () => {
                    let responsabili = "";
                    for (let k of this.model.assigned_to) {
                        let user = proj.users[k];
                        let string = user.name + " " + user.surname + "</br>";
                        responsabili += string;
                    }
                    to_do_user.setAttribute( "data-bs-title", responsabili );
                    handle_tooltips();
                }
            }
        }
        this.to_do_cont.appendChild(to_do_btn);
        this.to_do_cont.appendChild(to_do_name);
        this.to_do_cont.appendChild(this.exp_cont);
        this.to_do_cont.appendChild(this.user_cont);
        this.btn_cont.addEventListener("click", () => { requestTodoUpdate(this.model, { completed: Number(!this.model.completed) }) })
    }
    //metodo di aggiornamento della vista in caso di cambio di informazioni da parte delle websocket
    update_info() {
        if (this.model.completed == 1) {
            this.name_cont.className = "p text-decoration-line-through text-break"
            this.btn_cont.className = "col-1 p-1 bi bi-x-circle btn bg-none text-danger OnlyCollaborator"
        }
        else {
            this.name_cont.className = "p text-break"
            this.btn_cont.className = "col-1 p-1 bi bi-check-lg btn bg-none text-success OnlyCollaborator"
        }
        if (this.model.assigned_to.length != 0) {
            this.user_cont.className = "bi bi-person mx-2";
            this.user_cont.setAttribute("data-bs-toggle", "tooltip");
            this.user_cont.setAttribute("data-bs-html", true);
            this.user_cont.onmouseover = () => {
                let responsabili = "";
                for (let k of this.model.assigned_to) {
                    let user = proj.users[k];
                    let string = user.name + " " + user.surname + "</br>";
                    responsabili += string;
                }
                this.user_cont.setAttribute( "data-bs-title", responsabili );
                handle_tooltips();
            }
        }
        else this.user_cont.remove();
        if (this.model.expiration_date != null) {
            this.exp_cont.className = "bi bi-alarm text-warning mx-2"
            this.exp_cont.setAttribute("data-bs-toggle", "tooltip");
            this.exp_cont.onmouseover=()=>{this.exp_cont.setAttribute("data-bs-title", handle_date(this.model.expiration_date)); handle_tooltips();}
        }
        else this.exp_cont.remove();
        this.name_cont.innerText = this.model.name;
        this.name_cont.onmouseover=()=>{this.name_cont.setAttribute("data-bs-title", this.model.description); handle_tooltips();} 
        handle_tooltips();
    }

}
//Definizione dell'elemento custom.
customElements.define("todo-row", TodoRow);