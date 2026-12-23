# Design

## Same reading as the toolbar

`LinkPreviews.resolve` is called with the board and the person, so the access check (editor), the SSRF guard, the budget of 12 seconds and the switch `boardcraft.links.previews` hold as for a card made by hand. Where previews are off, the card has the address and the site only, as in the app.

## The typed-address rule

The rule of images (#338) applies unchanged through `Bearer.mayFetch`: the panel's bearer carries the request's text, and an address that is not in it is refused with a message that tells the model to ask the person. A card is cheap to make by hand, so no exception is made for addresses on the board.

## Limits

Five cards per call, counted apart from the five images, so that one call cannot keep the server reading pages for a minute.
