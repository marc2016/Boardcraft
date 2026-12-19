# mood-meters Specification

## Purpose

Mood meters on a board, on which everybody moves their own slider to show how they feel, with their names or anonymously.

## Requirements

### Requirement: Placing a mood meter
An editor SHALL be able to place a mood meter with the tool "Mood meter" (key U). A new meter SHALL be two and a half notes wide, anonymous and without sliders. A meter SHALL show a strip on top with a mark for named or anonymous, and below it a scale from a sad face on the left to a happy face on the right.

#### Scenario: Placing a meter
- **WHEN** an editor chooses Mood meter and clicks on the board
- **THEN** an anonymous meter without sliders lies there, selected

### Requirement: One's own slider
Everybody who can edit the board SHALL have exactly one slider on each meter. Before they answer, their own slider SHALL be shown dashed in the middle, to them only. A press on the scale SHALL put their slider where the press is, a drag SHALL move it, and letting go SHALL place it for everybody, as a value from 0 (left) to 100 (right). The press SHALL NOT select the meter. A locked meter SHALL still take answers. Viewers SHALL NOT answer. Nobody SHALL move another person's slider.

#### Scenario: Answering
- **WHEN** Ada presses the scale three quarters of the way to the right and lets go
- **THEN** her slider lies there with the value 75, and Bob sees it there

#### Scenario: Moving one's own slider
- **WHEN** Ada answers 75 and then drags her slider to the far left
- **THEN** the meter holds one slider of Ada's, with the value 0

#### Scenario: Two people
- **WHEN** Ada answers 20 and Bob answers 80 at the same moment
- **THEN** the meter holds both sliders

#### Scenario: A viewer
- **WHEN** a viewer presses the scale
- **THEN** no slider is placed

### Requirement: What a meter shows
A meter SHALL show every placed slider on its scale; sliders that lie closer than their width SHALL be drawn in rows above and below the scale so that each stays visible. When it holds sliders, a mark SHALL show their average. The person's own slider SHALL carry a ring. Its name for screen readers SHALL say how many answered and the average.

#### Scenario: The average
- **WHEN** a meter holds the values 20, 40 and 90
- **THEN** its mark lies at 50 and its name says three answers, average 50

### Requirement: Named or anonymous sliders
For one selected meter, the selection bar SHALL offer the toggle "Show names on sliders". On a named meter, a slider SHALL carry the display name of its person (a guest's guest name) when it is placed, show its initials and give the full name on hover and to screen readers. On an anonymous meter, a slider SHALL carry no name.

#### Scenario: A named slider
- **WHEN** Ada Lovelace answers on a named meter
- **THEN** her slider shows "AL" and its name says "Ada Lovelace"

#### Scenario: An anonymous slider
- **WHEN** someone answers on an anonymous meter
- **THEN** the slider carries no name and shows no initials

### Requirement: Answering anonymously unseen
While a person's pointer lies on an anonymous meter or within 16 board units around it, and while they press or drag on its scale and for 1.5 seconds after they let go, the others SHALL NOT see that person's pointer. An anonymous meter SHALL never be shown to the others as selected by someone. The board's history SHALL record a change of a slider on an anonymous meter without naming a person. A slider's key SHALL NOT tell who it belongs to.

#### Scenario: The pointer is hidden
- **WHEN** Ada drags her slider on an anonymous meter while Bob watches
- **THEN** Bob does not see Ada's pointer until a moment after she lets go

#### Scenario: History without a name
- **WHEN** Ada answers on an anonymous meter and Bob opens the time machine at that step
- **THEN** the step names nobody

#### Scenario: Hidden before the press
- **WHEN** Ada moves her pointer over an anonymous meter without pressing while Bob watches
- **THEN** Bob does not see Ada's pointer until it leaves the meter

### Requirement: Meter settings
For one selected meter, the selection bar SHALL offer the person's own slider as a slider control that the keyboard moves, "Take my slider back", the named toggle, and "Take all sliders back". Taking all back SHALL NOT work on a locked meter. Changing named or anonymous SHALL NOT change sliders already placed.

#### Scenario: Taking one's own slider back
- **WHEN** Ada chooses "Take my slider back"
- **THEN** the meter holds no slider of Ada's and the others' stay

#### Scenario: Taking all back
- **WHEN** an editor chooses "Take all sliders back"
- **THEN** the meter holds no sliders

### Requirement: Moving and copying a meter
A press on the strip of a meter SHALL move it. A meter SHALL be selected, resized, copied, deleted and locked like a dot pool. Moving or resizing a meter SHALL keep the sliders it holds on the server, also when someone answered meanwhile. A copy SHALL start without sliders. Undoing the deletion of a meter SHALL bring its sliders back.

#### Scenario: Moving keeps answers
- **WHEN** Bob moves a meter while Ada answers on it
- **THEN** the meter lies where Bob put it and holds Ada's slider

#### Scenario: A copy
- **WHEN** an editor duplicates a meter with three sliders
- **THEN** the copy holds no sliders

### Requirement: Checking meters
The server SHALL accept a meter only with a box and at most 500 sliders, each with a key of 32 hex digits, a whole value from 0 to 100 and an optional name of at most 80 characters, and SHALL drop any other fields.

#### Scenario: A value out of range
- **WHEN** a browser sends a meter with a slider at 140
- **THEN** the server refuses it
