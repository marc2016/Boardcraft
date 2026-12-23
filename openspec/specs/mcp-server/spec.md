# mcp-server Specification

## Purpose

Boardcraft offers a remote MCP server so that AI assistants can read and edit boards on behalf of a signed-in person, with exactly that person's rights, live and recorded like the person's own edits.

## Requirements

### Requirement: MCP endpoint
Boardcraft SHALL offer a remote MCP server at `/mcp` under the app's own address, speaking the Streamable HTTP transport without server-side sessions, so that any server instance can answer any request. It SHALL accept requests only with a valid OAuth access token (`mcp-oauth`) or personal access token (`access-tokens`) in the `Authorization: Bearer` header and SHALL NOT accept a session cookie.

#### Scenario: Connecting with a token
- **WHEN** an MCP client sends an initialize request to `/mcp` with a valid token
- **THEN** the server answers with its name, version and the list of tools

#### Scenario: No token
- **WHEN** a request reaches `/mcp` without a token, or with an unknown, expired or revoked one
- **THEN** the server answers 401 with a `WWW-Authenticate: Bearer` header

#### Scenario: A browser session is not enough
- **WHEN** a request reaches `/mcp` with a valid session cookie and no token
- **THEN** the server answers 401

### Requirement: Origin check
The MCP endpoint SHALL refuse with 403 every request whose `Origin` header is present and is not the app's own address.

#### Scenario: A request from another site
- **WHEN** a request with a valid token carries `Origin: https://evil.example`
- **THEN** the server answers 403 and does nothing

### Requirement: Reading boards
The MCP server SHALL offer tools to list the boards the person is a member of, to read one board as summaries of its elements (type, text, position, size, rotation, colour, shape, line ends, label, lock, group), optionally limited to an area or to types, and to search elements by text on one board or on all of the person's boards. A board read SHALL return at most 1,000 elements and say when more were left out.

#### Scenario: Listing boards
- **WHEN** an assistant calls `list_boards` for a person who is a member of three boards and owns a fourth in the trash
- **THEN** it gets the three boards with name, id and the person's role, and not the one in the trash

#### Scenario: Reading a board
- **WHEN** an assistant calls `read_board` for a board with a yellow note "Ideas" and an arrow from it to a shape
- **THEN** the result holds the note with its text, colour and box, the shape, and the arrow with the ids of both ends

#### Scenario: Searching
- **WHEN** an assistant calls `search_elements` with "budget" without a board
- **THEN** it gets the elements containing "budget" on all boards of the person, each with its board

### Requirement: Editing boards
The MCP server SHALL offer tools to create notes, texts, shapes and arrows with labels, to change given fields of elements, to delete elements, to group and ungroup elements, and to arrange elements in a row, column or grid. Each call SHALL handle at most 200 elements and SHALL be all or nothing. Every element SHALL pass the same checks as an edit in the web app. New elements without a position SHALL be placed in free space next to the existing content.

#### Scenario: Creating notes
- **WHEN** an assistant calls `create_elements` with three notes without positions
- **THEN** three notes lie on the board in free space to the right of the existing content, not covering anything

#### Scenario: A refused element
- **WHEN** an assistant calls `create_elements` with two notes, one of them with the colour "black"
- **THEN** the call fails naming the refused element, and neither note is created

#### Scenario: Connecting with an arrow
- **WHEN** an assistant creates an arrow from one note to another with the label "leads to"
- **THEN** the arrow is attached to both notes and follows them when they move

### Requirement: Edits are live and the person's own
A change made through the MCP server SHALL be stored like an edit in the web app, SHALL reach everybody who has the board open at once, and SHALL appear in the board history as a step of the person the token belongs to. It SHALL NOT enter the undo history of anybody on the board.

#### Scenario: Somebody has the board open
- **WHEN** an assistant moves a note while another member has the board open
- **THEN** that member sees the note move without reloading

