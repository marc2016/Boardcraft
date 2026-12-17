# user-accounts Specification

## Purpose

Defines how people get an account in Boardcraft, how they sign in and out, how they regain access, and how they manage their own account.

## Requirements

### Requirement: Registration with email and password
Boardcraft SHALL let a person create an account with an email address, a display name and a password, as long as registration is open. The email address SHALL be unique among accounts, compared without regard to letter case. A password SHALL have at least 10 characters.

#### Scenario: Successful registration
- **WHEN** a person registers with an unused email address, a name and a password of at least 10 characters, and email delivery is not configured
- **THEN** the account is created
- **AND** the person is signed in

#### Scenario: Email address already in use
- **WHEN** a person registers with an email address that an account already uses, in any letter case
- **THEN** no account is created and the person is told that the address is already in use

#### Scenario: Password too short
- **WHEN** a person registers with a password shorter than 10 characters
- **THEN** no account is created and the person is told the minimum length

#### Scenario: Registration is closed
- **WHEN** registration is closed and a person tries to register
- **THEN** no account is created
- **AND** the sign-in page offers no way to register

### Requirement: The first account becomes administrator
The first account that is created in a Boardcraft instance SHALL be an administrator. While no account exists, registration SHALL be open regardless of the registration setting.

#### Scenario: First registration
- **WHEN** a person registers and no account exists yet
- **THEN** the new account is an administrator

#### Scenario: Later registrations
- **WHEN** a person registers and an account already exists
- **THEN** the new account is not an administrator

### Requirement: Email address confirmation when email delivery is configured
When email delivery is configured, an email address SHALL be confirmed through a link sent to it before it can be used to sign in. The link SHALL work once and for 24 hours. When email delivery is not configured, addresses SHALL be usable without confirmation.

#### Scenario: Registration with email delivery
- **WHEN** a person registers and email delivery is configured
- **THEN** the account is created, a message with a confirmation link is sent to the address, and the person is not signed in
- **AND** the person is told to confirm the address

#### Scenario: Signing in before confirming
- **WHEN** a person signs in with correct credentials for an account whose address is not confirmed
- **THEN** the sign-in is refused, the person is told that the address must be confirmed, and can ask for the message to be sent again

#### Scenario: Confirming the address
- **WHEN** a person opens a valid confirmation link
- **THEN** the address is confirmed and the person can sign in

#### Scenario: Link no longer valid
- **WHEN** a person opens a confirmation link that was used already or is older than 24 hours
- **THEN** the address is not confirmed and the person is told that the link is no longer valid

#### Scenario: Without email delivery
- **WHEN** a person registers and email delivery is not configured
- **THEN** no confirmation is required

### Requirement: Sign-in with email and password
Boardcraft SHALL sign a person in who presents the email address and password of an account. A failed attempt SHALL NOT reveal whether the address belongs to an account.

#### Scenario: Correct credentials
- **WHEN** a person submits the email address and password of an account
- **THEN** the person is signed in as that account

#### Scenario: Wrong credentials
- **WHEN** a person submits an unknown email address, or a known one with a wrong password
- **THEN** the person is not signed in and sees the same message in both cases

### Requirement: Signed-in state
A signed-in state SHALL be kept in a session identified by a cookie that scripts cannot read, that is not sent with requests from other sites that change data, and that is restricted to HTTPS when the instance's public address uses HTTPS. The session SHALL survive a restart of the server part and SHALL end when the person signs out.

#### Scenario: Reload keeps the session
- **WHEN** a signed-in person reloads the page
- **THEN** the person is still signed in

#### Scenario: Server restart keeps the session
- **WHEN** the server part restarts while a person is signed in
- **THEN** the person is still signed in afterwards

#### Scenario: Signing out
- **WHEN** a signed-in person signs out
- **THEN** the session ends and the sign-in page is shown
- **AND** requests with the old session cookie are treated as not signed in

### Requirement: The API requires a signed-in user
Every API endpoint SHALL require a signed-in user, except those needed before signing in: the version report, the description of the current session and the endpoints for registration, sign-in, email confirmation and password reset. Requests that change data SHALL be accepted only from the web app's own origin.

#### Scenario: Request without a session
- **WHEN** a client without a session requests an API endpoint that is not public
- **THEN** the response has status 401

