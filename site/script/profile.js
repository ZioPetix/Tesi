let editbtn = document.getElementById("editButton");
let applybtn = document.getElementById("applyButton");
let cancelbtn = document.getElementById("cancelButton");
let newpassword = document.getElementById("newpassword");
let confirmpassword = document.getElementById("confirmnewpassword");
let removeAccountBtn = document.getElementById("removeAccountButton");

const showdiv = document.getElementsByClassName("divshow");
const editdiv = document.getElementsByClassName("divedit");

let fieldset = document.getElementById("myinfo");
window.addEventListener("DOMContentLoaded",request());
window.addEventListener("DOMContentLoaded", async function(){;

    let dati = await getData(BACKEND+"/user/profile");
    dati=dati.data[0];
    window.localStorage.setItem('user_data', JSON.stringify(dati));

let user_data=JSON.parse(localStorage['user_data']);
console.log(user_data);
console.log(user_data['isgoogle']==0);
let syncbtn = document.getElementById("syncbutton");
let connectbtn = document.getElementById("connectbutton");
let disconnectbtn = document.getElementById("disconnectbutton");
let googleset=document.getElementById("googleContainer");
if(user_data['isgoogle']==1){
    syncbtn.style.display="block";
    connectbtn.style.display="none";
    disconnectbtn.style.display="block";
    googleset.style.display="block";
    editbtn.style.display="none";
    document.getElementById("passworddiv").style.display="none";
}
else if(user_data['isgoogle']==0 && user_data['email'].includes("gmail.com")){
    syncbtn.hidden="true";
    connectbtn.style.display="block";
    disconnectbtn.hidden="true";
    connectbtn.addEventListener('click',async function(){
        window.location=BACKEND+"/oauth/googlelogin";
    })
    googleset.style.display="block";
}
else{googleset.style.display="none";
    
}

// Logica per il campo calendar
if (user_data['calendar'] === true) {
    unsyncbutton.style.display = "block";
    unsyncbutton.addEventListener('click', async function() {
        let res = await getData(BACKEND + "/oauth/calendarunsync");
        if(res.ok == true){
            window.location.reload();
            alert("Calendario disconnesso con successo");
        }else {
            alert("Errore nella disconnessione del calendario");
        };
    });
    syncbtn.style.display = "none";
  } else {
    syncbtn.style.display = "block";
    syncbtn.addEventListener("click", function () {
      window.location.href = "/oauth/calendarsync";
    });
    if(unsyncbutton) unsyncbutton.style.display = "none";
        disconnectbtn.style.display = "block";
    }
    //listener per il pulsante di disconnessione da google
    disconnectbtn.addEventListener('click', function() {
            window.location.href = 'new_password.html';
    });
});

document.addEventListener("DOMContentLoaded", function () {
  // Trova il pulsante "Sincronizza con Calendar"
  const syncCalendarBtn = document.getElementById("syncCalendarBtn");

    // Verifica se l'elemento esiste
    if (syncCalendarBtn) {
        // Aggiungi un listener per l'evento click
        syncCalendarBtn.addEventListener('click', function() {
            window.location.href = '/oauth/calendarsync';
        });
    }

});



//listener per rimozione account
removeAccountBtn.addEventListener("click", function () {
  deleteUser();
});

async function deleteUser() {
  if (user_projects.length > 0) {
    alert("prima di cancellare il tuo account devi uscire da tutti i progetti");
  } else {
    text = "Attenzione, stai per eliminare il tuo account...\nConfermi?";
    if (confirm(text) == true) {
      let res = await deleteData(BACKEND + "/user/profile");
      window.location = "../index.html";
      window.localStorage.clear();
    }
  }
}

//listener per abilitare la modifica dei dati utente
editbtn.addEventListener("click", function () {
  for (const elem of showdiv) {
    elem.style.display = "none";
  }
  for (const elem of editdiv) {
    elem.style.display = "block";
  }

  fieldset.disabled = false;
});

