# Spec Delta

## ADDED Requirements

### Requirement: Changes of others glide into place
When another person moves or resizes an element, everybody else on the board SHALL see it move and resize smoothly from where it was to where it is now within about a quarter of a second, instead of jumping. Lines attached to it SHALL follow along. A further change that arrives meanwhile SHALL continue from where the element is shown, without a jump. Colour changes of others SHALL fade.

#### Scenario: Somebody moves a note
- **WHEN** another person on the board moves a sticky note
- **THEN** the note glides to its new place on the person's screen and arrows attached to it follow

#### Scenario: A steady stream of moves
- **WHEN** another person drags a note slowly across the board, sending many small moves
- **THEN** the note follows smoothly and does not stutter or jump back

#### Scenario: Viewers see it too
- **WHEN** a viewer watches a board while an editor moves notes
- **THEN** the viewer sees the notes glide like everybody else