#### Scenario: Public endpoints
- **WHEN** a client without a session requests `GET /api/info`
- **THEN** the response has status 200

#### Scenario: Forged request from another site
- **WHEN** a request that changes data arrives with a valid session cookie but without the proof that it comes from the web app
- **THEN** it is refused with status 403 and nothing is changed

### Requirement: Protection against guessing passwords
Boardcraft SHALL limit failed password sign-ins. After 5 failed attempts for the same email address within 15 minutes, further password sign-ins for that address SHALL be refused until the oldest of those attempts is 15 minutes old. After 20 failed attempts from the same client address within 15 minutes, further password sign-ins from that address SHALL be refused in the same way. The limit SHALL NOT affect signing in with a passkey or through the OIDC provider.

#### Scenario: Too many failed attempts for one account
- **WHEN** 5 sign-ins with a wrong password were made for one email address within 15 minutes and a sixth follows with the correct password
- **THEN** the sixth is refused and the person is told to try again later

#### Scenario: Limit expires
- **WHEN** the failed attempts for an email address are older than 15 minutes
- **THEN** a sign-in with the correct password succeeds

#### Scenario: Passkey is not affected
- **WHEN** password sign-in is blocked for an email address and its owner signs in with a passkey
- **THEN** the sign-in succeeds

### Requirement: Passkeys
A signed-in person SHALL be able to add passkeys to the account, to see them with a name, the date they were added and the date they were last used, and to remove them. Boardcraft SHALL offer to add a passkey right after registration with a password. A person SHALL be able to sign in with a passkey without typing an email address or a password.

#### Scenario: Offer after registration
- **WHEN** a person has registered with a password and is signed in for the first time
- **THEN** Boardcraft offers to set up a passkey, and the person can accept or skip

#### Scenario: No offer after registering with a passkey
- **WHEN** a person has registered with a passkey and is signed in for the first time
- **THEN** Boardcraft does not offer to set up a passkey

#### Scenario: Adding a passkey
- **WHEN** a signed-in person adds a passkey and completes the browser's dialog
- **THEN** the passkey appears in the account's list with the name the person gave it

#### Scenario: Signing in with a passkey
- **WHEN** a person chooses to sign in with a passkey and confirms with a passkey that belongs to an account
- **THEN** the person is signed in as that account

#### Scenario: Removed passkey
- **WHEN** a person removes a passkey and later tries to sign in with it
- **THEN** the sign-in is refused

#### Scenario: Browser without passkey support
- **WHEN** the browser does not support passkeys
- **THEN** the web app does not offer them and the other ways to sign in keep working

### Requirement: Optional sign-in through an OIDC provider
When an OIDC provider is configured, Boardcraft SHALL offer to sign in through it. On the first sign-in of a person, an account SHALL be created with the name and email address the provider reports, also when registration is closed. When no provider is configured, Boardcraft SHALL NOT offer this way to sign in.

#### Scenario: Provider not configured
- **WHEN** no OIDC provider is configured
- **THEN** the sign-in page shows no button for it

#### Scenario: First sign-in through the provider
- **WHEN** a person signs in through the provider for the first time and no account uses the reported email address
- **THEN** an account is created with the reported name and email address, the address counts as confirmed, and the person is signed in

#### Scenario: Later sign-ins
- **WHEN** a person signs in through the provider again
- **THEN** the person is signed in as the same account, even if the email address at the provider or in Boardcraft has changed since

#### Scenario: Provider reports no email address
- **WHEN** a person signs in through the provider for the first time and the provider reports no email address
- **THEN** no account is created and the person is told why

### Requirement: An OIDC identity is never linked to an existing account automatically
When a person signs in through the OIDC provider for the first time and an account already uses the reported email address, Boardcraft SHALL refuse the sign-in and SHALL NOT connect the two. A signed-in person SHALL be able to connect the provider to the account in the account settings, and to disconnect it as long as another way to sign in remains.

#### Scenario: Email address already has an account
- **WHEN** a person signs in through the provider for the first time and an account already uses the reported email address
- **THEN** the person is not signed in and no account is changed
- **AND** the person is told to sign in the usual way and connect the provider in the account settings

#### Scenario: Connecting in the account settings
- **WHEN** a signed-in person connects the provider in the account settings and completes the sign-in at the provider
- **THEN** later sign-ins through the provider lead to this account

