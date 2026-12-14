# server-installation Specification

## Purpose

Defines how a server runs Boardcraft from the published images with the scripts in `deploy/`: how it is set up, how it is updated and how its settings in `.env` are kept in step with the settings Boardcraft knows.

## Requirements

### Requirement: Update keeps the deployment current
The update script SHALL fetch the current `compose.yaml`, keep the one it replaces, pull the images of the version set in `.env` and restart the containers that changed. The database files and the values in `.env` SHALL be kept.

#### Scenario: Newer compose file
- **WHEN** the published `compose.yaml` differs from the one on the server
- **THEN** the script replaces it, keeps the old one as `compose.yaml.previous` and restarts the containers that changed

#### Scenario: Compose file kept on request
- **WHEN** the script is run with `--keep-compose`
- **THEN** it leaves `compose.yaml` as it is

### Requirement: Setup asks where to install
The setup script SHALL ask whether to install into the current folder or into a subfolder of it, naming the full path of the current folder, and for a subfolder SHALL ask its name, offering `boardcraft`. The current folder SHALL be the default when it already holds `compose.yaml` or `.env`, and the subfolder otherwise.

#### Scenario: Install into the current folder
- **WHEN** the person chooses the current folder
- **THEN** `compose.yaml`, `.env`, `update.sh` and `data` are created in the current folder

#### Scenario: Install into a subfolder
- **WHEN** the person chooses a subfolder and accepts the offered name
- **THEN** the files are created in `./boardcraft`, which is created if needed

#### Scenario: Run again in an installation
- **WHEN** the setup script runs in a folder that already holds `compose.yaml` and `.env`
- **THEN** the current folder is offered as the default

### Requirement: Setup puts the update script into the installation folder
The setup script SHALL ask for the settings, write them to `.env` and put `update.sh` next to `compose.yaml` and `.env`. If `update.sh` cannot be downloaded, it SHALL say so and how to fetch it later, and go on with the setup.

#### Scenario: Setup
- **WHEN** the setup script finishes
- **THEN** the installation folder holds `compose.yaml`, `.env` and an executable `update.sh`

#### Scenario: Update script not downloadable
- **WHEN** `update.sh` cannot be downloaded during setup
- **THEN** the setup script warns, names the command to fetch it later, and completes the rest of the setup

### Requirement: Update runs in the installation folder
The update script SHALL work on the folder it is run in when that folder holds `compose.yaml` and `.env`, wherever the script itself lies, and otherwise on the folder the script lies in. It SHALL also work when it arrives on standard input (`curl ... | sh`). When neither folder holds both files, it SHALL stop without changing anything and say so.

#### Scenario: Run in the installation folder
- **WHEN** the person runs the script from another place while in the folder with `compose.yaml` and `.env`
- **THEN** the script updates that folder

#### Scenario: Run through a pipe
- **WHEN** the person runs `curl -fsSL <address of update.sh> | sh` in the folder with `compose.yaml` and `.env`
- **THEN** the script updates that folder and can still ask its questions in the terminal

#### Scenario: Wrong folder
- **WHEN** neither the current folder nor the script's folder holds both files
- **THEN** the script stops, names the folder it looked in, and changes nothing

### Requirement: New settings are asked for
When run in a terminal, the update script SHALL ask for each setting of the current settings template that `.env` does not mention, showing the setting's description and offering the template's value. A setting the template marks as optional SHALL be left out when the answer is empty.

#### Scenario: New required setting
- **WHEN** the template has a required setting that `.env` does not mention
- **THEN** the script shows its description and asks for a value, offering the template's value

#### Scenario: New optional setting left out
- **WHEN** the template has an optional setting that `.env` does not mention and the person answers with nothing
- **THEN** the setting is added to `.env` commented out, so the script does not ask again

### Requirement: Settings that became required are asked for
When run in a terminal, the update script SHALL ask for a value for each setting that `.env` has only commented out but that the current template requires.

#### Scenario: Optional setting became required
- **WHEN** `.env` has a setting commented out and the template now requires it
- **THEN** the script asks for a value and, on confirmation, writes it in place of the commented-out line

### Requirement: Unused settings are offered for removal
When run in a terminal, the update script SHALL list each setting set in `.env` that the current template no longer mentions and SHALL ask whether to comment it out, keeping it unless the person agrees.

#### Scenario: Setting no longer used
- **WHEN** `.env` sets a setting the template does not mention
- **THEN** the script asks whether to comment it out, with keeping it as the default answer

### Requirement: Settings are written only after confirmation
The update script SHALL show every change it will make to `.env` and SHALL write them only after the person confirms. It SHALL never change an existing value without asking, SHALL keep the `.env` from before as `.env.previous`, and SHALL not show the values of passwords and secrets while they are typed.

#### Scenario: Changes declined
- **WHEN** the person answers no to the summary of changes
- **THEN** `.env` stays as it was and the script continues with the update

