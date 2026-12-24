# NEXUS PLAY

A lightweight browser gaming hub with a console-inspired dashboard, a playable arcade football demo, and a phone-as-controller prototype powered by Supabase Realtime.

## Run / publish

The site is static. Publish the repository root with GitHub Pages (branch main, folder /(root)).

## Configure realtime controller

1. Create a free Supabase project at https://supabase.com/dashboard.
2. Wait for the project to finish provisioning.
3. In the project dashboard, open Project Settings → API (or the API keys page).
4. Copy the Project URL and the public publishable key (sb_publishable_...) یا کلید قدیمی anon. Never use the service_role or secret key in the browser.
5. Open NEXUS PLAY, select Settings (gear icon), paste the URL and public key, and save.
6. On the host computer / TV browser, select Create room. The app creates a temporary six-digit room code.
7. On the phone, open the same website, select Join with code, enter the six digits, and connect.
8. Start the football demo on the host. The phone's directional pad and Shoot button send controller events to the host through Supabase Realtime.

No database table or SQL setup is required for this prototype; it uses public Realtime Broadcast channels. در تنظیمات Realtime پروژه، گزینه Allow public access to channels باید فعال باشد (در حالت پیش‌فرض معمولاً فعال است). Both devices need internet access and must use the same Supabase project settings.

## Important limitations

- This is an early prototype, not a production multiplayer game. The phone acts as a remote controller for the host's game; it does not yet create a separate online player or synchronize a full multiplayer match.
- Six-digit room codes are temporary convenience codes, not strong authentication. Only share them with people you trust; do not send sensitive data through these channels.
- Realtime availability and latency depend on the Supabase project limits and the network/ISP. Test on the networks where you intend to play.
- External font and Supabase JavaScript CDN loading require network access.
- Never put Supabase service_role or secret keys in frontend code.