#### Scenario: Identity already connected elsewhere
- **WHEN** a signed-in person tries to connect a provider identity that is already connected to another account
- **THEN** nothing is changed and the person is told so

#### Scenario: Disconnecting the last way in
- **WHEN** an account has neither a password nor a passkey and its owner tries to disconnect the provider
- **THEN** the request is refused

### Requirement: Password reset
A person who forgot the password SHALL be able to set a new one through a reset link that works once. When email delivery is configured, the person SHALL be able to request the link for an email address, and the answer SHALL be the same whether or not the address belongs to an account. When email delivery is not configured, the web app SHALL tell the person to ask an administrator for a link. Setting a new password through a link SHALL end all sessions of the account.

#### Scenario: Requesting a link by email
- **WHEN** email delivery is configured and a person requests a reset for the address of an account
- **THEN** a message with a reset link is sent to that address
- **AND** the link works for 1 hour

#### Scenario: Link sent by email confirms the address
- **WHEN** a person whose email address is not confirmed yet sets a new password through a link that was sent by email
- **THEN** the email address counts as confirmed

#### Scenario: Unknown address
- **WHEN** a person requests a reset for an address that no account uses
- **THEN** no message is sent and the person sees the same confirmation as for a known address

#### Scenario: Setting a new password
- **WHEN** a person opens a valid reset link and enters a new password of at least 10 characters
- **THEN** the new password is in effect, the old one is not, and all sessions of the account have ended

#### Scenario: Account without a password
- **WHEN** the owner of an account that has no password, for example one registered with a passkey, sets a password through a valid reset link
- **THEN** the account has that password and the person can sign in with it, and its passkeys keep working

#### Scenario: Link no longer valid
- **WHEN** a person opens a reset link that was used already or has expired
- **THEN** the password is not changed and the person is told that the link is no longer valid

#### Scenario: Without email delivery
- **WHEN** email delivery is not configured and a person opens the "forgot password" page
- **THEN** the page says that an administrator can create a reset link, and offers no form to request one

### Requirement: Managing the own account
A signed-in person SHALL be able to change the display name, the email address and the password of the account. Changing the email address or the password SHALL require the current password when the account has one. An account without a password SHALL be able to set one. When email delivery is configured, a new email address SHALL take effect only after it was confirmed through a link sent to it. Changing the password SHALL end all other sessions of the account.

#### Scenario: Changing the name
- **WHEN** a signed-in person saves a new display name
- **THEN** the new name is shown in the sidebar and stored with the account

#### Scenario: Changing the password
- **WHEN** a signed-in person enters the current password and a new one of at least 10 characters
- **THEN** the new password is in effect and other sessions of the account have ended, while the current one continues

#### Scenario: Wrong current password
- **WHEN** a signed-in person enters a wrong current password to change the password or the email address
- **THEN** nothing is changed and the person is told that the current password is wrong

#### Scenario: Changing the email address without email delivery
- **WHEN** email delivery is not configured and a signed-in person changes the email address to an unused one
- **THEN** the new address is in effect immediately

#### Scenario: Changing the email address with email delivery
- **WHEN** email delivery is configured and a signed-in person changes the email address
- **THEN** a confirmation link is sent to the new address and the old address stays in effect until the link is opened

#### Scenario: New address already in use
- **WHEN** a signed-in person changes the email address to one that another account uses
- **THEN** nothing is changed and the person is told that the address is already in use

### Requirement: Passwords and links are stored safely
Boardcraft SHALL store passwords only as salted hashes made for password storage, and SHALL store the secret part of reset and confirmation links only as a hash. Neither SHALL appear in logs or API responses, except the link that an administrator has just generated.

#### Scenario: Database content
- **WHEN** an operator reads the database after accounts were created and links were sent
- **THEN** it contains no password and no usable link in plain text

### Requirement: A disabled account cannot be used
Boardcraft SHALL NOT sign a person in to a disabled account, whichever way the person uses: password, passkey or OIDC provider. The person SHALL be told that the account is disabled. A wrong password SHALL still give the same answer as for an unknown address. A session of a disabled account SHALL be treated as not signed in.

#### Scenario: Password
- **WHEN** a person submits the email address and the correct password of a disabled account
- **THEN** the person is not signed in and is told that the account is disabled

