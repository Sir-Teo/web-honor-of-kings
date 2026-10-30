import { solveHudRect } from './native-hud-layout';

/** Apply authored .6 control geometry with unit initialized form roots.
 * Active presets/safe areas remain unknown. Icons/cooldown composition and
 * utility-button assignments still use the existing practice UI. */
export function layoutNativeHud(shell: HTMLElement, width: number, height: number) {
  const viewport = { width, height };
  const bounds = (path: string) => solveHudRect(path, viewport).cssBounds;
  type Box = ReturnType<typeof bounds>;
  const place = (element: HTMLElement | null, box: Box, parent?: Box) => {
    if (!element) return;
    Object.assign(element.style, { position: 'absolute', left: `${box.left - (parent?.left ?? 0)}px`, top: `${box.top - (parent?.top ?? 0)}px`, right: 'auto', bottom: 'auto', width: `${box.width}px`, height: `${box.height}px` });
  };
  const skillBase = 'Form_Battle_Part_SkillBtn/Center/AtkSkill/';
  const normal = skillBase + 'NormalSkillBtnGroup/';
  shell.classList.add('native-hud-geometry');
  shell.querySelectorAll<HTMLElement>('.skill-slot').forEach((slot, index) => {
    const path = `${skillBase}SkillBtn${index + 1}`, root = bounds(path), button = bounds(path + '/ButtonRegion');
    place(slot, root);
    const input = slot.querySelector<HTMLElement>('.skill-button'); place(input, button, root);
    const frame = bounds(path + '/Present/SkillFrame');
    place(input?.querySelector<HTMLElement>('.skill-icon') ?? null, frame, button);
    place(input?.querySelector<HTMLElement>('.skill-cooldown') ?? null, frame, button);
    const learn = bounds(path + '/LearnBtn');
    place(slot.querySelector<HTMLElement>('.upgrade-skill'), learn, root);
    place(slot.querySelector<HTMLElement>('.upgrade-skill > img'), bounds(path + '/LearnBtn/AddImg'), learn);
  });
  const attack = bounds(normal + 'AtkBtn/ButtonRegion');
  place(shell.querySelector('#attack-button'), attack);
  place(shell.querySelector('#attack-button > img'), bounds(normal + 'AtkBtn/Present'), attack);
  const targetButtons = shell.querySelectorAll<HTMLElement>('.target-controls button');
  ['LastHitBtn', 'AttackOrganBtn'].forEach((name, index) => {
    const hit = bounds(normal + name + '/ButtonRegion'); place(targetButtons[index], hit);
    targetButtons[index].style.setProperty('--target-visual-size', `${bounds(normal + name + '/Present').width}px`);
  });
  const joystickPath = 'Form_Battle_Part_Joystick/Joystick', hit = bounds(joystickPath), axis = bounds(joystickPath + '/AxisRoot/Axis');
  place(shell.querySelector('#joystick'), hit);
  place(shell.querySelector('.joystick-ring'), axis, hit);
  place(shell.querySelector('#joystick-knob'), bounds(joystickPath + '/AxisRoot/Axis/Cursor'), axis);
  place(shell.querySelector('.joystick-border-indicator'), bounds(joystickPath + '/AxisRoot/Axis/Border/BorderIndicator'), axis);
  shell.querySelector<HTMLElement>('#joystick')!.dataset.maxRadius = String(80 * solveHudRect(joystickPath, viewport).scale);
  const mini = bounds('Form_Battle/Center/MapPanel/Mini');
  place(shell.querySelector('.minimap-frame'), mini); shell.style.setProperty('--map-size', `${mini.width}px`);
  // Native customization labels and default UI map prove 5=Recovery,7=Recall.
  // Slot6 is configurable; Flash remains the explicit practice selection.
  for (const [id, slot] of [['recall-button', 7], ['recovery-button', 5], ['flash-button', 6]] as const) {
    const path = `${skillBase}SkillBtn${slot}`, hit = bounds(path + '/ButtonRegion');
    const button = shell.querySelector<HTMLElement>(`#${id}`); place(button, hit);
    place(button?.querySelector<HTMLElement>('span') ?? null, bounds(path + '/Present/SkillFrame'), hit);
  }
}
