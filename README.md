# உழவு (Uzhavu) — Voice Farming Assistant

A single-screen React Native (Expo, TypeScript) voice conversation UI for Tamil-speaking
farmers. Everything is mocked in the app: microphone levels, speech, transcript and replies.
No backend, no auth, no navigation, no other screens.

## Run it in Expo Go

```bash
# 1. install dependencies
npm install

# 2. start the Expo dev server
npx expo start

# 3. open the app
#    - phone: install Expo Go, then scan the QR code from the terminal
#    - web preview: press  w  in the same terminal
```

Skip step 1 if `node_modules` already exists. The project is managed-workflow only:
no `expo prebuild`, no `android/` or `ios/` folders, no custom dev client.

## What is on the screen

- Flat sunset scene (three hard-edged sky bands, sun disc, gopuram, coconut palms, paddy rows).
- The uzhavar character drawn as layered SVG and animated with Reanimated: idle, listening,
  thinking and speaking poses, plus blinking and breathing in every state.
- State label, caption panel with word-by-word highlight while speaking, pull-up conversation
  history, and the mic dock (mic / keyboard / replay last answer).
- Splash moment where the brand disc springs in and the rays fade in one by one.

- Tamil ⇄ English toggle (the தமிழ் | EN pill, top right). It switches every label, hint and
  screen-reader string, and the mocked conversation re-renders in the chosen language.
- Ambient scene life: Thanjavur Periya Kovil on the horizon, the Kaveri and an irrigation
  channel through flooded paddy, egrets and crows in the fields, birds crossing the sky.

**Preview all four animations:** long-press the உழவு wordmark in the top bar to open the
hidden dev panel and force any state.

## Layout

```
app/_layout.tsx              fonts + native splash, safe-area provider, one route
app/index.tsx                the single voice-conversation screen
components/uzhavu/           UzhavuLogo, FarmerCharacter, SunsetScene, SceneLife, StateLabel,
                             CaptionPanel, ConversationHistory, MicDock, BorderPattern,
                             DevStatePanel, SplashOverlay
hooks/use-voice-agent.ts     the only source of state: mocked STT → thinking → TTS
hooks/use-language.tsx       Tamil / English context used by every component
constants/uzhavu-i18n.ts     all UI strings + mocked conversation content, in both languages
constants/uzhavu-theme.ts    colours, spacing, radius, borders, fonts
```

## State machine

```
idle --tap mic--> listening --tap mic / 4s silence--> thinking (2s) --> speaking --> idle
tap mic while speaking or thinking  --> listening (interrupts the answer)
```

Speech length is derived from the answer text, and word highlighting runs on the same timer.
`amplitude` is a Reanimated shared value in `0..1`, mocked with randomized timers.

## Where the real services plug in

`hooks/use-voice-agent.ts` is the only file that needs to change for a real backend:

| Concern | Marker in the file |
| --- | --- |
| Speech-to-text | `REAL STT:` comments around `finishListening`, the mocked silence timer, and the user message |
| Language model | `REAL LLM:` comment in `thinkThenSpeak` — await the real answer there |
| Text-to-speech | `REAL TTS:` comment in `speak` — drive `highlightIndex` from word callbacks and `amplitude` from playback metering |

The UI depends only on the hook's return value, so swapping the mock for real calls does not
touch any component.

## Publish to GitHub

This folder is already a git repository with one commit, ready to push to
`https://github.com/Nitesh-code-droid/Uzhavu` (branch `main`):

```bash
git remote add origin https://github.com/Nitesh-code-droid/Uzhavu.git
git push -u origin main
```

Use a personal access token with `repo` scope when Git asks for a password.

## Expo Go constraints

Every dependency is Expo Go compatible and installed with `npx expo install`:
`react-native-reanimated`, `react-native-svg`, `react-native-safe-area-context`, `expo-haptics`,
`expo-font`, `@expo-google-fonts/*`. The Reanimated Babel plugin is injected automatically by
`babel-preset-expo` in SDK 54 (via `react-native-worklets/plugin`), so `babel.config.js` stays
untouched. Haptics are guarded so they silently do nothing on web.
