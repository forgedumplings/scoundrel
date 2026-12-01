# Scoundrel

A dungeon solitaire game for one player. [Play Scoundrel](https://forgedumplings.github.io/scoundrel/)

[Play The Last Brazier](https://forgedumplings.github.io/scoundrel/last-brazier/), a standalone Scoundrel edition. Face eight kinds of undead with four weapons and four potions across sixteen illustrated rooms. The title screen offers a teaching hand, a shuffled descent and a route through the crypt.

## How to play

Clear all 48 cards before your health reaches 0. You start unarmed with 20 health and four cards on the table. Play three in any order. The fourth stays, and the deck refills the empty spaces. When the deck runs out, play every card left on the table.

| Card | What happens |
| --- | --- |
| ♣ Clubs, ♠ spades and jokers | Fight an enemy. You lose its value in health, minus any damage your weapon blocks. Jacks are 11, queens 12, kings 13, aces 14 and jokers 15. |
| ♦ Diamonds | Replace your weapon. The diamond’s value is its power, the most damage it can block per fight. A new weapon starts with a limit of **Any**. |
| ♥ Hearts | Heal the card’s value, up to 20 health. Play an enemy or diamond between hearts. A second heart in a row heals 0, even in a new room. |

After a block, your **weapon limit** is one less than that enemy’s value. With a 6♦, an 8♣ costs 2 health and sets the limit to 7. Fight an 8♠ next and your weapon breaks. You lose 8 health.

**Skip** shuffles an untouched room back into the deck and deals four cards. You can’t skip twice in a row or with an empty deck.

## Controls

- Tap or click a card to play. With **Hold for tips** on, hold a card to preview its effect or a stat to read its rule. Release a preview to keep the card.
- On a keyboard, Tab between cards, Enter to play, or hold Space to preview with tips on.
- **Practice** pauses your run so you can try the current room. Press it again to restore your cards and stats.
- **Settings** controls the Practice button, hold tips, animations, combat stage, music and sound effects. [Listen to the soundtrack](https://forgedumplings.github.io/scoundrel/assets/music/scoundrel.m3u)

## Saved games and scores

Your browser saves after each move. Choose **Resume** to keep playing or **Last game** to review your last run, including quits. **Scores** ranks wins and losses on this device. Your score is the number of cards you played out of 48. The timer pauses during practice, in the menu and while the game is in the background.

## Run locally

From the project folder, run `python -m http.server 8000` and open [the local game](http://localhost:8000/). The game uses plain HTML, CSS and JavaScript with bundled artwork.

## Credits

The original solitaire dungeon game is by Zach Gage and Kurt Bieg. This edition follows the combat and deck variant in Alex Petcoglo’s *Battle of Cards* and features original illustrated playing cards and animations. [Original Scoundrel rules](https://www.stfj.net/art/2011/Scoundrel.pdf) · [Battle of Cards](https://rckt.cc/experiments/40)

The menu lettering adapts Rodrigo Fuenzalida and Nicolas Massi’s *Pirata One*, with a spade-cut S and a dagger-shaped final l drawn for Scoundrel. [Original typeface](https://github.com/google/fonts/tree/main/ofl/pirataone) · [Font license](assets/fonts/OFL.txt)
