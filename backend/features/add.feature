Feature: Add User to Project
    Scenario: Add User to Project
        Given a User with Admin rights on a project
        When the user adds a new user to the project "Test" with email "ciao@ciao.com"
        Then the user should be added to the project