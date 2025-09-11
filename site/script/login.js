
window.addEventListener("load",function(){
  let bodybg= window.getComputedStyle(document.body).getPropertyValue("background-image");
  window.localStorage.setItem("bg", bodybg);
});

// mostra l'alert in caso di errori
function print_alert(message) {
    let alertPlaceholder = document.getElementById('liveAlertPlaceholder')
    const wrapper = document.createElement('div')
    wrapper.innerHTML = [
        `<div class="text-center alert alert-danger alert-dismissible" role="alert" height="12px">`,
        `   <div>${message}</div>`,
        '</div>'
    ].join('')

    alertPlaceholder.innerHTML=wrapper.innerHTML;
}
//Funzione eseguita nella homepage alla pressione del tasto di login
async function login() {
    
    let rememberMe = document.getElementById("rememberMe").checked;
    let email = window.document.getElementById("inputEmail").value;
    let password = CryptoJS.SHA256(window.document.getElementById("inputPassword").value).toString();
    let response = await postData(BACKEND+"/user/login",data = { email: email, password: password, rememberme: rememberMe})
    if (response.ok == false && response.message == 'Invalid credentials') {
        print_alert("Credenziali non valide");
    }
    else if (response.ok == false && response.message == 'You already logged in') {
        window.location="html/homepage.html"

    }
    else if(response.ok==false){
      print_alert("C'è stato un errore, riprova più tardi");
    }
    else if (response.ok == true) {
        window.location.href = "html/homepage.html";
    }
}


//Funzione di controllo della validità delle email.
function ValidateEmail(mail) 
{
 if (/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/.test(mail))
  {
    return (true)
  }
    print_alert("L'email inserita non è valida!");
    return (false)
}
//Funzione di registrazione di register.html
async function register() {
    let  email = window.document.getElementById("inputEmail").value;
    let  password = CryptoJS.SHA256(window.document.getElementById("inputPassword").value).toString();
    let name = window.document.getElementById("inputName").value.toLowerCase();
    let surname = window.document.getElementById("inputSurname").value.toLowerCase();
    if(ValidateEmail(email)){
      let  nameParts = name.split(" ");
      for (let  i = 0; i < nameParts.length; i++) {
        nameParts[i] = nameParts[i][0].toUpperCase() + nameParts[i].substring(1);
      }
      name = nameParts.join(" ");
      
      let  surnameParts = surname.split(" ");
      for (let  i = 0; i < surnameParts.length; i++) {
        surnameParts[i] = surnameParts[i][0].toUpperCase() + surnameParts[i].substring(1);
      }
      surname = surnameParts.join(" ");
    
      if (email != '' && password != '' && name != '' && surname != '') {
        let response = await postData(BACKEND+"/user/register", data = { email: email, password: password, name: name, surname: surname });
        if (response.ok == true) { 
          window.location.href = "../index.html"; 
        } else if (response.message == "User already exists") { 
          print_alert("Utente già esistente"); 
        }
        else{print_alert("C'è stato un errore, riprova più tardi")}
      }
     
    }
  }
function loginWithGoogle(){
    window.location="/oauth/googlelogin"
}
function registerWithGoogle(){
  
}
function showPassword() {
    let password = window.document.getElementById("inputPassword");
    let eye = window.document.getElementById("togglePassword");
    if (password.type === "password") {
        password.type = "text";
        eye.className = "btn col-auto p-0 bg-transparent bi bi-eye z-3 align-self-center ";
    } else {
        password.type = "password";
        eye.className = "btn col-auto p-0 bg-transparent bi bi-eye-slash z-3 align-self-center ";
    }
}

