# Owner feedback (collecting, 2026-12-18)

No site changes from this list until the owner says "done" or "go".

## Round 1 (six screenshots)
1. **Film doors look shabby and 2D.** Flat dark panels with a thin outline. Feels cheap.
2. **Doors don't match what opens.** The doors sit in the middle of the screen, but what comes out fills the whole page.
3. **Turn doors.** Going full screen is fine, but they still look 2D and open strangely. The prayer flame is still visible, moving away, while they open.
4. **Prayer: "Hold to brighten the flame" does very little.** The button doesn't visibly change much.
5. **Heritage: overlap.** "From your children at Heritage of Faith, Lekki." runs into the MUM photo card and her quote.
6. **Turn landing: "Here we are, walking." and the 3 John 1:4 verse sit on top of the photos** and are hard to read. The "Hear them" button wasn't obvious as something to play (owner: fine).
7. **Song: the player feels wrong.** The pill border around "Hear the song" doesn't look good (label also wraps to two lines). The Lekki Choir photo feels a bit off (owner: fine for now).
8. **Film section (seen in screenshot, not said):** a hard horizontal edge runs across the screen behind the film poster (warm top half, navy bottom half).

## Round 2 (after phase 1, 2026-12-18)
- Owner: the new door "is not bad at all".
- 9. **Players, don't forget.** Every play control (Song, "Hear them", the new video below) should be one player design, not a pill.
- 10. **The last page overlap (Happy Birthday) stays on the list.** Same as item 5.
- 11. **A photo becomes a video.** The owner said one section's picture will be a video, so it needs the same player. Answered 2026-12-18: the Witnesses card "Mr & Mrs Adeniji" (slot witnesses.1). Its photo becomes a video (testimony from the committee), played with the shared player.

## Round 3 (after phase 3, 2026-12-18). For the next chat.
- 12. **One song for the whole site.** Right now the music changes and cuts short in every section. Cause: `BEDS` in `src/audio/engine.ts` gives Walkway, Lamps, Witnesses and the Turn each their own music track (`walkway.music`, `lamps.music`, `witnesses.music`, `turn.music`), and each section switch crossfades to a new one. Owner wants ONE song running under the whole site, carrying on across sections. Room sounds (ambience) can stay if they sit under the one song; check with the owner if unsure.
- 13. **The Joyful Sounds song is the only exception.** In the Song section the choir's song plays. When you press stop (or leave), the site song comes back and carries on from where it was, not from the start.
- 14. **Fade at the top cuts into headings.** A dark fade band at the top of the screen sits over the top of section headings ("FATHER" in Father, "Through the doors" in Film; owner screenshots 2 and 3, desktop). Headings should sit clear of it, or the fade should be lighter or shorter.
- 15. **Buttons hide while scrolling.** "Chapters", "See everything", the sound button and "Skip to the doors" should slide away when you scroll down and come back when you scroll up (like a phone browser's address bar). They must always come back at the top of the page and when you stop near the end.
- Screenshot 1 (desktop): the witness card "Mr & Mrs Adeniji" with a dark, blurry photo. Owner confirmed 2026-12-18: this is the photo that becomes a video (item 11).