#### Scenario: Wrong password
- **WHEN** a person submits the email address of a disabled account with a wrong password
- **THEN** the answer is the same as for an unknown address

#### Scenario: Passkey
- **WHEN** a person uses a passkey of a disabled account
- **THEN** the person is not signed in and is told that the account is disabled

#### Scenario: OIDC provider
- **WHEN** a person whose account is disabled signs in at the OIDC provider
- **THEN** the sign-in page is shown with the message that the account is disabled

#### Scenario: Password reset
- **WHEN** a person sets a new password for a disabled account through a reset link
- **THEN** the account stays disabled

### Requirement: Registration with a passkey
Boardcraft SHALL let a person create an account with an email address, a display name and a passkey, without a password, as long as registration is open. The same rules as for registration with a password SHALL apply to the email address, the name, the first account and the confirmation of the address. The account SHALL be created only when the passkey has been accepted, and SHALL then have this passkey and no password.

#### Scenario: Successful registration with a passkey
- **WHEN** a person registers with an unused email address, a name and a passkey created in the browser's dialog, and email delivery is not configured
- **THEN** the account is created without a password, the passkey appears in its list of passkeys
- **AND** the person is signed in

#### Scenario: Signing in later
- **WHEN** a person who registered with a passkey signs out and later signs in with that passkey
- **THEN** the person is signed in as that account

#### Scenario: Passkey dialog cancelled
- **WHEN** a person starts registering with a passkey and closes the browser's dialog without creating one
- **THEN** no account is created, and the email address stays free to register

#### Scenario: Email address already in use
- **WHEN** a person starts registering with a passkey with an email address that an account already uses, in any letter case
- **THEN** the browser's dialog is not opened, no account is created and the person is told that the address is already in use

#### Scenario: Address taken in the meantime
- **WHEN** a person creates the passkey, but another account was registered with the same address after the dialog was opened
- **THEN** no account is created and the person is told that the address is already in use

#### Scenario: Registration is closed
- **WHEN** registration is closed and a person tries to register with a passkey
- **THEN** no account is created

#### Scenario: First account
- **WHEN** a person registers with a passkey and no account exists yet
- **THEN** the new account is an administrator

#### Scenario: Registration with a passkey and email delivery
- **WHEN** a person registers with a passkey and email delivery is configured
- **THEN** the account is created with the passkey, a message with a confirmation link is sent to the address, and the person is not signed in
- **AND** after the address was confirmed, the person can sign in with the passkey

### Requirement: An account keeps a way to sign in
Boardcraft SHALL NOT let a person remove the last way to sign in to the own account. Ways to sign in are a password, a passkey and a connected OIDC provider.

#### Scenario: Removing the last passkey without a password
- **WHEN** an account has one passkey, no password and no connected OIDC provider, and its owner tries to remove the passkey
- **THEN** the passkey is not removed and the person is told to set a password or add another passkey first

#### Scenario: Removing a passkey when another way remains
- **WHEN** an account has a password, or another passkey, or a connected OIDC provider, and its owner removes a passkey
- **THEN** the passkey is removed

#### Scenario: Removing the password without another way
- **WHEN** an account has a password, no passkey and no connected OIDC provider, and its owner tries to remove the password
- **THEN** the password is not removed and the person is told to add a passkey first

### Requirement: Removing the password
A signed-in person SHALL be able to remove the password of the own account when the account keeps another way to sign in: a passkey or a connected OIDC provider. Removing it SHALL require the current password and SHALL end all other sessions of the account. The account SHALL then be able to set a password again.

#### Scenario: Removing the password with a passkey
- **WHEN** a signed-in person whose account has a passkey enters the current password and removes the password
- **THEN** the account has no password, signing in with the old password is refused, and the other sessions of the account have ended while the current one continues
- **AND** signing in with the passkey still works

#### Scenario: Wrong current password
- **WHEN** a signed-in person tries to remove the password with a wrong current password
- **THEN** nothing is changed and the person is told that the current password is wrong

#### Scenario: Setting a password again
- **WHEN** a person has removed the password and later sets a new one of at least 10 characters
- **THEN** the new password is in effect

### Requirement: Deleting the own account
A signed-in person SHALL be able to delete the own account from the settings, after typing the account's email address to confirm. The account, its ways to sign in, its sessions, its folders and its memberships SHALL be removed, and what the person drew on other boards SHALL stay. Before deleting, the web app SHALL say how many owned boards will be handed over and how many deleted.

