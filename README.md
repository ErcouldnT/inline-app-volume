# Inline App Volume

GNOME Shell eklentisi: Hızlı Ayarlar menüsünde ses / mikrofon / parlaklık
çubuklarının hemen altına, ses çalan her uygulama için ayrı bir ses çubuğu ekler.
Ayrı bir "Mixer" menüsü açmaya gerek kalmaz.

- Uygulama simgesi ve adı çubuğun solunda görünür
- Simgeye tıklamak uygulamayı sessize alır / sesini açar
- Uygulama ses çalmaya başlayınca çubuk belirir, kapanınca kaybolur

GNOME Shell 50–51, PipeWire (pipewire-pulse) veya PulseAudio ile çalışır.

## Kurulum

```sh
git clone <repo-url> ~/inline-app-volume
ln -s ~/inline-app-volume ~/.local/share/gnome-shell/extensions/inline-app-volume@erkut.local
```

Wayland'de oturumu kapatıp açın, ardından:

```sh
gnome-extensions enable inline-app-volume@erkut.local
```