#### Scenario: History
- **WHEN** an assistant creates elements with Anna's token and board history is on
- **THEN** the time machine shows a step by Anna with these elements

### Requirement: Rights of the person
Every tool call SHALL check the person's role on the board. A board the person is not a member of, and a board in the trash, SHALL be answered as not found. Viewers SHALL only read. A token with the scope "Read only" SHALL only read, whatever the role. A disabled account SHALL get no answer but 401.

#### Scenario: Not a member
- **WHEN** an assistant calls `read_board` with the id of a board the person is not a member of
- **THEN** the call fails with "board not found"

#### Scenario: A viewer
- **WHEN** an assistant with the token of a viewer calls `create_elements`
- **THEN** the call fails saying the role does not allow editing, and nothing changes

#### Scenario: A read-only token
- **WHEN** an assistant with a read-only token of an editor calls `delete_elements`
- **THEN** the call fails saying the token only allows reading, and nothing changes

### Requirement: Locked elements stay locked
The MCP server SHALL NOT change, move, delete, group, ungroup or arrange an element that is locked or belongs to a locked group, and SHALL name it in the error. Only the tool `lock_elements` SHALL lock and unlock elements, with the scope `boards:write` and the role editor, and it SHALL change nothing else.

#### Scenario: Deleting a locked shape
- **WHEN** an assistant calls `delete_elements` with a locked shape and a note
- **THEN** the call fails naming the shape, and neither is deleted

#### Scenario: Unlocking
- **WHEN** an assistant calls `lock_elements` with `locked: false` for a locked note
- **THEN** the note is unlocked for everybody on the board, and its text and place are as before

### Requirement: Limits
The MCP server SHALL limit each token to 120 calls and 2,000 changed elements per minute and SHALL refuse request bodies over 1 MB. A call over the limit SHALL fail saying when to try again.

#### Scenario: Too many calls
- **WHEN** an assistant makes its 121st call within a minute
- **THEN** the call fails with a message saying to retry later, and nothing changes

### Requirement: Switched off
While an administrator has switched the MCP server off, `/mcp` SHALL answer 404 to every request, and tokens SHALL be kept.

#### Scenario: Switched off
- **WHEN** an administrator switches assistants off and an assistant calls `list_boards` with a valid token
- **THEN** the request is answered with 404

### Requirement: Format of text in shapes
`create_elements` and `update_elements` SHALL take the format of a shape's text (`align`, `valign`, `font`, `textSize`, `bold`, `italic`, `underline`, `strike`) with the values the app stores, and `read_board` SHALL return the parts of a shape's format that differ from the default. Setting a part to its default SHALL store the shape without that part.

#### Scenario: Setting and reading
- **WHEN** an assistant updates a shape with `font: "mono"` and `bold: true` and reads the board
- **THEN** the shape is returned with `font: "mono"` and `bold: true`

#### Scenario: Back to the default
- **WHEN** an assistant updates that shape with `bold: false`
- **THEN** the shape is stored without `bold`

#### Scenario: Not a shape
- **WHEN** an assistant updates a sticky note with `bold: true`
- **THEN** the call fails with a message that a note has no text format, and nothing changes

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

### Requirement: Workshop tools
The MCP server SHALL offer tools that control the board timer and timer elements, read who is on a board, assign and shuffle people and start a breakout, place and count dots, open and close note inboxes, and read and write chat messages and comments, each with the rules and limits of the same action in the app. Tools that only read SHALL need `boards:read`, the others `boards:write` and the role editor. Tools that need the person's view SHALL NOT be offered.

#### Scenario: Starting the timer of a closed board
- **WHEN** an assistant calls `control_timer` with `start` and 300 seconds on a board nobody has open
- **THEN** the timer runs, and a person who opens the board sees it count down

#### Scenario: A viewer's token
- **WHEN** an assistant acting for a viewer calls `send_chat_message`
- **THEN** the call is refused and no message is written

#### Scenario: Bringing people
- **WHEN** an MCP client lists the tools
- **THEN** `bring_people` is not among them

