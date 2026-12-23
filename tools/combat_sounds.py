"""Render the browser's original combat effects offline with NumPy and SciPy.

Run from the project root. Keep these separate from the extracted Wwise bank.
All event timing is in seconds. Output matches the 24 kHz mono replay clock.
"""
from pathlib import Path
import json
import wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

RATE = 24000
OUT = Path('web/assets/audio/combat')
# Weapon resonance, fundamental, swing time, and three casting gestures.
# The note groups belong to the casts, separate from damage confirmation.
KITS = {
    166: ('steel', 392, .28, ['oath', 'orbit', 'judgment']),
    174: ('bow', 330, .19, ['draw', 'gust', 'volley']),
    167: ('staff', 294, .23, ['ward', 'vault', 'pillar']),
    106: ('wind', 587, .19, ['fan', 'cyclone', 'stars']),
    109: ('heart', 523, .18, ['wave', 'charm', 'hearts']),
    152: ('ice', 740, .23, ['shards', 'frost', 'winter']),
    123: ('steel', 196, .34, ['halberd', 'drain', 'arena']),
    112: ('cannon', 175, .16, ['grenade', 'rocket', 'airship']),
    114: ('gear', 220, .32, ['motor', 'claw', 'rotor']),
    117: ('stone', 147, .31, ['rush', 'hammer', 'spin']),
    153: ('knife', 493, .17, ['split', 'dagger', 'shadow', 'vanish']),
    129: ('axe', 247, .25, ['rage', 'stomp', 'leap']),
    184: ('harp', 440, .22, ['hymn', 'note', 'song']),
    118: ('clock', 659, .22, ['timer', 'rewind', 'lapse']),
    193: ('steel', 311, .25, ['blade', 'slashes', 'armor']),
    110: ('wing', 494, .19, []),
}
# Inharmonic modes for hard surfaces, harmonic strings and magical tones.
MODES = {
    'steel': (1, 2.71, 4.37, 6.83, 8.95), 'bow': (1, 2.01, 3.04, 4.12),
    'staff': (1, 2.78, 5.41), 'wind': (1, 1.5, 2.008, 3),
    'heart': (1, 1.26, 2, 3.01), 'ice': (1, 2.32, 3.85, 6.4),
    'cannon': (1, 1.47, 2.63), 'gear': (1, 2.05, 3.11, 5.14, 9.8),
    'stone': (1, 1.53, 2.3, 4.76), 'knife': (1, 3.11, 5.77, 9.2),
    'axe': (1, 2.24, 3.97, 6.01), 'harp': (1, 2, 3.002, 4.01, 5.02),
    'clock': (1, 2.003, 3.68, 4.27), 'wing': (1, 1.498, 3.01, 4.73)
}
BRIGHT = {'wind', 'heart', 'ice', 'harp', 'clock', 'wing'}


def clock(duration):
    return np.arange(round(RATE*duration))/RATE


def noise(rng, count, low, high):
    band = butter(2, [low, high], fs=RATE, btype='bandpass', output='sos')
    data = sosfilt(band, rng.standard_normal(count))
    return data / np.std(data)


