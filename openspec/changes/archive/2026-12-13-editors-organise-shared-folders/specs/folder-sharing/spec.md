## ADDED Requirements

### Requirement: Editors create in a shared folder

A person a folder is shared with as an editor, directly or through a folder around
it, SHALL be able to create boards and folders in it. What they create SHALL belong
to the owner of the folder and SHALL be shared like everything else in the folder.
Viewers SHALL NOT create anything in a shared folder.

#### Scenario: Editor creates a board

- **WHEN** Grace, an editor of Ada's shared folder "Clients", creates the board "Kickoff" in it
- **THEN** Ada owns "Kickoff", Grace is an editor of it through the folder and every viewer of the folder sees it

#### Scenario: Viewer is refused

- **WHEN** a viewer of the folder tries to create a board or folder in it
- **THEN** the request is refused

### Requirement: Editors arrange a shared folder

An editor of a shared folder SHALL be able to rename and move the folders inside it
and move its boards, to folders of the same owner they may organise. The folder that
was shared itself SHALL stay the owner's to rename, move, share and delete, and
nothing SHALL be moved out to the owner's top level. A board of the editor's own
SHALL NOT be filed into the folder of somebody else.

#### Scenario: Board moved inside the shared folder

- **WHEN** an editor moves a board of the shared folder into a folder inside it
- **THEN** the board lies there for the owner and for everybody the folder is shared with

#### Scenario: The shared folder itself

- **WHEN** an editor tries to rename the folder that was shared with them
- **THEN** the request is refused
