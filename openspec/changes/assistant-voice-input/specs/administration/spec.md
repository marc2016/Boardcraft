## ADDED Requirements

### Requirement: Speech service for the assistant
An administrator SHALL be able to store one speech service for the server: OpenAI, Mistral, Google Gemini or the address of an own server that speaks the OpenAI transcription API, with its key and model. The key SHALL be stored encrypted and shown only by its last four characters. Storing SHALL try the service and refuse one that does not answer. Removing it SHALL take the microphone away from boards whose own provider takes no speech.

#### Scenario: A wrong key
- **WHEN** the administrator stores a speech service with a key the provider refuses
- **THEN** the form says that the key was refused, and nothing is stored

#### Scenario: An own Whisper server
- **WHEN** the administrator stores `http://whisper:8000/v1` with the model `whisper-1`
- **THEN** boards with a Claude key show the microphone