### Requirement: Ordering and duplicating elements
The MCP server SHALL offer `order_elements`, which brings elements to the front or sends them to the back while keeping their order among themselves and skipping locked ones, and `duplicate_elements`, which copies elements up to 20 times with an offset and returns the copies with the ids of their originals. Both SHALL need the scope `boards:write` and the role editor, and one call SHALL create at most 200 elements.

#### Scenario: Copies in a row
- **WHEN** an assistant calls `duplicate_elements` for one note with `copies: 3` and `dx: 168`
- **THEN** three notes are created 168, 336 and 504 to the right of the original, each named with the original's id in the result

#### Scenario: A line between copied elements
- **WHEN** an assistant duplicates two shapes and the arrow that joins them
- **THEN** the copied arrow joins the two copies

#### Scenario: Too many
- **WHEN** an assistant calls `duplicate_elements` for 50 elements with `copies: 5`
- **THEN** the call fails and nothing is created

### Requirement: Tidying up a board

The `tidy_up` tool SHALL lay out the whole board, or the blocks of the given elements, so
that no two blocks overlap. Elements that belong together SHALL move as one block: a
group, a mind map, a table with its notes, a room or area with what lies in it, and a dot
with the element under it. Locked blocks and elements outside the scope SHALL stay, and
the layout SHALL NOT cover them. Modes SHALL be `compact`, `by_color`, `by_type` and
`clusters`, where each named cluster gets a heading.

#### Scenario: Compact

- **WHEN** an assistant tidies up a board of overlapping notes, a group and a locked note in mode compact
- **THEN** no two blocks overlap, the group keeps its shape and the locked note stays

#### Scenario: Clusters by topic

- **WHEN** an assistant tidies six notes into the clusters "Speed" and "Quality" and leaves one out
- **THEN** the two clusters get headings, the left-out note forms a cluster of its own, and other notes stay

#### Scenario: By colour

- **WHEN** an assistant tidies up in mode by_color
- **THEN** each colour forms a cluster

#### Scenario: Reading only

- **WHEN** a connection that may only read calls tidy_up
- **THEN** nothing moves

### Requirement: Notes high enough for their text

A sticky note that a tool creates, or whose text or width a tool changes without giving a
height, SHALL be high enough for its text: the text MAY be set smaller down to 10 px, and a
note whose text does not fit even then SHALL be made taller, never lower. Elements of the
same `create_elements` call that were placed below a note that grew and overlap it sideways
SHALL move down by as much. The result SHALL say how many notes were made taller.

#### Scenario: Long text on a new note

- **WHEN** an assistant creates a sticky note of the usual size with a long paragraph
- **THEN** the note is made taller, so that its text is set at 10 px or more

#### Scenario: A column of notes

- **WHEN** an assistant creates two notes one below the other and the upper one grows
- **THEN** the lower one moves down by as much, and a note beside them stays

#### Scenario: Short text

- **WHEN** an assistant creates a note with a few words
- **THEN** it keeps its size

#### Scenario: Changing the text

- **WHEN** an assistant gives an existing note a long text without a height
- **THEN** the note is made taller for it

### Requirement: Results and paging when reading
`read_board` SHALL return the reactions of a sticky note as counts per kind and the sliders of a mood meter as count, average, lowest and highest value, with single values and names only for a named meter, and SHALL take an `offset` to return the elements after the first 1,000.

#### Scenario: The second page
- **WHEN** an assistant reads a board of 1,400 elements with `offset: 1000`
- **THEN** the remaining 400 elements are returned

### Requirement: Creating boards and copying between boards
The MCP server SHALL offer `create_board`, which creates an empty board owned by the person, and `copy_elements_to_board`, which copies elements of a board the person can see to a board the person may edit, with their images, unlocked and under new ids. Both SHALL need the scope `boards:write`.

#### Scenario: Copying a canvas
- **WHEN** an assistant copies a table with its notes from one board of the person to another
- **THEN** the other board holds the table with the notes in the same cells

