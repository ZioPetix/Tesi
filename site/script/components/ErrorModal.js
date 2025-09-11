

function showError(message) {
    var modal = document.createElement("div");
    var bg = document.createElement("div");
    bg.className="modal-backdrop show";
    modal.className="modal";
    modal.setAttribute("data-bs-backdrop", "static");  
    modal.innerHTML = `
  <div class="modal-dialog modal-dialog-centered" role="dialog">
    <div class="modal-content">
      <div class="container rounded-top-2 p-3 bg-danger bg-gradient">
        <h5 class="bi bi-exclamation-circle modal-title text-white ">   C'è stato un errore</h5>
      </div>
      <div class="modal-body">
        <p>`+message+`</p>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Chiudi</button>
      </div>
    </div>
  </div>`;
   
    document.body.appendChild(bg)
    document.body.appendChild(modal);

    // Mostra il modal
   bg.style.display = "block";
   modal.style.display = "block";
    
    // Rimuovi il modal dal DOM dopo che è stato chiuso
    modal.addEventListener("click", function (e) {
        // Se l'elemento cliccato è il modal, non fare nulla
        if (e.target != modal){
            modal.style.dispaly = "nome";
        modal.remove();
        bg.remove();
        }
    });
    
    
}

  
function testShowError() {
    showError("Questo è un test del modal di errore.");
}

// Chiama la funzione di test
//testShowError();