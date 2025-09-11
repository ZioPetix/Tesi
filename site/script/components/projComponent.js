class Bar extends HTMLElement {
    tot;
    done;
    bar_perc;
    bar_nums;

    constructor(tot, done) {
        super();
        this.tot = tot;
        this.done = done;
        this.initProjBar();
    }
    calcola_perc() {
        let perc = 0;
        if (this.tot != 0) {
            perc = (this.done * 100) / this.tot;
        }
        return perc;
    }
    initProjBar() {
        let barDiv=document.createElement("div");
        barDiv.className="d-flex align-items-center mb-2";
        barDiv.style="height:10px";

        let barCol=document.createElement("div");
        barCol.className="col flex-grow progress bg-white justify-content-between me-3";
        barCol.setAttribute("role","progressbar");
        barCol.setAttribute("aria-label","Progresso");
        barCol.setAttribute("aria-valuenow","100");
        barCol.setAttribute("aria-valuemin","0");
        barCol.setAttribute("aria-valuemax","100"); 
        barCol.style="height:10px";
        barDiv.appendChild(barCol);

        let progressBar=document.createElement("div");
        this.bar_perc=progressBar;
        progressBar.className="progress-bar bg-success rounded-5" 
        let perc=this.calcola_perc();
        progressBar.style="width: "+perc+"%;height:10px"
        barCol.appendChild(progressBar);

        let statusDiv=document.createElement("div");
        statusDiv.className="text-center justify-content-center";
        barDiv.appendChild(statusDiv);

        let barStatus=document.createElement("div");
        this.bar_nums=barStatus;
        barStatus.className="text-center fw-bold bi-list-task";
        barStatus.innerHTML= this.done+"/"+this.tot;
        statusDiv.appendChild(barStatus);

        this.appendChild(barDiv);


        /*
        this.innerHTML = `<div class="d-flex align-items-center mb-2" style="height:10px">
                            <div class="col flex-grow progress bg-white justify-content-between me-3" role="progressbar" aria-label="Progresso" aria-valuenow="100" aria-valuemin="0" aria-valuemax="100" style="height:10px">
                                <div class="progress-bar bg-success rounded-5" style="width: ${this.calcola_perc()}%;height:10px"></div>
                            </div>
                            <div class="text-center justify-content-center">
                                <div class="text-center fw-bold bi-list-task"> ${this.done}/${this.tot}</div>
                            </div>
                        </div>`;
        return this;*/
    }
    modifyBar(tot,done){
        if(tot!=this.tot){
            if(done!=this.done){
                this.tot=tot;
                this.done=done;
                this.bar_nums.innerHTML=done+"/"+tot;
                let perc=this.calcola_perc();
                this.bar_perc.style="width: "+perc+"%;height:10px";
            }
            else{
                this.tot=tot;
                this.bar_nums.innerHTML=done+"/"+tot;
                let perc=this.calcola_perc();
                this.bar_perc.style="width: "+perc+"%;height:10px";
            }
        }else if(done!=this.done){
            this.done=done;
            this.bar_nums.innerHTML=done+"/"+tot;
            let perc=this.calcola_perc();
            this.bar_perc.style="width: "+perc+"%;height:10px";
        }
    }
    getBarTot(){
        return this.tot;
    }
    getBarDone(){
        return this.done;
    }
}
customElements.define("bar-component", Bar);



