## ADDED Requirements

### Requirement: Spoken requests
Where the server can transcribe speech for a board, the assistant panel SHALL offer a microphone. A tap SHALL start a recording, shown with its running time; a second tap SHALL end it, and it SHALL end by itself after two minutes. The server SHALL transcribe the recording and the text SHALL appear in the request field, where the person can change it before sending. Cancel SHALL discard the recording without sending it.

#### Scenario: Speaking a request
- **WHEN** Ada taps the microphone, says "sort these notes into three groups" and taps again
- **THEN** the sentence stands in the request field, and nothing on the board has changed

#### Scenario: Cancelled
- **WHEN** Ada taps Cancel while recording
- **THEN** nothing is sent to the server and the field is as before

#### Scenario: Nothing heard
- **WHEN** a recording holds no speech
- **THEN** the panel says that nothing was understood, and the field is as before

### Requirement: Sending spoken requests right away
The panel SHALL offer a switch "Send right away", off at first and remembered on the device. While it is on, a transcribed request SHALL be sent to the assistant without a further tap.

#### Scenario: Hands free
- **WHEN** the switch is on and Ada speaks "add a note Welcome"
- **THEN** the request is sent and the note appears

### Requirement: Who transcribes
The server SHALL transcribe with the key of the board's assistant where its provider takes speech (Gemini, OpenAI, Mistral), and otherwise with the speech service of the server. Where neither exists, or the browser cannot record, the microphone SHALL not be shown. One person SHALL get at most 30 transcriptions in ten minutes.

#### Scenario: A board on Claude without a speech service
- **WHEN** the board's key is an Anthropic key and the server has no speech service
- **THEN** the panel shows no microphone

#### Scenario: A board on Claude with a speech service
- **WHEN** the administrator stored a speech service
- **THEN** the panel shows the microphone, and the transcribed request is carried out by Claude

### Requirement: Recordings are not kept
The server SHALL NOT store or log a recording or its transcription; the text is kept only as the request it becomes. The privacy note of the panel SHALL say that recordings are sent to the provider that transcribes them. The microphone SHALL be used only between the tap that starts and the end of the recording.

#### Scenario: After the transcription
- **WHEN** a recording was transcribed
- **THEN** no file and no database row on the server holds the recording
