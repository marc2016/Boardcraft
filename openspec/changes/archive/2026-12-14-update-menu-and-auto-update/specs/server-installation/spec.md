## ADDED Requirements

### Requirement: Update script offers a menu
Run in a terminal without arguments, the update script SHALL show a menu with: update now, switch to another version, back up now, restore a backup, show the status, show the logs, switch automatic updates on or off, and quit. An empty answer SHALL choose "update now". After a choice the menu SHALL show again; quitting or the end of the input SHALL end the script. With any argument, or without a terminal, the script SHALL not show the menu.

#### Scenario: Enter updates
- **WHEN** the person runs `sh update.sh` in a terminal and presses Enter
- **THEN** the script updates as it did without the menu and then shows the menu again

#### Scenario: Failed update returns to the menu
- **WHEN** pulling the images fails during an update chosen in the menu
- **THEN** the script says so and shows the menu again

#### Scenario: Options skip the menu
- **WHEN** the script runs with `--update`, `--no-questions`, a version, or without a terminal
- **THEN** it updates directly, without a menu

#### Scenario: Restore from the menu
- **WHEN** the person chooses to restore a backup
- **THEN** the script lists the backups in `backups` and `backups/auto`, newest first, and runs `restore.sh` with the chosen one, which asks before it changes anything

### Requirement: Update script updates itself
Before it does anything else, the update script SHALL fetch the published `update.sh`. When the `update.sh` in the installation folder is missing or differs, the script SHALL replace it; when the running script is a file that differs, it SHALL run the new one in its place with the same arguments, once. When the download fails, it SHALL say so and go on.

#### Scenario: Older script in the folder
- **WHEN** the person runs an older `update.sh` in the installation folder
- **THEN** the folder holds the published `update.sh` afterwards and the run is done by it

#### Scenario: Source not reachable
- **WHEN** the published `update.sh` cannot be downloaded
- **THEN** the script says so and goes on with the update

### Requirement: Automatic updates can be switched on and off
The menu SHALL show whether automatic updates are on and SHALL switch them: on adds a line to the user's crontab that runs `update.sh --auto` in the installation folder every day at a time the person chooses, offering 04:00; off removes that line and leaves other lines as they are. Each installation folder SHALL have its own line. Without `crontab`, the script SHALL say so and name the command for a timer.

#### Scenario: Switch on
- **WHEN** the person switches automatic updates on and accepts the offered time
- **THEN** the crontab holds one line that runs `sh update.sh --auto` in the installation folder at 04:00, and the menu shows them as on

#### Scenario: Switch off
- **WHEN** the person switches automatic updates off
- **THEN** that line is gone and the other lines of the crontab are kept

### Requirement: Automatic update backs up before it changes the containers
With `--auto` the update script SHALL ask nothing, SHALL change no setting in `.env`, and SHALL write its output to `update.log` in the installation folder. When an image or `compose.yaml` changed, it SHALL make a backup into `backups/auto`, keeping the newest 7 there, before it restarts containers, and SHALL stop without restarting them when the backup fails. When nothing changed it SHALL make no backup.

#### Scenario: New images
- **WHEN** an automatic update pulls an image that differs from the one before
- **THEN** a backup is written to `backups/auto` before the containers are restarted, and `update.log` records the run

#### Scenario: Nothing new
- **WHEN** an automatic update finds the same images and the same `compose.yaml`
- **THEN** it makes no backup and `update.log` says that nothing changed

#### Scenario: Backup fails
- **WHEN** the backup before an automatic update fails
- **THEN** the containers keep running unchanged and `update.log` says why
