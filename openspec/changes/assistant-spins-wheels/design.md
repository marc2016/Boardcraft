# Design

## Through the board's own message

`BoardRooms.command` already runs `timer`, `breakout`, `inbox`, `chat` and `comment` for an assistant with a stand-in connection. `wheel` joins them, so the spin goes through `WheelSpins.apply` with the room's clock and random source, is stored in the person's name and broadcast like a spin from a browser. The outcome carries the wheel's data afterwards.

## Telling a spin that did not happen

`WheelSpins.apply` returns nothing for a spin while the last one turns (5 s) or without entries left. The tool compares the spin's time before and after: unchanged and less than five seconds old means "still turning", otherwise "every entry was picked". The stand-in's echo of the unchanged element is not read as "element gone" for wheels.

## Telling the pick early

The result names the pick at once, while browsers still show the wheel turning; the result says so, so that the model can phrase it ("the wheel stops at …").
