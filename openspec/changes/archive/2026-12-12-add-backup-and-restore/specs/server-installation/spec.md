## ADDED Requirements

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
