import {samples as recordings} from './assets/audio/samples.js'
import {variants as takes} from './assets/audio/variants.js'
import {clips} from './assets/audio/combat/clips.js'

// Live playback and replay seeking share one index in 24 kHz source frames.
// Keep the APK export intact so rebuilding either library is independent.
export {clips}
export const samples={...recordings},variants={...takes}
for(const [key,[,,frames]] of Object.entries(clips)){
  samples[key]=frames
  if(key.endsWith('-alt2'))variants[key.slice(0,-5)]=2
}
