# NEXUS PLAY

A lightweight browser game hub for **NEXUS FUTSAL** and **REAL DRIVE**, with Supabase Realtime rooms and mobile-friendly controls.

## Publish

The site is static. GitHub Pages should publish the repository root from the `main` branch.

## Games

- **NEXUS FUTSAL** — 3D futsal. A room host and one guest can control separate players (host: home forward, guest: away forward). The two browser instances exchange player input through Supabase Realtime and start the match after both report ready.
- **REAL DRIVE** — 3D free-driving game. Room participants broadcast their vehicle transforms; other participants appear as translucent remote cars. Remote cars are visual representations only and do not yet collide with the local vehicle or share physics authority.
- The REAL DRIVE garage includes per-camera-mode angle, distance, height and look-target controls.

## Online rooms

1. Open NEXUS PLAY on both devices.
2. Open Settings and make sure both devices use the same Supabase Project URL and public publishable key (or legacy anon key).
3. On the host, select the game in the room dialog, create a room and share the six-digit code.
4. On the second device, join with that code.
5. The host starts the selected game from its game card. FUTSAL waits until both game frames are ready before starting the match.

No database table or SQL setup is required; rooms use Supabase Realtime Broadcast channels. The Supabase project must allow public access to the broadcast channels. Both devices need internet access and the same Supabase settings.

## Important limitations

- This is an early multiplayer prototype. FUTSAL synchronizes player input and simulates the match locally on both devices; it is not an authoritative server simulation, so network delay or device performance can cause state drift.
- REAL DRIVE shares remote vehicle positions as visual ghost cars. It does not yet synchronize collisions, traffic physics, or vehicle damage.
- Six-digit room codes are temporary convenience codes, not strong authentication. Only share them with people you trust.
- Realtime availability and latency depend on the Supabase project and network.
- External game assets, fonts, and Supabase's JavaScript client require internet access.
- Never put a Supabase service-role or secret key in frontend code. Use only a public publishable/anon key.
