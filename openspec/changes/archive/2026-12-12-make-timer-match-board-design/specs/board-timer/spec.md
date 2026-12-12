## MODIFIED Requirements

### Requirement: The end signal respects reduced motion
The visible end signal SHALL use the same red end colour as timer elements. It SHALL draw attention by animation only for people who have not asked for reduced motion; for the others it SHALL be a change of colour and words without movement.

#### Scenario: Reduced motion
- **WHEN** a person who prefers reduced motion sees a timer run out
- **THEN** the timer turns to its end colour and shows "Time's up" without pulsing or moving

#### Scenario: Same colour as timer elements
- **WHEN** the board timer and a countdown element run out at the same time
- **THEN** both show "Time's up" in the same red
