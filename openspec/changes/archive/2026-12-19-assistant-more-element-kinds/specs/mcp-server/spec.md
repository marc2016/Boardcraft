## ADDED Requirements

### Requirement: Creating special elements
The MCP server SHALL offer tools that create and change mind maps, tables with notes in their cells, to-do lists and their entries, timers, icons, emojis, note pads, parking lots, dot pools, mood meters and note inboxes, with the scope `boards:write`, and a reading tool that finds icons by word. A map or table created this way SHALL be laid out by the server as the app lays it out.

#### Scenario: A mind map over MCP
- **WHEN** an assistant calls `create_mind_map` with a centre and four main topics on a board nobody has open
- **THEN** the topics are stored without overlapping, two on each side of the centre

#### Scenario: Read only
- **WHEN** a token without `boards:write` calls `create_table`
- **THEN** the call is refused and nothing changes

### Requirement: Images and videos by address over MCP
`create_elements` SHALL create an image from a public `https` address, fetched by the server within 10 seconds and 10 MB and checked like an upload, and a video from a YouTube or Vimeo link without contacting the provider. Addresses that do not resolve to the public internet SHALL be refused, also after a redirect.

#### Scenario: A redirect into the network
- **WHEN** the address of an image redirects to `http://localhost/`
- **THEN** the call fails and no image is stored
