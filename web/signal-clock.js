// Gestures need the latest transmission without loading the bot orders,
// combat and targeting code that also depends on motion timing.
// Notices share the radio and its cooldown. The squad keeps its last order.
export const latestSignal=g=>g.signalReport??g.call
export const signalCooling=g=>latestSignal(g)?.ready>g.time
