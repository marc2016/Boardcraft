# element-groups Specification

## Purpose

Defines groups: elements that editors tie together so that they are selected, moved, copied and deleted as one, while each of them can still be changed on its own.

## Requirements

### Requirement: Grouping and ungrouping
An editor or the owner SHALL be able to group two or more selected elements and to ungroup a selection, from the bar at the selection, from the selection's context menu and with Ctrl+G and Ctrl+Shift+G (⌘G and ⌘⇧G on Apple devices). Grouping and ungrouping SHALL be shared with everybody on the board and SHALL each be one step that can be undone. Viewers SHALL NOT be able to group or ungroup.

#### Scenario: Grouping three notes
- **WHEN** an editor selects three notes and presses Ctrl+G
- **THEN** the three notes form a group for everybody who has the board open, also after reloading

#### Scenario: Ungrouping
- **WHEN** an editor selects a group and activates "Ungroup"
- **THEN** its elements are no longer grouped and stay selected

#### Scenario: Undoing a group
- **WHEN** an editor groups two shapes and activates "Undo"
- **THEN** the shapes are no longer grouped

### Requirement: Groups are flat
Grouping elements of which some already belong to groups SHALL make one new group of all selected elements. Topics of mind maps and locked elements SHALL be left out of grouping and ungrouping.

#### Scenario: Joining two groups
- **WHEN** an editor selects two groups and groups them
- **THEN** all their elements belong to one group

#### Scenario: A topic in the selection
- **WHEN** an editor selects two notes and a topic and groups them
- **THEN** the two notes form a group and the topic stays as it was

### Requirement: A group is selected as one
A click or tap on an element of a group that is not open SHALL select the whole group. Shift-click and the add-to-selection mode SHALL add or remove the whole group. The selection frame SHALL select the whole group of every element it touches. The bar at the selection SHALL draw one frame around the group.

#### Scenario: Clicking a member
- **WHEN** a person clicks a note of a group of three notes
- **THEN** all three notes are selected

#### Scenario: Frame touching one member
- **WHEN** a person drags a selection frame that touches only one element of a group
- **THEN** every element of the group is selected

### Requirement: Opening a group
A click without dragging on an element of a group that is selected as a whole SHALL select that element alone; the group is then open. While a group is open, a click on another of its elements SHALL select that element alone and Shift-click SHALL add or remove single elements of the group. A click outside the group SHALL close it. Double-clicking an element of an open group SHALL edit it as usual.

#### Scenario: Recolouring one note of a group
- **WHEN** a person clicks a note of a group, clicks the same note again and chooses blue
- **THEN** only that note turns blue and it stays in the group

#### Scenario: Leaving the group
- **WHEN** a group is open and the person clicks the empty board and then an element of the group
- **THEN** the whole group is selected

### Requirement: What acts on a group
Moving, nudging, duplicating, deleting, dropping into the bin, locking, unlocking, colouring and ordering a selected group SHALL act on all its elements, as on any selection of several elements.

#### Scenario: Dragging a group
- **WHEN** a person drags an element of a group
- **THEN** the whole group moves

### Requirement: Copies form their own group
Copies of grouped elements SHALL form a new group, one for each group they were copied from, and SHALL NOT join the group of the originals.

#### Scenario: Duplicating a group
- **WHEN** an editor duplicates a group of three notes
- **THEN** the three copies form a group of their own

### Requirement: How a group is stored
The group of an element SHALL be stored as an id in the element's data, shared by its members. The server SHALL keep an id of the right form on every type of element and SHALL drop anything else. An element that is alone in its group SHALL act as an ungrouped element.

#### Scenario: A malformed group
- **WHEN** a browser sends an element whose group is a number
- **THEN** the server stores the element without a group
