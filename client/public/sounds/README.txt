Place the chat notification sound in this folder.

Expected file name: message-notification.mp3
Full path:         client/public/sounds/message-notification.mp3

If your sound file uses another format (for example .wav or .ogg), either
convert it to .mp3 or change SOUND_SRC in
client/src/lib/notification-sound.ts to match the file name.

Vite serves this folder at /sounds, so the running app loads the audio from
/sounds/message-notification.mp3.
