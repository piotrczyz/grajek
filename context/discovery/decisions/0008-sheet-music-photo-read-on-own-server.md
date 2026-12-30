# Sheet music photos are read on our own server

Status: accepted (where the photo is read). Date: 2026-12-30. Going live stays open, see Consequences.

A player should be able to photograph printed sheet music and play it. The photo is read by our own small server (`services/nuty/`, the open-source engine homr), not on the phone and not by an outside recognition company. It stays inside Firebase: the phone talks only to Cloud Functions, the photo waits in Storage and the result (MusicXML, ADR 0007) in Firestore, and the rules of both deny every direct access. The photo is deleted as soon as it is read, the result when the phone has picked it up, or after a day. The piece itself is stored only on the phone.

**Considered Options:** reading on the phone (recommended by the assistant, not chosen: keeps the photo on the phone and works offline, but needs a download of about 160 MB and a rewrite of the engine's non-model code, and was not proven on an iPhone); no photo at first, only typing notes in or loading a MusicXML file; an outside recognition service (rejected: photos would go to another company).

**Evidence:** a trial with 8 one-voice melodies, simulated photos only. Ordinary photos: 338 of 338 notes right. Hard photos (shadow, bent page, blur): 293 of 338. No real phone photos, chords, second voices or handwriting were tried.

**Consequences:** adding a piece from a photo needs the internet; playing it does not. The read can be wrong, so the player checks and corrects it before saving. A photo taken by a child reaches a server, so going live waits for the legal answer (test O1). The server costs money while it reads, so the functions limit the number of photos per device and per day.
