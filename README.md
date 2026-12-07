AlphaSeek Mission Control | Interactive replays

3 Drones: Mission 12, seed 111, 3/3 targets matched in 240.188 simulation seconds
5 Drones: Mission 14, seed 111, 3/3 targets matched in 270.092 simulation seconds
Both recordings report zero crashes. They used different experiment configurations.

Publish
Upload the contents of AlphaSeek_Replays to a static HTTPS host, preserving folders.
Serve index.html as the default page. There is no build step or simulation server.
Use the deployed URL followed by either of these fragments:
  #/replay/3-drones
  #/replay/5-drones
Append /drone/drone1 to open Drone 1 directly.

Offline
From the directory containing AlphaSeek_Replays, run:
  python3 -m http.server 8773 --bind 127.0.0.1 --directory AlphaSeek_Replays
Open http://127.0.0.1:8773/ on the same computer. Keep the terminal running.
The folder must be served over HTTP; opening index.html directly will block data loading.

The viewer replays the two exported recordings. Each viewer has independent replay
controls. Start, stop and drone commands belong to the original local operator UI.