#### Scenario: Secret typed
- **WHEN** the script asks for a setting whose name contains `PASSWORD` or `SECRET`
- **THEN** what is typed is not shown in the terminal

### Requirement: Unattended update asks nothing
Without a terminal, or with the option `--no-questions`, the update script SHALL ask nothing, SHALL not change settings other than the version, and SHALL list the differences between `.env` and the template.

#### Scenario: Run from a timer
- **WHEN** the script runs without a terminal and the template has a setting that `.env` does not mention
- **THEN** it names the setting, leaves `.env` as it is and goes on with the update

### Requirement: Failed pull leaves the server as it was
When the images cannot be pulled, the update script SHALL leave the running containers as they are and, if it switched the version in this run, SHALL set the version in `.env` back while keeping other settings the person confirmed.

#### Scenario: Version switch fails
- **WHEN** the script is run with another version and pulling its images fails
- **THEN** the version in `.env` is the one from before and the containers keep running unchanged

### Requirement: New optional settings that belong together are asked about once
When one paragraph of the settings template brings several optional settings that `.env` does not mention, the update script SHALL name them and ask once whether to set them up, defaulting to no. On no, all of them SHALL be left out without further questions; on yes, each SHALL be asked for as a single new optional setting.

#### Scenario: Group declined
- **WHEN** the S3 paragraph of the template has several settings that `.env` does not mention and the person answers the question whether to set them up with nothing
- **THEN** the script asks no value for them and adds all of them to `.env` commented out

#### Scenario: Group set up
- **WHEN** the person answers yes to setting up the mail server paragraph
- **THEN** the script asks for each of its settings, and an empty answer leaves that one out

#### Scenario: Single new optional setting
- **WHEN** a paragraph brings only one new optional setting
- **THEN** the script asks for its value directly, as for any new optional setting

### Requirement: Backup writes one consistent archive
The backup script SHALL write one archive into `backups/` of the installation folder, or into the folder given with `--to`, named `boardcraft-<date>-<time>.tar.gz`. It SHALL hold a dump of the database taken from the running database container, the uploaded images from `./files`, `.env`, `compose.yaml` and a description of the backup. The archive SHALL be readable by its owner only, and SHALL appear under its final name only when it is complete.

#### Scenario: Backup while Boardcraft runs
- **WHEN** the person runs `sh backup.sh` in the installation folder
- **THEN** an archive with the database dump, the images, `.env` and `compose.yaml` appears in `backups/` and the containers keep running

#### Scenario: Dump fails
- **WHEN** the database cannot be dumped, for example because it is not running
- **THEN** the script says so, leaves no archive behind and exits with an error

### Requirement: Backup leaves out images kept in a bucket
When `.env` sets `BOARDCRAFT_FILES_DIR` to an empty value, the backup script SHALL leave the images out of the archive and say that the bucket is to be backed up on its own.

#### Scenario: Images in S3
- **WHEN** `.env` holds `BOARDCRAFT_FILES_DIR=` and the person runs the backup
- **THEN** the archive holds the database dump but no images, and the script names the bucket as not included

### Requirement: Old backups can be removed
With `--keep <n>`, the backup script SHALL, after a successful backup, delete all but the newest `n` archives named `boardcraft-*.tar.gz` in the target folder and leave other files alone. The backup script SHALL ask no questions, so that it can run from a timer.

#### Scenario: Nightly backups
- **WHEN** the target folder holds five archives and the script runs with `--keep 3`
- **THEN** after the new archive is written, the three newest archives remain

### Requirement: Restore asks before replacing the data
The restore script SHALL check the archive and show its date and version before changing anything. It SHALL ask for a yes, defaulting to no, unless it is run with `--yes`. Without a terminal and without `--yes` it SHALL stop and change nothing.

#### Scenario: Restore declined
- **WHEN** the person answers no
- **THEN** no container is stopped and no data is changed

#### Scenario: Not an archive
- **WHEN** the given file is not a Boardcraft backup
- **THEN** the script says so and changes nothing

### Requirement: Restore replaces database and images
After the yes, the restore script SHALL stop the server and the frontend, replace the database with the dump, replace the contents of `./files` with the images from the archive and give them to the server's user, and start all containers again. It SHALL not change `.env`.

#### Scenario: Restore on a new server
- **WHEN** the person runs `sh restore.sh <archive>` in a fresh installation and confirms
- **THEN** the boards, accounts and images of the backup are there after the containers have started, and `.env` is the one of the new installation

### Requirement: Setup and update provide the backup scripts
The setup script SHALL put `backup.sh` and `restore.sh` next to `update.sh`, and the update script SHALL add or replace them when the published ones differ. If they cannot be downloaded, both SHALL go on and say so.

#### Scenario: Update brings the backup scripts
- **WHEN** an installation without `backup.sh` is updated
- **THEN** `backup.sh` and `restore.sh` are in the installation folder afterwards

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
