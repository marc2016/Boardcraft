# wheels Specification

## Purpose

Wheels of fortune on a board (#388): entries, the server's pick seen by everybody as the same spin, taking picks out, and who may spin.

## Requirements

### Requirement: Placing a wheel
An editor SHALL be able to place a wheel of fortune with the tool "Wheel of fortune" (key W). A new wheel SHALL be empty, with a pointer on top, a spin button in the middle, and a line below the disc.

#### Scenario: Placing a wheel
- **WHEN** an editor chooses Wheel of fortune and clicks on the board
- **THEN** an empty wheel lies there, selected

### Requirement: Entries
A wheel SHALL hold up to 100 entries of one line each, at most 80 characters long, shown as equal slices in the order of the entries, the colours of the slices in turn. For one selected wheel, the selection bar SHALL offer its entries as text, one entry per line. An entry whose text stays the same SHALL keep its identity when the text is edited.

#### Scenario: Typing entries
- **WHEN** an editor types "Ada", "Bob" and "Cyd" on three lines
- **THEN** the wheel shows three slices named Ada, Bob and Cyd

### Requirement: Filling from the board
The settings SHALL offer adding the names of everybody on the board in one step, without adding a name twice. When the selection is one wheel and sticky notes, the settings SHALL offer adding the texts of those notes in one step, each as one entry.

#### Scenario: People on the board
- **WHEN** Ada and Bob are on the board and Ada adds the people on the board to an empty wheel
- **THEN** the wheel holds the entries Ada and Bob

#### Scenario: Selected notes
- **WHEN** an editor selects a wheel and two notes "Budget" and "Hiring" and adds the selected notes
- **THEN** the wheel holds the entries Budget and Hiring

### Requirement: Spinning
A press on the spin button in the middle of a wheel, or "Spin" in its settings, SHALL spin the wheel; the press SHALL NOT select the wheel. The server SHALL pick the entry at random among those not taken out and tell everybody; every browser SHALL show the same spin stopping on the same entry. A spin while the last one still turns, or on a wheel without entries left, SHALL change nothing. Editors, and guests who may edit, SHALL be able to spin, also a locked wheel; viewers SHALL NOT.

#### Scenario: Everybody sees the same pick
- **WHEN** Ada spins a wheel with the entries Ada, Bob and Cyd
- **THEN** Ada and Bob both see the wheel stop on the same entry, and the line below it names that entry

#### Scenario: A viewer
- **WHEN** a viewer presses the spin button
- **THEN** the wheel does not spin

### Requirement: The spin as it is seen
A spinning wheel SHALL turn for about five seconds, several full turns, slowing down until it stops on the pick; the line below the wheel SHALL then name the pick and screen readers SHALL hear it. With reduced motion, the wheel SHALL show the result at once. In the board picture and in exported pictures, a wheel SHALL be drawn at rest on its last pick.

#### Scenario: Reduced motion
- **WHEN** a person who asked for reduced motion sees a spin
- **THEN** the wheel shows the pick at once, without turning

### Requirement: Each only once
The settings SHALL offer "Each only once". With it, a picked entry SHALL be taken out of the wheel: it keeps its slice until the next spin and cannot be picked again. "Start over" SHALL bring every entry back and clear the last pick.

#### Scenario: Taking picks out
- **WHEN** a wheel with the entries Ada and Bob and "Each only once" is spun twice
- **THEN** both entries were picked once each, and a third spin changes nothing until somebody starts over

### Requirement: The server checks wheels
The server SHALL refuse a wheel with more than 100 entries, an entry text longer than 80 characters, or an entry id given twice. The last pick and the entries taken out SHALL be set only by the server: a put of a wheel that is on the board SHALL keep the stored ones, and a new wheel SHALL start without them.

#### Scenario: A faked pick
- **WHEN** a person puts a wheel on the board with a pick of their own choosing
- **THEN** the server keeps the pick it stored
