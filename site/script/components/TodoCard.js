//Componente custom per la visualizzazione delle todo cards nella sezione personale
class TodoCard extends HTMLElement {
    model;
    todo_cont;
    name_cont;
    desc_cont;
    info_row;
    people_cont;
    date_cont;
    date_icon;
    date_text;
    person_icon;
    people_text;
    btn_cont;
    //Getters per il rapido accesso alle informazioni del model
    get id() {
        return this.model.ID;
    }

    get name() {
        return this.model.name;
    }

    get desc() {
        return this.model.description;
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

    //Costruttore con assegnazione dell'oggetto model che rappresenta la todo
    constructor(todo) {
        super();
        this.model = todo;
        this.createComponent();
    }
    //Si è deciso di non utilizzare le connectedCallback per evitare alcune duplicazioni in caso di spostamento dell'elemento
    //Questa funzione non fa altro che definire graficamente l'aspetto dell'elemento riempiendo i campi con le informazioni del model.
    createComponent() {
        this.className="p-0 me-2 flex-shrink-1 d-flex justify-content-center align-items-center"
        let todo_cont = document.createElement("div");
        todo_cont.className = "flex-nowrap flex-fill flex-row rounded-4 p-2"
        todo_cont.style.setProperty("background-color", "var(--container-white)");
        this.todo_cont = todo_cont;
        let name_cont = document.createElement("div");
        name_cont.className = "h5 mb-1 text-break";
        name_cont.innerText = this.model.name;
        this.name_cont = name_cont
        let desc_cont = document.createElement("p");
        desc_cont.className = "fw-bold mb-0 text-break";
        this.desc_cont = desc_cont;
        desc_cont.innerText = this.model.description;
        let info_cont=document.createElement("div");
        info_cont.className="container";
        let info_row=document.createElement("div");
        info_row.className="row d-flex flex-row flex-nowrap";
        this.info_row=info_row;
        let date_cont=document.createElement("div");
        let people_cont=document.createElement("div")
        date_cont.className="col d-flex flex-column justify-content-center text-center";
        people_cont.className="col d-flex flex-column justify-content-center text-center"
        this.date_cont=date_cont;
        this.people_cont=people_cont;
        let date_icon=document.createElement("div");
        this.date_icon=date_icon;
        let person_icon=document.createElement("div");
        this.person_icon=person_icon;
        let date_text=document.createElement("div");
        this.date_text=date_text;
        let people_text=document.createElement("div");
        this.people_text=people_text;
        if(this.model.expiration_date){
            if((new Date(this.model.expiration_date).getTime()-new Date())/(1000*3600*24)<5){
                date_icon.className="bi bi-alarm text-danger"
            }
            else{
                date_icon.className="bi bi-alarm text-warning"
            }
            date_text.className="p fw-bold text-nowrap"
            date_text.innerText=handle_date(this.model.expiration_date);
            date_cont.appendChild(date_icon)
            date_cont.appendChild(date_text);
            info_row.appendChild(date_cont);
        }
        
        if(this.model.assigned_to.includes(current_user.email)){
            person_icon.className="bi bi-person-exclamation"
            people_text.className="p text-nowrap fw-bold";
            people_text.setAttribute("data-bs-html",true);
            people_text.setAttribute("data-bs-toggle","tooltip");
            if(this.model.assigned_to.length>1){
                people_text.onmouseover=()=>{
            let responsabili = "";
            for (let k of this.model.assigned_to) {
                let user = proj.users[k];
                
                let string = user.name + " " + user.surname + "</br>";
                responsabili += string;
            }

            people_text.setAttribute("data-bs-title",responsabili)
            handle_tooltips();}
            people_text.innerText="Tu e altri ";
            }
            else{people_text.innerText="Assegnata a te"}
            people_cont.appendChild(person_icon);
            people_cont.appendChild(people_text);
            info_row.appendChild(people_cont);
        }
        let bar = document.createElement("div");
        bar.className = "progress-bar rounded-5 noanimate";
        bar.style = "width:100%;height:3px;background-image:var(--dynamic-bg-color)";
        let button = document.createElement("div");
        button.className = "d-flex bi bi-check-lg btn bg-none p-0 justify-content-center text-success mt-2 mb-0";
        button.style = "font-size:1.3em"
        this.btn_cont = button;
        this.btn_cont.addEventListener("click", () => { requestTodoUpdate(this.model, { completed: Number(!this.model.completed) }) })
        
        //APPEND
        todo_cont.appendChild(name_cont);
        todo_cont.appendChild(desc_cont);
       
        info_cont.appendChild(info_row)
        todo_cont.appendChild(info_cont);
        todo_cont.appendChild(bar);
        todo_cont.appendChild(button)
        this.appendChild(todo_cont);
        this.appendChild(todo_cont);
        handle_tooltips();
    }
    //Questa funzione è responsabile dell'update della vista dell'elemento in caso di aggiornamenti dal backend, viene richiamata dalle websocket
    update_info(){
        if(this.model.completed||!this.model.assigned_to.includes(current_user.email)&&!this.model.expiration_date){
            this.remove();
        }
        this.name_cont.innerText=this.name;
        this.desc_cont.innerText=this.desc;
        if(this.model.expiration_date){
            if((new Date(this.model.expiration_date).getTime()-new Date())/(1000*3600*24)<5){
                this.date_icon.className="bi bi-alarm text-danger"
            }
            else{
                this.date_icon.className="bi bi-alarm text-warning"
            }
            this.date_text.className="p fw-bold text-nowrap"
            this.date_text.innerText=handle_date(this.model.expiration_date);
            this.date_cont.appendChild(this.date_icon)
            this.date_cont.appendChild(this.date_text);
            this.info_row.appendChild(this.date_cont);
        }
        else(this.date_cont.remove());
        if(this.model.assigned_to.includes(current_user.email)){
            this.person_icon.className="bi bi-person-exclamation"
            this.people_text.className="p text-nowrap fw-bold";
            if(this.model.assigned_to.length>1){
                this.people_text.onmouseover=()=>{
            let responsabili = "";
            for (let k of this.model.assigned_to) {
                let user = proj.users[k];
                
                let string = user.name + " " + user.surname + "</br>";
                responsabili += string;
            }

            this.people_text.setAttribute("data-bs-title",responsabili)
            handle_tooltips();}
            this.people_text.innerText="Tu e altri ";
            }
            else{this.people_text.innerText="Assegnata a te"}
            this.people_cont.appendChild(this.person_icon);
            this.people_cont.appendChild(this.people_text);
            this.info_row.appendChild(this.people_cont);
        }
        else {this.people_cont.remove();}
        handle_tooltips();
        place_cards()
    }
}
//Definizione elemento
customElements.define("todo-card", TodoCard);