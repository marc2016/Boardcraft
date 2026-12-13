## ADDED Requirements

### Requirement: Largest video file
An administrator SHALL be able to set the largest video file that editors may upload, in megabytes, from 0 to 2,000; 0 SHALL switch own uploads off while videos from links keep working. The default SHALL be 200 MB. The change SHALL be written to the log of administrator actions.

#### Scenario: Default
- **WHEN** a Boardcraft instance is set up
- **THEN** editors can upload videos of up to 200 MB

#### Scenario: Uploads off
- **WHEN** an administrator sets the largest video file to 0
- **THEN** the "Video" dialog offers only links, and uploaded videos already on boards still play

#### Scenario: Videos switched off
- **WHEN** an administrator switches videos off
- **THEN** neither links nor uploads are offered, whatever the largest video file is
