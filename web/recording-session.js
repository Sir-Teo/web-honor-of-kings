// History reads also run in the lobby and draft. Only a running battle
// needs the map, field, sound and signal recorders.
export const recordings=new WeakMap()

export function finishRecording(game){
  return recordings.get(game)?.finish(game)
}