#### Scenario: No right on the target
- **WHEN** the person is a viewer of the target board
- **THEN** the call is refused and nothing is copied

### Requirement: Board tokens on the MCP server
With a token for one board, the MCP server SHALL list only that board, SHALL search only on it, SHALL refuse to create boards or copy to other boards, and SHALL answer every other board as not found.

#### Scenario: Listing boards with a board token
- **WHEN** an assistant with Anna's token for "Retro" calls `list_boards`
- **THEN** it gets only "Retro"

### Requirement: 2×2 matrices over MCP
`create_elements` SHALL create a 2×2 matrix from axis names, up to four quadrant titles and colours, with the size of a new matrix in the app, and `update_elements` SHALL change them.

#### Scenario: Five quadrants
- **WHEN** an assistant creates a matrix with five quadrant titles
- **THEN** the call fails with a message that a matrix has up to four, and nothing is created

### Requirement: Sorting notes into a matrix
The tool `sort_into_matrix` SHALL put existing sticky notes by id and new ones by text into named quadrants: a note already in its quadrant stays, the others are laid out in free places of their quadrant.

#### Scenario: Sorting
- **WHEN** an assistant calls `sort_into_matrix` with one existing note for `bottom-right` and a new note for `top-left`
- **THEN** reading the board gives the first note the quadrant `bottom-right` and the new one `top-left`

### Requirement: A matrix grows for its notes
Where the notes of `sort_into_matrix` do not fit, the matrix SHALL grow and what lies in it SHALL keep its place relative to the quadrants. A locked matrix SHALL NOT grow, and the call SHALL fail naming the lock.

#### Scenario: A full quadrant
- **WHEN** an assistant sorts twelve new notes into the top-left quadrant of a matrix of 400 by 300
- **THEN** the matrix is wider or higher, all twelve lie in the top-left quadrant, no two notes overlap, and a note that lay in the bottom-right quadrant still lies there

#### Scenario: Locked
- **WHEN** the matrix is locked and its top-left quadrant has no room for eight more notes
- **THEN** the call fails saying that the matrix is locked, and nothing moves

### Requirement: Rankings over MCP
`create_elements` SHALL create a ranking from a title and up to 50 entries in their shared order, with the defaults of a new ranking in the app, and `update_elements` SHALL change its title, highlighted places and the flags `own`, `named` and `frozen` without touching its entries or own orders.

#### Scenario: A new ranking
- **WHEN** an assistant creates a ranking with the entries Login, Dark mode and Export and `own: true`
- **THEN** reading the board gives the ranking with those entries in that order and `own: true`

#### Scenario: Too many entries
- **WHEN** an assistant creates a ranking with 51 entries
- **THEN** the call fails saying that a ranking holds at most 50, and nothing is created

### Requirement: Link cards over MCP
`create_elements` SHALL create a link card from an http or https address, read by the server with the checks of a card made in the app, at most five per call, and `read_board` SHALL give a card's address, site and description.

#### Scenario: A card from a page
- **WHEN** an assistant creates a link card for a page with a title, a description and a preview picture
- **THEN** the card is 320 by 288, and reading the board gives its address, title, site and description

#### Scenario: No web address
- **WHEN** an assistant creates a link card for `file:///etc/passwd`
- **THEN** the call fails saying that a link card takes a web address, and nothing is created

### Requirement: Polls over MCP
`create_elements` SHALL create a poll from a question and two to ten answers with the flags `multi`, `named`, `hidden` and `closed`, and `update_elements` SHALL change them, an answer that keeps its text keeping its votes. `read_board` SHALL give a poll's number of voters and, unless its result is hidden, the votes per answer, with names only on a named poll.

#### Scenario: Reading a result
- **WHEN** two people chose Sushi on an anonymous poll and an assistant reads the board
- **THEN** the poll has 2 voters, Sushi has 2 votes, and no names are given

