const { Given, When, Then } = require('@cucumber/cucumber');
const CryptoJS = require('crypto-js');
const fetch = require('node-fetch');

let response;
let session;
let updatedName;
let originalName;

// Credenziali predefinite dell'utente
const defaultUser = {
  email: 'test@example.com',
  password: CryptoJS.SHA256("password123").toString()
};

Given('a registered user name {string}', async function (userName) {
  originalName = userName;
  
  // Esegui il login automaticamente con le credenziali predefinite
  response = await fetch("http://127.0.0.1:5050/user/login", {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json' 
    },
    body: JSON.stringify({
      email: defaultUser.email,
      password: defaultUser.password
    })
  });

  if (!response.ok) {
    throw new Error(`Login failed with status: ${response.status}`);
  }

  // Estrai e salva il cookie di sessione
  const setCookie = response.headers.get('set-cookie');
  if (!setCookie) {
    throw new Error('No session cookie received from login');
  }
  
  session = setCookie.split(';')[0];
  
  // Verifica che il login sia riuscito
  const loginData = await response.json();
  if (loginData.error) {
    throw new Error(`Login failed: ${loginData.error}`);
  }

  // Verifica che l'utente abbia effettivamente il nome specificato
  // (opzionale - dipende se vuoi verificare lo stato iniziale)
  response = await fetch("http://127.0.0.1:5050/user/profile", {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': session
    }
  });

  if (response.ok) {
    const userProfile = await response.json();
    if (userProfile.data && userProfile.data.name !== userName) {
      // Se il nome attuale non corrisponde, aggiornalo prima del test
      await fetch("http://127.0.0.1:5050/user/profile", {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Cookie': session
        },
        body: JSON.stringify({
          name: userName
        })
      });
    }
  }
});

When('the user updates their Name to {string}', async function (newName) {
  if (!session) {
    throw new Error('User must be logged in before updating profile');
  }

  updatedName = newName;

  // Esegui l'aggiornamento del nome utente
  response = await fetch("http://127.0.0.1:5050/user/profile", {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': session
    },
    body: JSON.stringify({
      name: newName
    })
  });

  if (!response.ok) {
    throw new Error(`Update user failed with status: ${response.status}`);
  }

  const updateResponse = await response.json();
  if (updateResponse.error) {
    throw new Error(`Update user failed: ${updateResponse.error}`);
  }
});

Then('the user\'s name should be updated to {string}', async function (expectedName) {
  if (!session) {
    throw new Error('User must be logged in to verify profile update');
  }

  // Ottieni i dati aggiornati dell'utente per verificare il cambiamento
  response = await fetch("http://127.0.0.1:5050/user/profile", {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': session
    }
  });

  if (!response.ok) {
    throw new Error(`Failed to get user profile with status: ${response.status}`);
  }

  const userProfile = await response.json();
  
  // Verifica che la response contenga i dati dell'utente
  if (!userProfile.data) {
    throw new Error('No user data found in profile response');
  }

  // Verifica che il nome sia stato aggiornato correttamente
  const actualName = userProfile.data[0].name;
  if (actualName !== expectedName) {
    throw new Error(`Expected name to be "${expectedName}" but found "${actualName}"`);
  }

  // Verifica che corrisponda al nome che abbiamo inviato nell'update
  if (actualName !== updatedName) {
    throw new Error(`Name was not updated correctly. Expected "${updatedName}" but found "${actualName}"`);
  }

  // Verifica che il nome sia effettivamente cambiato rispetto a quello originale
  if (actualName === originalName) {
    throw new Error(`Name was not changed from original value "${originalName}"`);
  }
});