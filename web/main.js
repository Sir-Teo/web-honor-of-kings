import {autoSkillDelay} from './skill-order.js'
import {root,dialog} from './shell.js'
import {matchKeys} from './match-keys.js'
import {heroes} from './heroes.js'
import {lobby} from './lobby.js'
import {settings,save} from './settings.js'

function help(){
  const keys=matchKeys(settings),spells=keys.skills.split('').join(', ')+' or '+keys.common
  const cast=settings.quickCast?`Press ${spells} to cast at the cursor. Hold Shift first to preview.`:
    settings.clickCast?`Select a skill with ${spells}, then left-click to cast. Right-click to cancel.`:
    `Hold ${spells} to aim with the mouse. Release to cast or right-click to cancel.`
  dialog.innerHTML=`<section class="howTo">
    <header><h2>5v5 · How to play</h2><button class="gold">Close</button></header>
    <div class="topics">
      <label><img src="assets/settings-voice.png" alt=""><span>Battle guide<small>Get spoken tips and control hints in 5v5.</small></span>
        <input type="checkbox" name="battleGuide" aria-label="5v5 battle guide"></label>
      <details name="howTo"><summary><img src="assets/lobby-battle.png" alt="">Movement and combat</summary>
        <p>Drag the left joystick to move. Hold Attack and drag a skill to aim. Release to cast. Drag farther to place area skills at greater range, or release over Cancel to stop. Tap + or press 1, 2, 3 to upgrade a skill. Auto-Add Skill Points spends unused points after ${autoSkillDelay} seconds. You can turn it off for individual heroes in Settings.</p>
        <p>Keyboard and mouse<br>Move with ${keys.move} or right-click the ground. Right-click an enemy to chase and attack. Press L to cycle enemy portraits. X stops pursuit and clears your lock. Hold left click or Space to attack in range. Hold Shift + Space to target only heroes. With minion and tower buttons enabled, ${keys.minion} targets minions and monsters. ${keys.tower} targets exposed structures.<br>${cast} In Settings, choose a hero to customize casting for each skill. Charged skills always cast on release. Tap a suggested item to buy it, or press V for the first and Shift + V for the second. B opens the shop, ${keys.recall} recalls, ${keys.recovery} uses Recovery, Esc pauses and Tab opens the scoreboard. Hold Tab for live scores while moving. Choose how to open the report and pause settings under Battle → Scoreboard/Settings. In the scoreboard use 1–5 to switch panels, arrows to move, Enter to inspect and S for team signals.</p>
        <p>Tap an enemy portrait to lock on and attack if in range. Tap it again to unlock. Drag a skill to another portrait to aim just that cast. Follow allied minions down a lane. Break the towers in order and destroy the red crystal.</p>
      </details>
      <details name="howTo"><summary><img src="assets/ping-chat.png" alt="">Team chat</summary>
        <p>During 5v5 hero selection, tap the chat icon or press J to share lanes and spells with allies. In Draft, open History to review pick and ban requests. Confirm on the board to help an ally.</p>
        <p>In battle, tap chat or press Enter. Tap an order or press its number. Nearby bots can protect you, retreat or attack. Defend a threatened tower, clear a visible wave or gather at a river objective when those choices appear.</p>
        <p>When a nearby enemy uses a common spell or ultimate in view, tap Ping beside their portrait or press Shift + Enter within four seconds. Your team gets the report and you’ll see an estimated cooldown. Use Scoreboard → Signals to clear a timer.</p>
        <p>Use the same button to warn teammates when an enemy disappears from a lane or brush, or enters your jungle. The ping marks the last visible spot and keeps your squad’s orders in place.</p>
        <p>Drag the chat icon onto a skill to share its status. Drag it onto the score to report team gold or onto the gold bag to share the next item in your build. On desktop press Enter, then a skill key, Tab or B. To report a specific item, select it in Equipment and press Y or tap the send icon. Press → while chat is open to read recent calls, ← for orders and Esc to close.</p>
      </details>
      <details name="howTo"><summary><img src="assets/map-recall.png" alt="">Map, healing and recall</summary>
        <p>Drag the minimap or swipe the battlefield to look around. In Settings → Layout, choose Wheel to pan from the upper right, or enable Camera shift with Swipe to drag the camera icon and keep a shifted view. Tap the icon to center. On desktop, drag with the middle button or hold Alt and drag. Release to return. Adjust camera speed and skill tracking in Settings. Allies share vision. Brush hides you until you attack, are scouted or an enemy enters the same patch.</p>
        <p>Use Recovery to restore health and mana over 5 seconds. Taking a hit interrupts it. Recall for 7 seconds to return to your fountain. Stay still and avoid combat. At 1:00, Healing Dew blooms behind each friendly outer tower. Walk over the flower for five pulses of health and mana. Enemy heroes and towers can interrupt the healing. Dew grows back in 75s. Check Objectives for each lane’s timer.</p>
      </details>
      <details name="howTo"><summary><img src="assets/select-jungle.png" alt="">Jungle and river objectives</summary>
        <p>Jungle camps spawn at 0:30. Clear entire packs for gold and experience. Ordinary camps return 70 seconds after the last kill. Golems return after 90 seconds. Azure restores mana and reduces cooldowns. Crimson adds a slow and burn to attacks. Defeat a hero carrying a buff to steal it.</p>
        <p>Defeat the Fire Falcon in Farm Lane for 20 gold per ally. Step outside the red circle before its wings push you back. From 1:00 to 10:00, defeat the Teleportation Sprite in Clash Lane and enter its circle. Tap Teleport or press P, then choose a friendly tower or minion. Stand still for three seconds.</p>
        <p>At 4:00, defeat Tyrant in the lower river for chain lightning or Overlord in the upper river for two waves of Vanguards. When a Vanguard defeats a minion far from allies, your team shares the gold. At 10:00, the Shadow Overlord grants its slayer a Vanguard summon. Tap Clash, Mid or Farm, or press 4, 5 or 6 within 60 seconds. Follow the path for damage reduction and stronger attacks on structures. At 20:00 the Tempest Dragon replaces both bosses in one river pit. Defeat it for shields, lightning and Vanguard waves that disable towers.</p>
      </details>
      <details name="howTo"><summary><img src="assets/lobby-heroes.png" alt="">Hero selection and loadouts</summary>
        <p>Tap the heading or press / to find a hero. Tap the hero name or press I for your record. Switch tabs with the arrow keys. In landscape, scroll the grid or use the arrow keys. Open the full gallery with the tab beside the grid.</p>
        <p>Tap Team view or press Y to see your five heroes. Tap your hero or press 1 to choose your lane. Tap an ally or press 2–5 to edit the team. Return with Hero view, Y or Escape.</p>
        <p>Tap the hero model or press Space to preview attacks. Drag or hold Shift and press the left or right arrow to rotate. Press 0 to face forward. Open View with C for a larger model. Press 1 for full body and 2 for close-up, or pinch or scroll to zoom. Press Escape to return. Choose the passive icon or press P. Tap its name or press D to compare levels 1, 8 and 15 with and without Arcana. Use the same controls on active skills to compare ranks.</p>
        <p>Tap your lane or press L and choose a position. Confirm lane updates the team. Use Swap with or press S to trade lanes and keep all ten heroes. Keep lane lets you try other heroes in that position. Lane badges mark recommended heroes. Open Loadouts with B to prepare equipment, Arcana and a common skill together.</p>
        <p>Tap the heart or press F to save a favorite. Tap a teammate or press H during hero selection to choose bots for both teams. Select a bot and choose its common skill. Use Swap lanes to trade positions with another bot on that team. Choose Gear to preview its equipment. A star marks the lane default. Tap Matchup or press S to compare attributes with the opposing laner. Choose Skills to compare abilities at the selected level.</p>
      </details>
      <details name="howTo"><summary><img src="assets/bp-vs.png" alt="">Draft and lane choices</summary>
        <p>For a ready check before Start Battle or Draft, enable 5v5 match confirmation under Settings → Battle. Confirm within 30 seconds or press Escape to return to the lobby.</p>
        <p>Tap Draft or press D to play 5v5 with bans and alternating picks. Open Want to play (P) before bans to save three heroes. Tap their portraits or press Q, W or E to select one. Choose an allied slot, then select Show pick. On desktop, use the arrow keys for heroes, 1–5 for your slot, F to switch first pick and Enter to confirm.</p>
        <p>In the lobby, press L or tap Lane Pre-pick to choose two lanes in order. Tap a portrait to set your starting hero. Fill takes the remaining lane. Hero lane lets your pick decide.</p>
      </details>
      <details name="howTo"><summary><img src="assets/practice-light.png" alt="">Practice controls</summary>
        <p>Tap Practice or press X in the lobby to choose a hero and opponent. You can also start Practice from Heroes. Open Practice in battle with 7 to adjust levels, cooldowns, gold and enemy AI.</p>
        <p>Open Enemy cast with 8 to practice a dodge or block. Choose a skill with 1–3, Frigid Charge with 4 or Winter with 5. Press Enter to start. The enemy casts after one game second. Select Then attack to add one basic attack. Choose Repeat to try again every six seconds.</p>
      </details>
    </div></section>`
  // Collapsing a long previous article can leave the new one scrolled
  // several screens past its heading.
  dialog.querySelector('.topics').addEventListener('toggle',e=>{
    if(e.target.open)e.target.scrollIntoView({block:'start'})
  },true)
  const guide=dialog.querySelector('[name=battleGuide]')
  guide.checked=settings.battleGuide
  guide.onchange=()=>{
    settings.battleGuide=guide.checked
    save()
  }
  dialog.querySelector('button').onclick=()=>dialog.close()
  dialog.showModal()
}
window.addEventListener('keydown',e=>{
  if(root.inert||!root.classList.contains('lobby')||dialog.open||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
  const key=e.key.toLowerCase()
  if(key==='l')root.querySelector('#prepick').click()
  if(key==='d')root.querySelector('#banPick').click()
  if(key==='x')root.querySelector('#solo').click()
  if(key==='enter'&&e.target===document.body){
    e.preventDefault()
    root.querySelector('#play').click()
  }
})

const ui={root,dialog,help,home}
function home(pick){lobby(ui,pick)}
home(heroes[0])
