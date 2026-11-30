# Scoundrel

[Play Scoundrel in your browser](https://forgedumplings.github.io/scoundrel/)

Survive a shuffled deck of 48 illustrated playing cards with 20 health. Each room deals four cards. Play three in any order and carry the fourth into the next room. Clear the last card alive to win. Your browser saves your run after each move.

## At the table

Tap or click a card to play. With **Hold tips** enabled, hold a card to see its effect beneath the card and beside your current stats. Release to clear both previews and leave the card on the table. Hold a stat to see how it works.

Choose **New Game** to deal a fresh hand, or **Resume** to return to a saved game. **Scores** opens the local leaderboard. The menu also contains the guide and settings.

Press **Practice** to try the current room. Press it again to restore your real hand and stats. Practice stops when you finish the room or run out of health. The **Practice rooms** setting controls whether the button appears on the table. Practice rooms, hold tips and motion start enabled. Your browser remembers your choices.

Clubs are woodland fighters, spades belong to the iron court, and each Joker has its own act. Your duelist stands in the gallery above your hand, carrying the diamond you equipped. Fights, healing and equipment changes play out there. Health, power and weapon limit update as soon as you play. Choosing another card starts its animation immediately. A surviving duelist counters the enemy. A lethal hit or dungeon clear ends with a one-second verdict at the centre of the screen, followed by your run summary. With motion enabled, the verdict appears after the final combat animation. The **Combat stage** setting starts enabled. Switch it off for miniature duels in the Weapon power box.

Diamonds range from a sewing needle to a two-handed greatsword. Hearts range from a single dewdrop to a crowned decanter. Each item has its own illustration, and the same item appears when you equip it or heal.

Seven original pieces play in sequence from the first deal, with plucked strings, bowed bass, reed and glass. The music softens when you open the menu and pauses when you leave the tab. Each clash pairs the attacking fighter’s weapon with the diamond you carry or an unarmed hit. A full block rings clear, a partial block adds a muffled impact, and a broken weapon snaps. **Music** and **Sound effects** have separate switches in Settings. [Open the soundtrack playlist](https://forgedumplings.github.io/scoundrel/assets/music/scoundrel.m3u)

On a keyboard, Tab between cards. Enter or a quick Space press plays the focused card. Hold Space to preview it.

| Card | Effect |
| --- | --- |
| ♣ Clubs, ♠ spades and Jokers | Fight an enemy of the printed strength. Jacks are 11, queens 12, kings 13, aces 14 and Jokers 15. |
| ♦ Diamonds | Equip a weapon of the printed power. It can block any enemy on its first fight. |
| ♥ Hearts | Restore up to the printed amount, capped at 20 health. After a heart, play an enemy or a weapon before another heart can heal. |

**Weapon power** is how much damage your weapon can block. **Weapon limit** is the strongest enemy it can block next. For example, a power-6 weapon against an eight blocks six damage, costs two health and sets the limit to seven. Facing an eight or higher next breaks the weapon and deals the full hit. Equipping a new diamond resets the limit.

**Skip room** shuffles an untouched room back into the deck and deals four replacements. You can skip before playing a card, with cards left in the deck, and once between played rooms. The deck counter counts only undrawn cards. When it reaches zero, the cards on the table still need to be played.

## High scores

Finishing a real run records the date, active play time, remaining cards on the table and in the deck, health, and equipped weapon power. Scores stay in this browser on this device. The clock pauses in the menu, during practice and while the game is in the background.

You can end a run from the menu. Its result and card history, including room skips, remain available to review. Starting a new game asks for confirmation once you have played a card or skipped a room in the current run. After a finished run, New Game deals immediately. Wins and losses enter the leaderboard.

Clears rank first. Ties go to fewer remaining cards, higher health, higher weapon power, then a faster time. A run already in progress when timing was introduced shows a plus beside its recorded time.

## Run locally

From the project folder, run `python -m http.server 8000` and open [the local game](http://localhost:8000/). The game uses plain HTML, CSS and JavaScript with bundled artwork.

## Credits

The original solitaire dungeon game is by Zach Gage and Kurt Bieg. This edition follows the combat and deck variant in Alex Petcoglo’s *Battle of Cards* and features original illustrated playing cards and animations. [Original Scoundrel rules](https://www.stfj.net/art/2011/Scoundrel.pdf) · [Battle of Cards](https://rckt.cc/experiments/40)

The menu lettering adapts Rodrigo Fuenzalida and Nicolas Massi’s *Pirata One*, with a spade-cut S and a dagger-shaped final l drawn for Scoundrel. [Original typeface](https://github.com/google/fonts/tree/main/ofl/pirataone) · [Font license](assets/fonts/OFL.txt)
