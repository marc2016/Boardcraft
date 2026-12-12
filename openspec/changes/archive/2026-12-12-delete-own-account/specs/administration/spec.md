## MODIFIED Requirements

### Requirement: An administrator cannot lock the instance
An administrator SHALL NOT be able to disable or delete the own account or to take the administrator role away from it through the administration. The web app SHALL NOT offer these actions for the own account there. Deleting the own account from the settings follows the requirements of the own account, which keep the last administrator.

#### Scenario: Own account through the API
- **WHEN** an administrator requests to disable, to delete or to remove the role of the own account through the administration
- **THEN** the request is refused and nothing changes

#### Scenario: Own account in the web app
- **WHEN** an administrator opens the actions of the own account in the administration
- **THEN** only the password reset link is offered
