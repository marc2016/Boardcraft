# ranking-elements Specification

## Purpose

Rankings (#391): a numbered list of entries that people sort together, or each on their own with a combined result by average place, named or anonymous, with highlighted top places and freezing.

## Requirements

### Requirement: Placing a ranking
An editor SHALL be able to place a ranking with the tool "Ranking" (key R). A new ranking SHALL be blue, sorted together (not own rankings), highlight three places, and hold three empty entries. A ranking SHALL show a title and a numbered list of its entries, places 1, 2, 3 and so on.

#### Scenario: Placing a ranking
- **WHEN** an editor chooses Ranking and clicks on the board
- **THEN** a ranking with three empty entries numbered 1 to 3 lies there, open for writing its title

### Requirement: Writing entries
A double click on a ranking, or Enter while it is selected, SHALL open it for writing, like a to-do list: the title and each entry are fields; Enter adds an entry below, Backspace on an empty entry removes it, Alt+Up and Alt+Down move the entry. A ranking SHALL hold at most 50 entries of at most 200 characters, and a title of at most 80. Writing SHALL NOT be possible on a frozen or locked ranking. Each added, removed or moved entry, and what was typed into one, SHALL be one step of undo.

#### Scenario: Adding an entry
- **WHEN** Ada types "Pricing" into the last entry and presses Enter
- **THEN** a new empty entry follows it, with the cursor in it

### Requirement: Dropping a note in
When a drag of a single sticky note ends with the pointer over a ranking that an editor can write, the note SHALL be removed and an entry with its text and colour SHALL be added where it was dropped. One undo SHALL bring the note back and take the entry away.

#### Scenario: A note becomes an entry
- **WHEN** Ada drags a yellow note "Search" onto the second row of a ranking and lets go
- **THEN** the note is gone and "Search" is the entry on place 2, with a yellow strip

### Requirement: Sorting together
Everybody who can edit SHALL sort a ranking by pressing an entry and dragging it up or down; letting go SHALL put it where the line shows. The press SHALL NOT select the ranking; a press without moving SHALL select it. Each move SHALL be sent as the move of one entry, after the entry above it, and the server SHALL make it to the list as stored, so that moves of different entries by different people at the same time all take effect. Viewers SHALL NOT sort. A locked ranking SHALL still be sorted.

#### Scenario: Moving an entry
- **WHEN** Ada drags the entry on place 3 above the entry on place 1
- **THEN** it is on place 1 for everybody, and the others moved down one place

#### Scenario: Two moves at once
- **WHEN** Ada moves entry C to the top while Bob moves entry E above entry D at the same moment
- **THEN** both moves are in the list

### Requirement: Own rankings
For one selected ranking, the settings SHALL offer "Everyone sorts on their own". Then each person who can edit SHALL sort their own order of the same entries, which starts as the shared order, and each viewer SHALL choose with a chip in the header between their own order ("Mine") and the result. Only the person SHALL change their own order; "Take back my order" SHALL remove it; "Take all back" SHALL remove all own orders.

#### Scenario: Viewing one's own order
- **WHEN** Ada has sorted her own order and switches the chip to "Result"
- **THEN** she sees the combined order, which she cannot drag

### Requirement: The combined result
The result SHALL order the entries by their average place over all own orders, ties by the shared order, and show each entry's average and how many people sorted. Entries an own order lacks SHALL count after its other entries, in the shared order.

#### Scenario: The combined order
- **WHEN** Ada orders A, B, C and Bob orders B, A, C
- **THEN** the result is A, B, C with averages 1.5, 1.5 and 3, and says 2 people sorted

### Requirement: Named or anonymous own rankings
Own rankings SHALL be anonymous unless the settings say "Show names". On a named ranking, an own order SHALL carry the display name of its person, and the result SHALL list who sorted. On an anonymous ranking, the pointer of a person SHALL be hidden from the others while it is on or near the ranking, the ranking SHALL never be shown to the others as selected by someone, and the board's history SHALL name nobody for a change of an own order.

#### Scenario: Sorting anonymously
- **WHEN** Ada sorts her own order on an anonymous ranking
- **THEN** Bob sees the result change, but not Ada's pointer on the ranking, and the time machine names nobody for it

### Requirement: Highlighted places and freezing
Places up to the number set in the settings (0 to 10, default 3) SHALL be highlighted with a filled badge in the ranking's colour. "Freeze order" SHALL stop sorting, writing and adding entries for everybody, show a snowflake, and show the result to everybody, until "Thaw" is chosen. The server SHALL refuse changes of a frozen ranking.

#### Scenario: Freezing
- **WHEN** Ada freezes a ranking and Bob tries to drag an entry
- **THEN** nothing moves

### Requirement: Showing rankings
Rankings SHALL be drawn in the board picture, the PNG and PDF export, the minimap and the time machine, always with the result. Their name for screen readers SHALL give the title, the number of entries and the first place.

#### Scenario: Exporting
- **WHEN** Ada exports a board with an own ranking as PNG while she looks at her own order
- **THEN** the picture shows the result

### Requirement: Checking rankings on the server
The server SHALL check a ranking's data: at most 50 entries, entry text at most 200 characters, title at most 80, highlighted places 0 to 10, own orders only of entry ids, and at most 500 own orders. A put of a ranking that is on the board SHALL keep the stored entries and own orders; a copy SHALL start without own orders.

#### Scenario: A copy
- **WHEN** Ada copies a ranking with three own orders
- **THEN** the copy has the same entries and no own orders
