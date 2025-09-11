Feature: User Login

  Scenario: Successful login
    Given a registered user with email "test@example.com" and password "password123"
    When the user logs in with email "test@example.com" and password "password123"
    Then the login should be successful

