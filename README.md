# Velune

Type an idea. Get a video with sound.

A mobile-first text-to-video site. This version runs in **demo mode**: every generation
shows a built-in sample clip, so the whole flow can be tried before the GPU backend
(MiniMax H3 on Modal) is connected.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000 on your phone or in a narrow browser window.

## Screens

- `/` Create: prompt, start-frame photo, model picker (MiniMax H3), length 5s/10s/15s
- `/generating` progress (the moon fills as the video renders)
- `/video` result: play, save, share, remix
- `/library` your videos (saved in this browser)

## Connecting the real backend later

All demo logic lives in `lib/videos.ts` and `components/GeneratingScreen.tsx`
(the fake 7-second timer). Replace those with calls to the Modal endpoint.
