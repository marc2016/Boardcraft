# Proposal

Issue: #330

## Why

The backend runs Spring Boot 4.1.3. Spring AI 2.1, which the AI assistant panel (#143)
is planned on, is built on Spring Boot 4.2 and asks for it to be upgraded together.
4.2 is also the line that gets fixes from now on.

## What Changes

- `backend/pom.xml`: the parent `spring-boot-starter-parent` goes from 4.1.3 to 4.2.1.
- Whatever the build and the tests name as changed or deprecated in 4.2 is fixed.
- The README names Spring Boot 4.2.

Nothing changes for people using Boardcraft.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None.

## Impact

- Backend only: the versions of Spring Framework, Spring Security, Jackson, Flyway,
  Tomcat and the other libraries that Spring Boot manages move with it.