class Project_card extends HTMLElement {
    model;
    nome;
    desc;
    nome_cont;
    desc_cont;
    users;
    bar;
    constructor(model) {
        super();
        this.model=model;
        this.nome = this.model.name;
        this.desc = this.model.description;
        this.users=this.model.users;
        this.initProjCard();
    }
    initUserModal(project){
        let users = project.users
        let admins = [];
        let viewers = [];
        let editors = [];
        let collaborators = [];
        for (let user of Object.keys(users)){
            if (users[user].role=="admin")
            admins.push(users[user]);
            if (users[user].role == "editor")
            editors.push(users[user]);
            if (users[user].role == "collaborator")
            collaborators.push(users[user]);
            if (users[user].role == "viewer")
            viewers.push(users[user]);

        }
        let modal=document.createElement("div");
        modal.className="modal fade mx-sm-3";
        modal.id=("project_info");
        modal.tabIndex="-1"
        modal.setAttribute("aria-hidden","true");
       
        let modal_dialog= document.createElement("div");
        modal_dialog.className="modal-dialog modal-dialog-centered";
        modal.appendChild(modal_dialog);
        let modal_content =document.createElement("div");
        modal_content.className="modal-content";
        modal_dialog.appendChild(modal_content);
        let modal_header = document.createElement("div");
        modal_header.className="modal-header";
        modal_header.style= "background-image:var(--dynamic-bg-color)";
        modal_header.innerHTML='<div class="hi modal-title fs-5 text-white">Informazioni Progetto</div>';
        modal_content.appendChild(modal_header);
        let modal_body = document.createElement("div");
        modal_body.className="modal-body";
        modal_body.innerHTML='<div class="fs-3 modal-title  text-black fw-bold text-center">'+project.nome+'</div>';
        modal_body.innerHTML+='<div class="fs-6 modal-title text-black text-center">'+project.desc+'</div>';
        modal_body.innerHTML+='<div class="fs-6 modal-title  mb-1 text-black">I tuoi colleghi</div>';
       
        for(let admin of admins){
            let row = document.createElement("div");
            row.className="container row"
            row.innerHTML='<div class="col-auto pe-0 bi bi-person-circle"></div>'
            row.innerHTML+='<div class="col-auto pe-0 text-black">'+admin.name+' '+admin.surname+' '+'</div>'
            row.innerHTML+='<a class="col p-0 fw-light text-center justify-content-center" href="mailto:'+admin.email+'">'+admin.email+'</a>'
            row.innerHTML+='<div class="col-auto pe-0 text-black fst-italic text-capitalize">Amministatore</div>'
            modal_body.appendChild(row);
        }

        for(let editor of editors){
            let row = document.createElement("div");
            row.className="container row"
            row.innerHTML='<div class="col-auto pe-0 bi bi-person-circle"></div>'
            row.innerHTML+='<div class="col-auto pe-0 text-black">'+editor.name+' '+editor.surname+' '+'</div>'
            row.innerHTML+='<a class="col p-0 fw-light text-center justify-content-center" href="mailto:'+editor.email+'">'+editor.email+'</a>'
            row.innerHTML+='<div class="col-auto pe-0 text-black fst-italic text-capitalize">Editor</div>'
            modal_body.appendChild(row);
        }

        for(let collaborator of collaborators){
            let row = document.createElement("div");
            row.className="container row"
            row.innerHTML='<div class="col-auto pe-0 bi bi-person-circle"></div>'
            row.innerHTML+='<div class="col-auto pe-0 text-black">'+collaborator.name+' '+collaborator.surname+' '+'</div>'
            row.innerHTML+='<a class="col p-0 fw-light text-center justify-content-center" href="mailto:'+collaborator.email+'">'+collaborator.email+'</a>'
            row.innerHTML+='<div class="col-auto pe-0 text-black fst-italic text-capitalize">Collaboratore</div>'
            modal_body.appendChild(row);
        }

        for(let viewer of viewers){
            let row = document.createElement("div");
            row.className="container row"
            row.innerHTML='<div class="col-auto pe-0 bi bi-person-circle"></div>'
            row.innerHTML+='<div class="col-auto pe-0 text-black">'+viewer.name+' '+viewer.surname+' '+'</div>'
            row.innerHTML+='<a class="col p-0 fw-light text-center justify-content-center" href="mailto:'+viewer.email+'">'+viewer.email+'</a>'
            row.innerHTML+='<div class="col-auto pe-0 text-black fst-italic text-capitalize">Visualizzatore</div>'
            modal_body.appendChild(row);
        }


        modal_content.appendChild(modal_body);
        document.body.appendChild(modal);
    }

    initProjCard() {
        let projSection=document.createElement("div");
        projSection.className="d-flex justify-content-between";

        let projName=document.createElement("div");
        this.nome_cont=projName;
        projName.className="h3 text-break";
        projName.id="proj_name_placeholder";
        projName.innerHTML=this.nome;
        projSection.appendChild(projName);

        let projSetting=document.createElement("div");
        projSetting.className="bi bi-gear OnlyAdmin";
        projSetting.setAttribute("data-bs-toggle","modal");
        projSetting.setAttribute("href","#project_settings");
        projSetting.setAttribute("onclick","projSettings();");
        projSection.appendChild(projSetting);

        this.appendChild(projSection);
        this.bar=new Bar(Object.values(this.model.todos).length,this.model.completed_todos);
        this.appendChild(this.bar);

        let projDesc=document.createElement("div");
        this.desc_cont=projDesc;
        projDesc.className="h6 text-break";
        projDesc.id="proj_desc_placeholder";
        projDesc.innerHTML=this.desc;

        let projUser=document.createElement("div");
        projUser.className="bi bi-info-circle";
        projUser.setAttribute("data-bs-toggle","modal");
        projUser.setAttribute("href","#project_info");
        //projUser.setAttribute("onclick","projInfo(this.users);");
        projSection.appendChild(projUser);

        this.appendChild(projDesc);
        this.initUserModal(this);


        /*this.innerHTML += `<div class="d-flex justify-content-between">
                                <div class="h3 text-break" id="proj_name_placeholder">${this.nome}</div>
                                <div class="bi bi-gear" data-bs-toggle="modal" href="#project_settings" onclick="projSettings();"></div>
                            </div>`;

        this.appendChild(new Bar(10, 5));
        
        //this.innerHTML += `<div class="h6 text-break" id="proj_desc_placeholder">${this.desc}</div>`;
        
        */
    }

    modifyProj(){
        if(this.model.name!=this.nome){
            this.nome = this.model.name;
            this.nome_cont.innerHTML=this.nome;
        }
        if(this.model.description!=this.desc){
            this.desc=this.model.description;
            this.desc_cont.innerHTML=this.desc;
        }
        if(Object.values(this.model.todos).length!=this.bar.getBarTot()){
            if(this.model.completed_todos!=this.bar.getBarDone()){
                this.bar.modifyBar(Object.values(this.model.todos).length,this.model.completed_todos);
            }
            else{
                this.bar.modifyBar(Object.values(this.model.todos).length,this.bar.getBarDone());
            }

        }else if(this.model.completed_todos!=this.bar.getBarDone()){
            
            this.bar.modifyBar(this.bar.getBarTot(),this.model.completed_todos);
        }
            
        
        
    }
   
}

customElements.define("project-card", Project_card);

