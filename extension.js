import Clutter from 'gi://Clutter';
import GObject from 'gi://GObject';
import Gvc from 'gi://Gvc';
import Shell from 'gi://Shell';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as Volume from 'resource:///org/gnome/shell/ui/status/volume.js';
import {QuickSlider} from 'resource:///org/gnome/shell/ui/quickSettings.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

const N_COLUMNS = 2;

// Generic media names that say nothing about what is playing
const GENERIC_TITLES = new Set(['', 'playback', 'audiostream', 'audio stream',
    'audiocallbackdriver', 'output', 'simple dsp']);

// Background clients that keep an idle playback stream open and are not
// something the user would want a slider for. Matched against the stream's
// application.name, so keep the patterns narrow: games and other real apps
// must never match.
const HIDDEN_APPS = [
    /^speech-dispatcher/i, // text-to-speech daemon started by browsers (sd_dummy, sd_espeak-ng, ...)
];

function isHidden(stream) {
    // Streams created by a module (loopback, combine-sink) have no client app
    if (stream.is_virtual)
        return true;
    const name = stream.get_name?.() ?? '';
    return HIDDEN_APPS.some(re => re.test(name));
}

function findApp(stream) {
    const sys = Shell.AppSystem.get_default();
    const ids = [stream.get_application_id?.(), stream.get_icon_name?.(), stream.get_name?.()]
        .filter(Boolean);
    for (const id of ids) {
        const app = sys.lookup_app(`${id}.desktop`) ??
            sys.lookup_desktop_wmclass(id) ??
            sys.lookup_startup_wmclass(id) ??
            sys.lookup_heuristic_basename(id.toLowerCase());
        if (app)
            return app;
    }
    return null;
}

const AppSlider = GObject.registerClass(
class AppSlider extends QuickSlider {
    _init(stream, control) {
        super._init({iconReactive: true});
        this._stream = stream;
        this._control = control;

        const app = findApp(stream);
        this._appGicon = app?.get_icon() ?? null;
        this._appIconName = stream.get_icon_name?.() || 'application-x-executable-symbolic';
        this._appName = app?.get_name() ?? stream.get_name?.() ?? '';

        // Label between the icon and the slider: what is playing (e.g. the
        // browser tab title), or the app name when the stream has no title
        const box = this.get_child();
        this._label = new St.Label({
            y_align: Clutter.ActorAlign.CENTER,
            style: 'font-size: 0.85em; max-width: 10em; margin-right: 6px;',
        });
        this._label.clutter_text.ellipsize = 3; // END
        box.insert_child_at_index(this._label, 1);
        this._updateLabel();

        this._sliderChangedId = this.slider.connect('notify::value', () => this._sliderChanged());
        this.connect('icon-clicked', () => this._stream.change_is_muted(!this._stream.is_muted));
        stream.connectObject(
            'notify::volume', () => this._update(),
            'notify::is-muted', () => this._update(),
            'notify::description', () => this._updateLabel(), this);
        this._update();
    }

    _updateLabel() {
        const title = (this._stream.get_description?.() ?? '').trim();
        const generic = GENERIC_TITLES.has(title.toLowerCase()) ||
            title === this._stream.get_name?.() || title === this._appName;
        const text = generic ? this._appName : title;
        this._label.text = text;
        this.slider.accessible_name = generic ? text : `${this._appName}: ${text}`;
    }

    _sliderChanged() {
        const volume = this.slider.value * this._control.get_vol_max_norm();
        const wasMuted = this._stream.is_muted;
        if (volume < 1) {
            this._stream.volume = 0;
            if (!wasMuted)
                this._stream.change_is_muted(true);
        } else {
            this._stream.volume = volume;
            if (wasMuted)
                this._stream.change_is_muted(false);
        }
        this._stream.push_volume();
    }

    _update() {
        const muted = this._stream.is_muted;
        this.slider.block_signal_handler(this._sliderChangedId);
        this.slider.value = muted ? 0 : this._stream.volume / this._control.get_vol_max_norm();
        this.slider.unblock_signal_handler(this._sliderChangedId);
        if (muted) {
            this.gicon = null;
            this.iconName = 'audio-volume-muted-symbolic';
        } else if (this._appGicon) {
            this.gicon = this._appGicon;
        } else {
            this.iconName = this._appIconName;
        }
        this.iconLabel = muted ? 'Unmute' : 'Mute';
    }

    destroy() {
        this._stream.disconnectObject(this);
        super.destroy();
    }
});

export default class InlineAppVolume extends Extension {
    enable() {
        this._qs = Main.panel.statusArea.quickSettings;
        this._control = Volume.getMixerControl();
        this._items = new Map();
        this._control.connectObject(
            'stream-added', (c, id) => this._add(id),
            'stream-removed', (c, id) => this._remove(id), this);
        for (const s of this._control.get_streams())
            this._add(s.get_id());
    }

    disable() {
        this._control?.disconnectObject(this);
        for (const item of this._items?.values() ?? [])
            item.destroy();
        this._items = null;
        this._control = null;
        this._qs = null;
    }

    // Right below the master volume slider, after app sliders already there
    _sibling() {
        const output = this._qs._volumeOutput?.quickSettingsItems?.[0];
        let child;
        if (output?.get_parent()) {
            child = output.get_next_sibling();
            while (child instanceof AppSlider)
                child = child.get_next_sibling();
        } else {
            // Fallback: end of the built-in sliders
            child = this._qs.menu.getFirstItem();
            while (child instanceof QuickSlider)
                child = child.get_next_sibling();
        }
        return child;
    }

    _add(id) {
        if (this._items.has(id))
            return;
        const stream = this._control.lookup_stream_id(id);
        if (!stream || stream.is_event_stream || !(stream instanceof Gvc.MixerSinkInput) ||
            isHidden(stream))
            return;
        const item = new AppSlider(stream, this._control);
        this._items.set(id, item);
        this._qs.menu.insertItemBefore(item, this._sibling(), N_COLUMNS);
    }

    _remove(id) {
        this._items?.get(id)?.destroy();
        this._items?.delete(id);
    }
}
