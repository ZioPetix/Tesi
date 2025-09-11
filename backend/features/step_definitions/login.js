const { Given, When, Then } = require('@cucumber/cucumber');
const CryptoJS = require('crypto-js');
const assert = require('assert');
const fetch = require('node-fetch');
let response;
let user = {};


Given('a registered user with email {string} and password {string}', async function (email, password) {
  user.email = email;
  user.password = CryptoJS.SHA256(password).toString();
  
  // Invia la password crittografata durante la registrazione
  await fetch('http://127.0.0.1:5050/user/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ 
      email, 
      password: user.password,  // Usa la password crittografata
      name: 'Test', 
      surname: 'User' 
    })
  });
});

When('the user logs in with email {string} and password {string}', async function (email, password) {
  // Critta la password prima di inviarla
  const hashedPassword = CryptoJS.SHA256(password).toString();
  
  response = await fetch('http://127.0.0.1:5050/user/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ 
      email, 
      password: hashedPassword  // Usa la password crittografata
    })
  });
  response = await response.json();
});

Then('the login should be successful', function () {
  assert.strictEqual(response.ok, true);
});

Then('the login should fail', function () {
  assert.strictEqual(response.ok, false);
});

Then('the response should contain {string}: {string}', function (key, value) {
  assert.strictEqual(String(response[key]), value);
});