//listener per applicare le modifiche eseguite ai dati utente
applybtn.addEventListener("click", async function () {
  let res;
  let data = JSON.parse(localStorage["user_data"]);
  let newname = document.getElementById("name");
  let newsurname = document.getElementById("surname");
  tochange = "";

  removeAlertOf(document.getElementById("liveAlertPlaceholder"));
  //controllo se l'utente modifica il nome
  if (newname.value == "") {
    print_alert(
      document.getElementById("liveAlertPlaceholder"),
      "I campi nome e cognome non possono essere vuoti",
    );
    return 0;
  } else if (newname.value != data.name) {
    tochange += "n";
  }
  //controllo se l'utente modifica il cognome
  if (newsurname.value == "") {
    print_alert(
      document.getElementById("liveAlertPlaceholder"),
      "I campi nome e cognome non possono essere vuoti",
    );
    return 0;
  } else if (newsurname.value != data.surname) {
    tochange += "s";
  }
  //controllo se l'utente modifica la password
  if (newpassword.value != "" || confirmpassword.value != "") {
    if (newpassword.value != confirmpassword.value) {
      print_alert(
        document.getElementById("liveAlertPlaceholder"),
        "Perfavore assicurati che la nuova password e la sua conferma coincidano, altrimenti lascia il campo vuoto per non modificare la tua ultima password!",
      );
      return 0;
    } else {
      tochange += "p";
    }
  }
  res = await apply(tochange);

  await updateStorage();
  show();
  newpassword.value = "";
  confirmpassword.value = "";
  for (const elem of editdiv) {
    elem.style.display = "none";
  }
  for (const elem of showdiv) {
    elem.style.display = "block";
  }
  fieldset.disabled = true;
});

//listener per annullare la modifica dei dati utente e disabilitare nuovamente la modalita' modifica
cancelbtn.addEventListener("click", function () {
  newpassword.value = "";
  confirmpassword.value = "";
  data = JSON.parse(localStorage["user_data"]);
  document.getElementById("name").value = data.name;
  document.getElementById("surname").value = data.surname;

  for (const elem of editdiv) {
    elem.style.display = "none";
  }
  for (const elem of showdiv) {
    elem.style.display = "block";
  }

  fieldset.disabled = true;
});

//aggiorno il local storage con le informazioni dell'utente
async function updateStorage() {
  let updatedData = await getData(BACKEND + "/user/profile");
  updatedData = updatedData.data[0];
  window.localStorage.setItem("user_data", JSON.stringify(updatedData));
}

//funzione per mostrare i dati utente
function show() {
  //(JSON.parse(localStorage["user_data"]));
  let data = JSON.parse(localStorage["user_data"]);
  //(localStorage);
  document.getElementById("name").value = data.name;
  document.getElementById("surname").value = data.surname;
  document.getElementById("email").value = data.email.toString();
}

//filtraggio e invio delle modifiche al backend
//tosend=n send name
//tosend=s send surname
//tosend=p send password
//tosend=ns send name,surname
//tosend=np send name,password
//tosend=sp send surname,password
//tosend=nsp send name,surname,password
async function apply(tosend = "") {
  let response;
  switch (tosend) {
    case "n":
      response = await postData(
        BACKEND + "/user/profile",
        (data = { name: document.getElementById("name").value }),
      );
      "name changed";
      break;
    case "s":
      response = await postData(
        BACKEND + "/user/profile",
        (data = { surname: document.getElementById("surname").value }),
      );
      "surname changed";
      break;
    case "p":
      response = await postData(
        BACKEND + "/user/profile",
        (data = {
          password: CryptoJS.SHA256(
            document.getElementById("newpassword").value,
          ).toString(),
        }),
      );
      "password changed";
      break;
    case "ns":
      response = await postData(
        BACKEND + "/user/profile",
        (data = {
          name: document.getElementById("name").value,
          surname: document.getElementById("surname").value,
        }),
      );
      "name and surname changed";
      break;
    case "np":
      response = await postData(
        BACKEND + "/user/profile",
        (data = {
          name: document.getElementById("name").value,
          password: CryptoJS.SHA256(
            document.getElementById("newpassword").value,
          ).toString(),
        }),
      );
      "name and password changed";
      break;
    case "sp":
      response = await postData(
        BACKEND + "/user/profile",
        (data = {
          surname: document.getElementById("surname").value,
          password: CryptoJS.SHA256(
            document.getElementById("newpassword").value,
          ).toString(),
        }),
      );
      "surname and password changed";
      break;
    case "nsp":
      response = await postData(
        BACKEND + "/user/profile",
        (data = {
          name: document.getElementById("name").value,
          surname: document.getElementById("surname").value,
          password: CryptoJS.SHA256(
            document.getElementById("newpassword").value,
          ).toString(),
        }),
      );
      "name, surname and password changed";
      break;
    default:
      response = "nochange";
  }

  //return response;
  return null;
}
