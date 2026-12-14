<p align="center"><img src="assets/icon.svg" width="96" alt="Inline App Volume icon"></p>

# Inline App Volume

A GNOME Shell extension that adds a volume slider for every application playing
audio directly into the Quick Settings menu, right below the built-in volume,
microphone and brightness sliders. No separate "Mixer" submenu to open.

- The app's icon and name are shown to the left of its slider; for browsers
  and media players the label shows what is playing instead (e.g. the
  YouTube video's tab title), and it updates when that changes
- Click the icon to mute / unmute the app
- Sliders appear when an app starts playing audio and disappear when it stops
- Background clients that keep an idle stream open (e.g. speech-dispatcher,
  which browsers start for text-to-speech) are hidden

Works with GNOME Shell 51 on PipeWire (pipewire-pulse) or PulseAudio.

## Installation

### From extensions.gnome.org

Install it from [extensions.gnome.org](https://extensions.gnome.org/extension/12342/inline-app-volume/) (pending review), or with the *Extension Manager* app.

### From source

```sh
git clone https://github.com/ErcouldnT/inline-app-volume.git ~/inline-app-volume
ln -s ~/inline-app-volume ~/.local/share/gnome-shell/extensions/inline-app-volume@ercouldnt.github.io
```

On Wayland, log out and back in so GNOME Shell picks up the new extension, then:

```sh
gnome-extensions enable inline-app-volume@ercouldnt.github.io
```

On X11 you can instead restart GNOME Shell with <kbd>Alt</kbd>+<kbd>F2</kbd>, `r`.

## Uninstall

```sh
gnome-extensions disable inline-app-volume@ercouldnt.github.io
rm ~/.local/share/gnome-shell/extensions/inline-app-volume@ercouldnt.github.io
```

## License

GPL-2.0-or-later