#### Scenario: Deleting
- **WHEN** a person opens "Delete account…" in the settings, types the own email address and confirms
- **THEN** the account is gone, every session of it has ended, and the web app shows the sign-in page with the note that the account was deleted

#### Scenario: Wrong confirmation
- **WHEN** a request deletes the own account with an email address that is not the account's
- **THEN** the request is refused and nothing changes

### Requirement: Owned boards of a deleted own account
When a person deletes the own account, each board the person owns together with another owner SHALL stay with the other owners. Each board the person owns alone that is not in the trash and has other members SHALL get a new owner: the editor who was added first, otherwise the viewer who was added first. Every other board the person owns SHALL be deleted for good.

#### Scenario: Shared board
- **WHEN** a person who owns a board with an editor and a viewer deletes the own account
- **THEN** the editor is the owner of that board and the viewer keeps the role

#### Scenario: Co-owned board
- **WHEN** a person who owns a board together with another owner deletes the own account
- **THEN** the board stays, the other owner is its only owner, and the other members keep their roles

#### Scenario: Board of one's own
- **WHEN** a person who owns a board without other members deletes the own account
- **THEN** that board no longer exists

#### Scenario: Board in the trash
- **WHEN** a person deletes the own account while a shared board of theirs is in the trash
- **THEN** that board is deleted for good

### Requirement: The last administrator cannot delete the own account
An administrator SHALL be able to delete the own account only while another administrator exists who is not disabled.

#### Scenario: Last administrator
- **WHEN** the only administrator opens "Delete account…"
- **THEN** the dialog explains that another administrator is needed first and offers no way to delete, and a request to delete is refused

### Requirement: Profile picture

A signed-in person SHALL be able to set, change and remove a profile picture in the
profile settings. After choosing an image file they SHALL choose the section that is
kept by moving and zooming it, with the pointer or the keyboard, before it is saved.
The picture SHALL be shown in a circle.

#### Scenario: Choosing a section

- **WHEN** a person chooses a photo, zooms in, moves it and saves
- **THEN** the chosen square section becomes their profile picture

#### Scenario: Removing

- **WHEN** a person removes their picture
- **THEN** their initials are shown again everywhere

### Requirement: The picture replaces the initials

Wherever the web app shows a person's initials in an avatar (the account menu, the
members of a board and the people on a board), it SHALL show their profile picture
instead when they have one, and the initials while it loads or if it cannot be loaded.
Pictures SHALL be visible to everybody signed in and to nobody else.

#### Scenario: On a shared board

- **WHEN** a person with a picture opens a board that others have open
- **THEN** the others see the picture in the list of people on the board

### Requirement: Pictures the server takes

The server SHALL take as profile picture only a PNG, JPEG, GIF or WebP image of at most
512 KB and at most 1024 pixels on each side, and SHALL refuse anything else.

#### Scenario: An SVG

- **WHEN** a person sends an SVG file as their picture
- **THEN** the server refuses it and the picture stays as it was

### Requirement: Disposable email addresses are refused
Boardcraft SHALL refuse an address whose domain, or a domain above it, is in the pool of disposable email domains, whenever an address is set: at registration, when a person changes the own address, and when an administrator creates an account or changes its address.

#### Scenario: Registering with a throwaway address
- **WHEN** somebody registers with an address of a disposable email service
- **THEN** no account is created and the person is asked for a regular email address

#### Scenario: Subdomain of a listed domain
- **WHEN** somebody registers with an address at a subdomain of a listed domain
- **THEN** the registration is refused as well

#### Scenario: Changing to a throwaway address
- **WHEN** a signed-in person changes the own address to one of a disposable email service
- **THEN** the change is refused and the address stays as it was

#### Scenario: Pool of domains
- **WHEN** Boardcraft decides whether a domain is disposable
- **THEN** it uses the list of known disposable domains bundled with it and refreshed daily from its source, plus the domains administrators added, minus the domains they allowed

#### Scenario: Existing account
- **WHEN** an account already has an address whose domain is added to the pool later
- **THEN** the account keeps the address and its owner can still sign in

#### Scenario: Source not reachable
- **WHEN** the server cannot fetch the list from its source
- **THEN** it keeps the list it has and keeps refusing the domains on it
