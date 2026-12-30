/**
 * Realistic sample reports for a visitor to try at once.
 * They use the same labelled text format that testers send from the tester side.
 * Top group: three testers hit the same crash when they open the map.
 */
export const SAMPLE_REPORTS = `Tester: Mira
What happened: The game closed to my desktop the moment I opened the map at the market. I lost about twenty minutes of play.
Expected: The map screen should open so I can pick a route.
Where: Market district, after the second bell
Severity: 5
Device: Windows PC, keyboard
Level: Chapter 2 - Market

Tester: Dev
What happened: Opened the map from the pause screen and the whole thing crashed. Back to desktop, no warning.
Expected: The map opens so I can choose where to go.
Where: Pause menu > Map
Severity: 4
Device: Steam Deck
Level: Chapter 2 - Market

Tester: Priya
What happened: My game shut down when I pressed the map button. Third time tonight. It goes black, then I am on my desktop.
Expected: I can look at the map without losing my place.
Where: Anywhere in the market
Severity: 5
Device: Windows PC, controller
Level: Chapter 2 - Market

Tester: Sam
What happened: My character freezes in place after a dodge roll near a wall. I can still move the camera, but not the character.
Expected: I can keep moving after I dodge.
Where: Market alley, next to the bakery wall
Severity: 4
Device: Windows PC, controller
Level: Chapter 2 - Market

Tester: Jonah
What happened: After I dodge into the fence by the dock, movement stops responding. I have to reload from the last checkpoint.
Expected: Dodging should not trap my character.
Where: Dock fence
Severity: 4
Device: Steam Deck
Level: Chapter 2 - Docks

Tester: Ana
What happened: I bought the brass key from the trader, quit to the menu, and when I came back the key was gone. My purchase was not saved.
Expected: My purchase stays saved after I reload.
Where: Market trader
Severity: 4
Device: Windows PC, keyboard
Level: Chapter 2 - Market

Tester: Leo
What happened: I closed the game after opening the gate, then loaded my save. The gate was shut again and I had to do the lighthouse climb twice.
Expected: The game remembers that I opened the gate.
Where: Lighthouse gate
Severity: 3
Device: Nintendo Switch
Level: Chapter 2 - Docks

Tester: Nia
What happened: The objective text on the map is tiny. I had to lean in to read the clue.
Expected: I can read objectives without squinting.
Where: Map screen
Severity: 2
Device: Handheld, 6-inch screen
Level: Chapter 2 - Market

Tester: Omar
What happened: The music stops completely after I leave the market and never comes back until I restart.
Expected: The market music fades out and the dock music starts.
Where: Path from the market to the docks
Severity: 3
Device: Windows PC
Level: Chapter 2 - Market`;
