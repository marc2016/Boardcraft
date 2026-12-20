# link-cards Specification

## Purpose

Link cards on boards (#390): a card for a web page with its title, description, site icon and preview picture, read once and safely by the server, and opened in a new tab.

## Requirements

### Requirement: Adding a link card
The web app SHALL let editors add a link card from the toolbar entry "Link", which asks for a web address, and by pasting text that is, as a whole, a single http or https address while no text is being typed. A pasted address of a video SHALL still become a video. The new card SHALL be placed in the middle of the view, selected.

#### Scenario: Adding by the toolbar
- **WHEN** an editor chooses "Link" and enters `https://example.com/article`
- **THEN** a link card for that address appears in the middle of the view, selected

#### Scenario: Adding by paste
- **WHEN** an editor pastes `https://example.com/article` onto the board
- **THEN** a link card for that address appears

#### Scenario: Not an address
- **WHEN** an editor enters `ftp://example.com` or `hello` in the dialog
- **THEN** the dialog says that only web addresses can be added and no card appears

### Requirement: The server fetches the preview
The server SHALL read the linked page once when a card is added or its address changed, and SHALL take the title, description, site name, preview picture and site icon from its Open Graph and Twitter card data, falling back to the page title and the host name. The preview picture SHALL be kept as an image of the board and the icon as a small PNG in the card, so that browsers never load the linked site to show it.

#### Scenario: Page with Open Graph data
- **WHEN** a card is added for a page with `og:title`, `og:description`, `og:site_name` and `og:image`
- **THEN** the card shows that title, description, site name and picture, and the picture is served by Boardcraft

### Requirement: No requests into the internal network
The server SHALL connect only to public addresses on ports 80 and 443, checking every address a name resolves to and connecting only to those, SHALL follow at most four redirects with the same checks, and SHALL stop after 5 seconds and after 1 MB of page, 2 MB of picture and 200 KB of icon.

#### Scenario: Address in the internal network
- **WHEN** a card is added for `http://127.0.0.1/`, `http://169.254.169.254/` or a name that resolves to a private address
- **THEN** the server makes no request to it and the card shows the fallback

#### Scenario: Redirect into the internal network
- **WHEN** a public page redirects to a private address
- **THEN** the server does not follow the redirect and the card shows the fallback

### Requirement: Fallback without preview data
A card whose page gave no title SHALL show the domain as its title and the address below it. Fetching MAY be turned off for an instance; then every new card shows the fallback.

#### Scenario: Page without data
- **WHEN** a card is added for a page that cannot be reached
- **THEN** the card is still added and shows the domain and the address

### Requirement: Opening a link
Every link card SHALL show a button that opens its address in a new tab, without giving the opened page access to the board (`noopener`, `noreferrer`), for everybody who can see the board, viewers and guests included.

#### Scenario: Opening
- **WHEN** a viewer activates the open button of a card
- **THEN** the address opens in a new tab and the board stays as it is

### Requirement: Changing the address
Editors SHALL be able to change a card's address from the selection bar or with a double click or double tap on the card. The preview SHALL be fetched again and the card's data replaced as one change that can be undone.

#### Scenario: Editing
- **WHEN** an editor changes a card's address to another page
- **THEN** the card shows the new page's preview, and undo brings back the old card

### Requirement: Link cards are checked by the server
The server SHALL accept a link element only with an http or https address of at most 2,000 characters without user information, texts within their limits, a preview picture that is an image of the same board or null, and an icon that is a PNG data address of at most 8 KB or null.

#### Scenario: Script address refused
- **WHEN** a client sends a link element with the address `javascript:alert(1)`
- **THEN** the server refuses the change

### Requirement: Link cards in pictures, exports and copies
Link cards SHALL be drawn with their pictures in the board picture, the overview preview and PNG and PDF export, and their preview pictures SHALL be kept, copied and exported like those of image elements.

#### Scenario: Export
- **WHEN** a member exports a board with a link card as PNG
- **THEN** the card with its picture, title and description is part of the picture

#### Scenario: Copied board
- **WHEN** a board with a link card is copied or saved as a board file and imported
- **THEN** the copy's card shows its picture and icon