class Effect:
    def __init__(self, hero, index):
        self.rng = np.random.default_rng(hero*100+index)
        self.material, self.pitch, self.swing, _ = KITS[hero]
        self.pitch *= self.rng.uniform(.97, 1.03)
        self.track = np.zeros(RATE*3)
        self.end = 0

    def add(self, at, data):
        start = round(at*RATE)
        self.end = max(self.end, start+len(data))
        self.track[start:start+len(data)] += data

    def ring(self, at, frequency, length, gain, bend=0):
        t = clock(length)
        value = np.zeros_like(t)
        for i, ratio in enumerate(MODES[self.material]):
            f = frequency*ratio*self.rng.uniform(.997, 1.003)
            if f * max(1, 1+bend) > 10200:
                continue
            phase = 2*np.pi*f*(t+bend*.055*(1-np.exp(-t/.055)))
            decay = np.exp(-(5+i)*t/length)
            value += np.sin(phase)*decay/(1+i*.56)
        self.add(at, gain*value*(1-np.exp(-t/.002)))

    def strike(self, at, mass=1, gain=1):
        # Short hard contact, falling body pitch and granular tail.
        t = clock(.26*mass)
        pulse = np.sin(2*np.pi*(83*t/mass+2.8*(1-np.exp(-t/.016))))
        body = pulse + .64*noise(self.rng, len(t), 90, 500)
        crack = noise(self.rng, len(t), 940, 8300)*np.exp(-t/.016)
        self.add(at, gain*(body*np.exp(-t/(.055*mass))+crack)*np.minimum(1, t/.001))
        self.ring(at+.002, self.pitch*.86, .36, .49*gain, .12)
        for j in range(5):
            grain = clock(.048)
            grit = noise(self.rng, len(grain), 610, 5200)*np.sin(np.pi*grain/.048)**3
            self.add(at+.012+self.rng.random()*.11, .1*gain*grit)

    def air(self, at, length, gain, rise=False):
        t = clock(length)
        x = t/length
        # Crossfade turbulence bands through the passing blade.
        f = x if rise else 1-x
        airy = noise(self.rng, len(t), 1500, 7400)
        low = noise(self.rng, len(t), 95, 450)
        mid = noise(self.rng, len(t), 420, 1850)
        pressure = np.sin(np.pi*x)**2
        self.add(at, gain*pressure*(.75*low*(1-f)+.5*mid+.32*airy*f))

    def notes(self, at, intervals, spacing, gain=.44, length=.56):
        for j, semitones in enumerate(intervals):
            self.ring(at+j*spacing, self.pitch*2**(semitones/12), length, gain)

    def attack(self):
        m, t = self.material, self.swing*self.rng.uniform(.9, 1.08)
        self.air(0, t*1.55, 1 if m not in BRIGHT else .55)
        if m in BRIGHT:
            self.ring(.04, self.pitch, .34, .55, .65)
            self.ring(.095, self.pitch*1.5, .38, .25, .35)
        elif m in ('bow', 'cannon'):
            self.ring(.01, self.pitch*1.8, .13, .4)
            self.strike(t*.72, .68, .88 if m=='cannon' else .38)
            self.ring(t*.73, self.pitch, .28, .5, .67)
        else:
            self.air(.01, t*.47, .46, True)
            self.ring(t*.5, self.pitch, .32 if m=='steel' else .19, .25, .22)
            if m=='gear':
                self.ring(.022, self.pitch*.65, .22, .51, -.58)

    def cast(self, action):
        f = self.pitch
        if action in ('hymn', 'note', 'song', 'stars', 'hearts', 'charm'):
            notes = {'hymn':[0,4,7,12], 'note':[12,7,16], 'song':[0,7,12,16,19,24],
                     'stars':[12,7,16,19,24], 'hearts':[0,3,7,12,15], 'charm':[7,12,19]}
            self.air(0, .54, .34, True)
            self.notes(.02, notes[action], .075 if action in ('hearts','note') else .12, .48, .8)
        elif action in ('frost','shards','winter'):
            length = {'frost':.68,'shards':.38,'winter':1.25}[action]
            self.air(0, length, .87, True)
            for _ in range(round(22*length)):
                self.ring(self.rng.uniform(0, length), f*self.rng.uniform(1, 5), .24, .24, .06)
            self.ring(.01, f/2, .53, .35, -.58)
        elif action in ('grenade','rocket','airship','motor','claw','rotor'):
            self.ring(0, f*.64, .42, .54, -.52)
            for j in range(4):
                self.strike(.035*j, .48, .26)
            if action in ('rotor','airship','motor'):
                for j in range(8):
                    self.air(.08*j, .21, .74, True)
                    self.ring(.08*j, f*(.5+j*.08), .28, .27)
            elif action=='claw':
                self.air(.04, .42, .84)
                self.ring(.22, f*2, .32, .56, .65)
            else:
                self.air(.12, .68 if action=='rocket' else .31, .92)
                self.ring(.17, f*2, .49, .57, 1.6)
        elif action in ('lapse','rewind','timer'):
            self.notes(0, [0,7,12,19] if action=='rewind' else [12,0], .12, .33)
            self.air(0, .68, .65, action=='rewind')
            self.ring(.07, f/2, .62, .47, -.75 if action=='rewind' else 1.35)
            if action=='lapse':
                self.notes(.38, [7,0,-12], .09)
        elif action in ('orbit','fan','cyclone','volley','split','spin','slashes','blade'):
            count, step = {'orbit':(3,.28),'fan':(2,.18),'cyclone':(5,.125),'volley':(4,.1),
                           'split':(2,.115),'spin':(4,.23),'slashes':(2,.23),'blade':(3,.105)}[action]
            for j in range(count):
                self.air(j*step, step*1.55, .78, j%2==0)
                self.ring(j*step+.04, f*(1+j*.12), .32, .32, .5)
        elif action in ('judgment','arena','pillar','hammer','leap','stomp','armor'):
            length = {'judgment':.37,'arena':.85,'pillar':.35,'hammer':.42,
                      'leap':.51,'stomp':.26,'armor':1}[action]
            self.air(0, length, .82, True)
            self.ring(.015, f*.58, length+.18, .57, -.54)
            self.ring(length*.55, f*1.5, .57, .42, .28)
            self.air(length*.62, .47, 1)
            if action=='armor':
                for j in range(5):
                    self.strike(.71+j*.07,.74,.48)
        elif action in ('oath','ward','rage','gust','drain','shadow'):
            self.air(0, .48, .82, True)
            descending = action in ('drain','shadow')
            self.notes(.01, [7,0,-12] if descending else [0,7,12], .074, .34)
            self.ring(.07, f*.57, .47, .6, 1.24 if descending else -.58)
        elif action == 'vanish':
            self.air(0, .47, .58)
            self.ring(.045, f*.75, .52, .48, .86)
            self.air(.36, .34, .24, True)
        elif action in ('vault','wave','rush','halberd','draw','dagger'):
            length = {'vault':.26,'wave':.37,'rush':.23,'halberd':.55,'draw':.56,'dagger':.19}[action]
            self.air(0, length, .87, True)
            self.air(length*.52, .34, .89)
            self.ring(.034, f, length, .33, -.6)
            self.ring(length*.69, f*2, .43, .36, .4)
        else:
            raise ValueError(action)

    def render(self, level):
        data = self.track[:self.end]
        t = clock(.23)
        room = self.rng.standard_normal(len(t))*np.exp(-t/.048)*(t>.013)
        room /= np.linalg.norm(room)
        mix = fftconvolve(data, room)*.14
        mix[:len(data)] += data
        mix = sosfilt(butter(2, 62, btype='highpass', fs=RATE, output='sos'), mix)
        # Match the active portion of the existing combat bank. Leave
        # peak headroom for overlapping hits and independent speech.
        rms = np.sqrt(np.mean(mix[:len(data)]**2))
        mix = .94*np.tanh(mix*level/rms)
        mix[-480:] *= np.linspace(1, 0, 480)
        return np.rint(32767*mix).astype('<i2')


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    clips = {}
    for hero, (material, _, _, casts) in KITS.items():
        # One download and one decode per hero. Pad boundaries to isolate
        # tails when the browser resamples to the audio device's rate.
        bank = bytearray()

        def add(action, effect, level):
            data = effect.render(level)
            clips[f'{hero}-{action}'] = [hero, len(bank)//2, len(data)]
            bank.extend(data.tobytes())
            bank.extend(bytes(480))

        for i in range(2):
            suffix = '' if not i else '-alt2'
            effect = Effect(hero, i)
            effect.attack()
            add('attack'+suffix, effect, .156)
            effect = Effect(hero, i+2)
            effect.strike(0, .79 if material in BRIGHT else 1)
            add('hit'+suffix, effect, .174)
        for slot, action in enumerate(casts):
            effect = Effect(hero, 4+slot)
            effect.cast(action)
            add(slot, effect, .147)
        effect = Effect(hero, 8)
        effect.strike(0, 1.5)
        effect.air(.02, .32, .45)
        effect.notes(.018, [7, 12] if material in BRIGHT else [-5, 0], .042, .36)
        add('impact', effect, .174)
        with wave.open(str(OUT/f'{hero}.wav'), 'wb') as wav:
            wav.setparams((1, 2, RATE, 0, 'NONE', ''))
            wav.writeframes(bank)
    data = json.dumps(clips, separators=(',', ':')).replace('],', '],\n  ')
    (OUT/'clips.js').write_text('export const clips='+data+'\n')


if __name__ == '__main__':
    main()
