// controllare che password e conferma password siano uguali 
// sia visibile quando si inserisce una nuova password

document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('newPasswordForm');

    form.addEventListener('submit', async function(event) {
        event.preventDefault();

        const newPassword = document.getElementById('newPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

        if (newPassword !== confirmPassword) {
            alert('Le password non corrispondono');
            return;
        }

        try {
            const response = await postData(BACKEND + '/user/profile', data = {
                'password': CryptoJS.SHA256(newPassword).toString(), 'isgoogle': false
            });
            console.log('troia');

            if (response.ok) {
                let user_data = JSON.parse(localStorage['user_data']);
                user_data['isgoogle'] = 0;
                
                localStorage.setItem('user_data', JSON.stringify(user_data));
                alert('Password aggiornata con successo');
                console.log(response);
                window.location.href = 'profile.html'; 
            } else {
                alert('Errore nell\'aggiornamento della password');
            }
        } catch (error) {
            console.error('Errore:', error);
            alert('Errore nella richiesta');
        }
    });
});