#### Scenario: Hidden
- **WHEN** the poll's result is hidden and an assistant reads the board
- **THEN** the poll has 2 voters and no votes per answer

#### Scenario: One answer
- **WHEN** an assistant creates a poll with one answer
- **THEN** the call fails and nothing is created

### Requirement: Spinning a wheel over MCP
The tool `spin_wheel` SHALL spin a wheel of fortune as its button does, with the scope `boards:write` and the role editor, and SHALL name the entry the server picked. A spin while the wheel still turns or without entries left SHALL fail saying which; `startOver` SHALL bring back the entries taken out.

#### Scenario: A spin
- **WHEN** an assistant calls `spin_wheel` for a wheel with Ada, Bob and Grace while Ada has the board open
- **THEN** the result names one of them, and Ada's tab gets the same spin

#### Scenario: Still turning
- **WHEN** an assistant calls `spin_wheel` again one second later
- **THEN** the call fails saying that the wheel is still turning

### Requirement: Timelines over MCP
The tools `create_timeline`, `change_timeline` and `put_on_timeline` SHALL create and change timelines with milestones, phases and notes at dates, with the scope `boards:write`, and lay them out as the app does. `read_board` SHALL give a timeline's range, scale, milestones and phases, and a note's date on a timeline.

#### Scenario: Notes at one date
- **WHEN** an assistant creates a timeline with two notes at the same date
- **THEN** the notes lie one above the other inside the timeline, and reading the board gives both that date

#### Scenario: A scale too fine
- **WHEN** an assistant sets the scale `day` on a timeline of ten months
- **THEN** the call fails naming `week` as the finest scale that shows it, and nothing changes

#### Scenario: Outside the range
- **WHEN** an assistant puts a note at a date after the timeline's end
- **THEN** the call fails saying that the date is outside the timeline

### Requirement: Drawing with the pen over MCP
The tool `draw_with_pen` SHALL draw up to 200 strokes given as SVG path data, each with a pen colour, a width from 1 to 32 and optionally as a highlighter stroke, and store them as pen strokes of the person: curves as points close enough to look round, corners sharp, every part of a path that starts with a move as a stroke of its own.

#### Scenario: A corner stays sharp
- **WHEN** an assistant draws the path `M0 0 L100 0 L100 100`
- **THEN** the stroke passes through the point 100, 0

#### Scenario: Read-only token
- **WHEN** an assistant with a token that only reads calls `draw_with_pen`
- **THEN** the call fails and nothing is drawn

### Requirement: Place, size and group of a drawing
With `w` a drawing of `draw_with_pen` SHALL be scaled to that width, with `x` and `y` its top left SHALL lie there, and without them it SHALL go into free space. Several strokes of one call SHALL form one group, a drawing, and the answer SHALL give it as one entry with its id.

#### Scenario: A drawing at a place
- **WHEN** an assistant draws a circle and a square as two paths with `x` 100, `y` 200 and `w` 300
- **THEN** the board has two pen strokes of one group whose common box starts at 100, 200 and is 300 wide

### Requirement: Detailed drawings in several calls
With `canvas`, the size of the paths' own coordinate system, `draw_with_pen` SHALL place and scale that canvas instead of the box around the strokes, so that the same `canvas`, `x`, `y` and `w` put the strokes of several calls into one picture. With `drawing`, the id of a drawing on the board, the new strokes SHALL join that drawing, on top of its earlier strokes; an id that names no drawing SHALL be refused.

#### Scenario: A second call draws on
- **WHEN** an assistant draws two strokes on a canvas of 400 by 300 with `x` 1000, `y` 500 and `w` 800, and then one more stroke from 300, 200 with the same canvas and place and the drawing's id
- **THEN** the drawing has three strokes and the new one starts at 1600, 900

### Requirement: Drawings are read and moved as one
`read_board` SHALL give the pen strokes of a group of two or more as one entry of type `drawing` under the group's id, with the box around them, their number and their colours, and SHALL give the single strokes when pen strokes are asked for by type. `move_drawing` SHALL move all strokes of a drawing by the same amount, so that the box around it starts at the given place.

