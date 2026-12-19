## MODIFIED Requirements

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
