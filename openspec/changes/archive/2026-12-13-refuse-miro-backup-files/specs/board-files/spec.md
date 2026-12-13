## ADDED Requirements

### Requirement: Miro backup files are refused with their own reason

The import SHALL recognise a Miro backup file (`.rtb`), whose board Miro encrypts, and
SHALL refuse it with a message in the person's language that points to the import by
link. The overview SHALL not upload a file named `*.rtb`; the server SHALL refuse a file
that holds a `canvas.json` and no `board.json`. Every refusal of the file import SHALL be
shown in the person's language.

#### Scenario: A Miro backup file

- **WHEN** a person imports a Miro backup file (`.rtb`)
- **THEN** the import is refused with a message that Miro encrypts its backups and that the board can be imported by its link with "Import from Miro", and no board is created

#### Scenario: A renamed Miro backup

- **WHEN** a client sends a Miro backup under another name
- **THEN** the server refuses it with the reason `miro_backup_file`, and no board is created

#### Scenario: A broken file in German

- **WHEN** a person whose language is German imports a file that is not a Boardcraft file
- **THEN** the overview says so in German