#### Scenario: A drawing of many strokes
- **WHEN** an assistant reads a board with a drawing of 300 strokes and two sticky notes
- **THEN** the answer lists three entries

#### Scenario: A drawing is moved
- **WHEN** an assistant moves a drawing whose box starts at 1200, 700 to 200, 0
- **THEN** every point of the drawing lies 1000 further left and 700 further up

### Requirement: Paths that cannot be drawn
`draw_with_pen` SHALL refuse path data it cannot read, a colour that is no pen colour, a width outside 1 to 32, more than 200 strokes, and a drawing larger than 10,000 board units or of more than 40,000 points, with a message that says what to change, and SHALL then draw nothing of the call.

#### Scenario: Broken path data
- **WHEN** an assistant draws two paths and the second is `M10 10 X5`
- **THEN** the call fails naming the second stroke, and no stroke is on the board

### Requirement: Moving pen strokes
`update_elements` SHALL move a pen stroke when given `x` and `y`: by the difference to the place `read_board` gives for it, so that strokes moved by the same amount keep their places relative to each other. It SHALL refuse `w` and `h` for a pen stroke.

#### Scenario: Strokes are moved one by one
- **WHEN** an assistant adds 500 to the `x` of every stroke of a drawing
- **THEN** every point of the drawing lies exactly 500 further right

### Requirement: Shapes high enough for their text

A shape that a tool creates, or whose text, text format, size or kind a tool changes, SHALL be
high enough for its text at the text size, font and weight of its format, as the web app makes
a shape when its text is typed or formatted there, so that it does not change its size when
someone formats it later. A shape SHALL never be made lower.

#### Scenario: Large text in a new shape

- **WHEN** an assistant creates a rectangle of the usual size with a long text at text size `l`
- **THEN** the rectangle is made taller, so that its text fits at that size

#### Scenario: A larger text size

- **WHEN** an assistant gives an existing shape a larger text size, even with a height
- **THEN** the shape is made taller for its text

#### Scenario: Short text

- **WHEN** an assistant creates a shape with a few words
- **THEN** it keeps its size

### Requirement: Room below a shape that grew

Elements of the same `create_elements` call that were placed below a shape that grew for its
text and overlap it sideways SHALL move down by as much, as below a note, and the result SHALL
count the shape among the elements made taller.

#### Scenario: A shape above another

- **WHEN** an assistant creates two shapes one below the other and the upper one grows
- **THEN** the lower one moves down by as much

### Requirement: Filled areas in a drawing
A stroke of `draw_with_pen` SHALL take `fill`, a shape colour, and `fillOpacity`, and be stored as a filled pen stroke. A colour that is no shape colour or an opacity that is not one of the steps SHALL be refused.

#### Scenario: A filled form
- **WHEN** an assistant draws a closed path with `fill` yellow and `fillOpacity` 40
- **THEN** the board has a pen stroke with that fill and opacity

### Requirement: Labels of a drawing
`draw_with_pen` SHALL take labels, each a text at a point of the drawing's coordinates with a size of free text and an anchor, and create them as free texts wide enough for their words, in the group of the drawing. `move_drawing` SHALL move them with the strokes. The answer SHALL name the labels that lie on lines of the call or on another label.

#### Scenario: A label in the middle of a room
- **WHEN** an assistant draws a rectangle from 0, 0 to 400, 300 and a label "Schlafzimmer" at 200, 150 with anchor middle
- **THEN** a free text "Schlafzimmer" lies centred on that point, on one line, in the group of the drawing, and is not named as covered

#### Scenario: A label on a line
- **WHEN** an assistant places a label across a line of the same call
- **THEN** the answer names the label as covered

#### Scenario: The drawing is moved
- **WHEN** an assistant moves the drawing by 500 to the right
- **THEN** its label lies 500 further right as well
