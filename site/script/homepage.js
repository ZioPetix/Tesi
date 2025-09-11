//Funzione per stampare il messaggio di greeting e il numero di todo da completare
async function say_hi() {
    let dati = await getData(BACKEND+"/user/profile");
    dati=dati.data[0];
    window.localStorage.setItem('user_data', JSON.stringify(dati));
    var data = JSON.parse(localStorage['user_data']);
    var name =data.name.toString();
    ph = document.getElementById('hi');
    ph.innerHTML += name;
    var tasknumber = '<div class="h4 text-color-white mb-2 mt-2">Hai ' + data.pending_todos + ' to-do da completare</div>'
    ph.innerHTML += tasknumber;
}
//Funzione di rendering della barra di avanzamento nelle card dei progetti
function bar(tot,done) {
    var perc_done = 0;
    if (tot != 0) {
        perc_done = (done * 100) / tot;
    }
    (perc_done)
    var ret = '<div class="progress mt-2 rounded-5 p-0" role="progressbar" aria-label="Progresso" aria-valuenow="'+perc_done+'" aria-valuemin="0" aria-valuemax="100" style="height:10px"><div class="progress-bar bg-success rounded-5" style="width: '+perc_done+'%"></div> </div>'
    return ret
}
//Funzione di rendering delle cards dei progetti nella homepage
function project_cards() {
    let ph = document.getElementById("card-container");
    for (let i of user_projects) {
      let temp = i;
      let card = '<div class="col "><div class="card shadow justify-content-center rounded-5 border-0 " id="' + i.ID +'"><div class="card-body  rounded-5"style="background-image:var(' + i.color + ')"><h5 class="fw-bold text-white card-title">'
      card += temp.name
      card += bar(temp.total_todos, temp.completed_todos);
  
      card += '</h5><p class="card-text text-white mb-0">'
      card += temp.description + '</p></div></div></div>';
      ph.insertAdjacentHTML("beforeend", card)
    }
  }
//Aggiunge i listener alle carte dei progetti per far avvenire l'apertura della dashboard
function add_listeners() {
    let carte = document.getElementsByClassName("card");
    for (let i of carte) {
      i.addEventListener("click", function () { open_proj(i.id) });
      i.addEventListener("mouseover", function () { set_bg(i.id) })
    }
  }
//Gestisce il modal di creazione di un nuovo progetto
function handle_modal() {
  
    let modal = document.getElementById('myModal');


   
    modal.addEventListener('hidden.bs.modal', function (event) {
     
        let form = modal.querySelector('form');
        form.reset();
        let radioButtons = modal.querySelectorAll('input[type="radio"]');
        radioButtons.forEach(function (radioButton) {
            radioButton.checked = false;
        });
        document.getElementById("liveAlertPlaceholder").innerHTML = '';
    });
}
//Funzione per l'invio delle informazioni del nuovo progetto al backend e chiusura del modal
async function crea() {
    var name = document.getElementById("name").value;
    var description = document.getElementById("desc").value;
    var colors = document.getElementsByName("options")
    var color;
    for (let i of colors) {
        if (i.checked)
            color = i.value;
    }
    if (name == '' || description == '' || color == '') {
        print_alert(document.getElementById("liveAlertPlaceholder"),"Compila tutti i campi");
        return;

    }
    obj = { name, description, color };
    response = await postData(BACKEND+"/project/create", obj);
    (response);
    if (response.ok) {
        
        var cc = document.getElementById("card-container");
        cc.innerHTML = '';
        request();
        var mod=bootstrap.Modal.getInstance(document.getElementById("myModal"));
        mod.hide();
    }
}

