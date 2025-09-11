Feature: Update User

Scenario: Update User
  Given a registered user name "Test"
  And the user updates their Name to "TestUser"
  Then the user's name should be updated to "TestUser"