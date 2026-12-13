## ADDED Requirements

### Requirement: The file store keeps videos
The file store that keeps images SHALL also keep uploaded videos, next to the images of their board, so that the folder of the published containers and a backup of it hold them without further settings. For an S3 store, an optional public address SHALL name where browsers reach the store, when it differs from the address the server uses.

#### Scenario: Folder store
- **WHEN** an administrator uses the published compose file and editors upload videos
- **THEN** the videos are kept in `./files` and `deploy/backup.sh` saves them with the images

#### Scenario: Store with an internal address
- **WHEN** the server reaches the S3 store at `http://minio:9000` and `BOARDCRAFT_S3_PUBLIC_ENDPOINT` is `https://files.example.org`
- **THEN** browsers play uploaded videos from `https://files.example.org`
