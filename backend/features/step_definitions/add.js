const { Given, When, Then } = require('@cucumber/cucumber');
const CryptoJS = require('crypto-js');
const assert = require('assert');
const fetch = require('node-fetch');

let response;
let user = { email: 'test@example.com', password: CryptoJS.SHA256("password123").toString() };
let session = {};
let proj_id;
let added;

Given('a User with Admin rights on a project', async function () {
  // Login utente
  response = await fetch("http://127.0.0.1:5050/user/login", {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: user.email,
      password: user.password
    })
  });

  if (!response.ok) {
    throw new Error(`Login failed with status: ${response.status}`);
  }

  // Estrai sessione
  const setCookie = response.headers.get('set-cookie');
  if (!setCookie) {
    throw new Error('No session cookie received from login');
  }
  session = setCookie.split(';')[0];

  // Ottieni lista progetti
  response = await fetch("http://127.0.0.1:5050/project/list", {
    method: 'GET',
    headers: { 'Content-Type': 'application/json', 'Cookie': session }
  });

  if (!response.ok) {
    throw new Error(`Failed to get project list: ${response.status}`);
  }

  const projectsData = await response.json();
  if (!projectsData.data || !Array.isArray(projectsData.data)) {
    throw new Error('Invalid projects data received');
  }

  // Trova progetto "Test"
  const testProject = projectsData.data.find(project => project.name === "Test");
  if (!testProject) {
    throw new Error('Test project not found');
  }
  proj_id = testProject.ID;

  // Verifica accesso admin al progetto
  response = await fetch("http://127.0.0.1:5050/project-manager/" + proj_id, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json', 'Cookie': session }
  });

  if (!response.ok) {
    throw new Error(`Failed to access project manager: ${response.status}`);
  }

  const projectData = await response.json();
  if (!projectData.data || !Array.isArray(projectData.data) || projectData.data.length === 0) {
    throw new Error('No project data received');
  }

  const project = projectData.data[0];
  if (!project.roles || !project.roles[user.email] || project.roles[user.email] !== 'admin') {
    throw new Error('User does not have admin rights on this project');
  }
});

When('the user adds a new user to the project {string} with email {string}', async function (projectName, userEmail) {
  // Aggiungi utente al progetto
  response = await fetch("http://127.0.0.1:5050/project-manager/" + proj_id, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': session
    },
    body: JSON.stringify({
      add_user: [userEmail]
    })
  });

  if (!response.ok) {
    throw new Error(`Failed to add user to project: ${response.status}`);
  }

  const addUserResponse = await response.json();
  if (!addUserResponse || addUserResponse.error) {
    throw new Error(`Add user failed: ${addUserResponse?.error || 'Unknown error'}`);
  }

  added = userEmail;

  // Aggiorna ruolo utente ad admin
  const updateRolePayload = {
    update_role: {
      [userEmail]: "admin"
    }
  };

  response = await fetch("http://127.0.0.1:5050/project-manager/" + proj_id, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': session
    },
    body: JSON.stringify(updateRolePayload)
  });

  if (!response.ok) {
    throw new Error(`Failed to update user role: ${response.status}`);
  }

  const updateRoleResponse = await response.json();
  if (!updateRoleResponse || updateRoleResponse.error) {
    throw new Error(`Update role failed: ${updateRoleResponse?.error || 'Unknown error'}`);
  }
});

Then('the user should be added to the project', async function () {
  // Ottieni dati aggiornati del progetto
  response = await fetch("http://127.0.0.1:5050/project-manager/" + proj_id, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': session
    }
  });

  if (!response.ok) {
    throw new Error(`Failed to get updated project data: ${response.status}`);
  }

  const projectData = await response.json();
  
  // Validazione struttura response
  if (!projectData.data || !Array.isArray(projectData.data) || projectData.data.length === 0) {
    throw new Error('No project data found in response');
  }

  const project = projectData.data[0];

  // Validazione presenza array users
  if (!project.users || !Array.isArray(project.users)) {
    throw new Error('Users array not found in project data');
  }

  // Validazione presenza oggetto roles
  if (!project.roles || typeof project.roles !== 'object') {
    throw new Error('Roles object not found in project data');
  }

  // Verifica che l'utente sia presente nell'array users
  const userExists = project.users.some(user => user.email === added);
  if (!userExists) {
    throw new Error(`User ${added} was not found in the project users list`);
  }

  // Verifica che l'utente abbia il ruolo admin
  const userRole = project.roles[added];
  if (userRole !== 'admin') {
    throw new Error(`User ${added} does not have admin role. Current role: ${userRole || 'none'}`);
  }
});