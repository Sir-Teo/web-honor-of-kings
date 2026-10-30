/** Shipped CUIJoystickScript mode0 fallback formulas. No pointer ownership, safe-area or hotfix policy. */
export type JoystickPoint={x:number;y:number};
export type JoystickWorldPoint=JoystickPoint&{z:number};
export type NativeJoystickConfig={formScale:number;offsetMin:JoystickPoint;offsetMax:JoystickPoint;displayMaxRadius:number;respondMinRadius:number;enableRespondMinRadius:boolean;dragFollow:boolean};
export type NativeJoystickState={originalScreen:JoystickPoint;currentScreen:JoystickPoint;targetScreen:JoystickPoint;cursorAnchor:JoystickPoint;rawAxisScreen:JoystickPoint};
const zero=():JoystickPoint=>({x:0,y:0});
const add=(a:JoystickPoint,b:JoystickPoint):JoystickPoint=>({x:a.x+b.x,y:a.y+b.y});
const sub=(a:JoystickPoint,b:JoystickPoint):JoystickPoint=>({x:a.x-b.x,y:a.y-b.y});
const mul=(a:JoystickPoint,s:number):JoystickPoint=>({x:a.x*s,y:a.y*s});
/** Source helper0xd7df914 compares squared distance with float bits0x2edbe6fe. */
export function nativeAxisNearlyEqual(a:JoystickPoint,b:JoystickPoint):boolean{const d=sub(a,b);return d.x*d.x+d.y*d.y<9.999999439624929e-11;}
function check(c:NativeJoystickConfig){if(!(Number.isFinite(c.formScale)&&c.formScale>0))throw new Error('Positive finite matched form scale required');}
/** Original/offset clamp is in native bottom-left screen pixels; offsets are in form logical units. */
export function adjustNativeAxisScreen(touch:JoystickPoint,original:JoystickPoint,c:NativeJoystickConfig):JoystickPoint{
 check(c);const lo=add(original,mul(c.offsetMin,c.formScale)),hi=add(original,mul(c.offsetMax,c.formScale));
 return{x:touch.x<lo.x?lo.x:touch.x>hi.x?hi.x:touch.x,y:touch.y<lo.y?lo.y:touch.y>hi.y?hi.y:touch.y};
}
/** Caller supplies the current camera-projected cached rest position, including any known viewport change. */
export function resetNativeJoystickAxis(originalScreen:JoystickPoint,previousRawAxis:JoystickPoint=zero()):NativeJoystickState{
 return{originalScreen:{...originalScreen},currentScreen:{...originalScreen},targetScreen:{...originalScreen},cursorAnchor:zero(),rawAxisScreen:nativeAxisNearlyEqual(previousRawAxis,zero())?{...previousRawAxis}:zero()};
}
/** Normal0 DownAxis resets before placing the floating visual; it does not call MoveAxis itself. */
export function downNativeJoystick(touch:JoystickPoint,originalScreen:JoystickPoint,c:NativeJoystickConfig,previousRawAxis?:JoystickPoint):NativeJoystickState{
 const s=resetNativeJoystickAxis(originalScreen,previousRawAxis),currentScreen=adjustNativeAxisScreen(touch,originalScreen,c);
 return{...s,currentScreen,targetScreen:c.dragFollow?{...currentScreen}:s.targetScreen};
}
/** GetAxis stores raw screen-pixel delta. Cursor art uses form units and clamps independently. */
export function moveNativeJoystick(touch:JoystickPoint,s:NativeJoystickState,c:NativeJoystickConfig,projectCursor?:(cursorAnchor:JoystickPoint)=>JoystickPoint):NativeJoystickState{
 check(c);const delta=sub(touch,s.currentScreen),lengthScreen=Math.hypot(delta.x,delta.y),lengthForm=lengthScreen/c.formScale;
 let cursorAnchor=mul(delta,1/c.formScale);
 if(lengthForm>c.displayMaxRadius)cursorAnchor=mul(cursorAnchor,c.displayMaxRadius/lengthForm);
 let targetScreen=s.targetScreen;
 if(c.dragFollow&&lengthForm>c.displayMaxRadius){
  if(!projectCursor)throw new Error('Follow requires the actual cursor transform projected to screen');
  const cursorScreen=projectCursor(cursorAnchor);
  targetScreen=adjustNativeAxisScreen(add(s.currentScreen,sub(touch,cursorScreen)),s.originalScreen,c);
 }
 let rawAxisScreen=s.rawAxisScreen;
 const priorZero=nativeAxisNearlyEqual(s.rawAxisScreen,zero());
 if((c.enableRespondMinRadius||priorZero)&&lengthForm<c.respondMinRadius)rawAxisScreen=zero();
 else if(lengthForm>0.0010000000474974513)rawAxisScreen={...delta}; // native float bits0x3a83126f
 if(nativeAxisNearlyEqual(s.rawAxisScreen,rawAxisScreen))rawAxisScreen=s.rawAxisScreen;
 return{...s,cursorAnchor,targetScreen,rawAxisScreen};
}
/** Called only by CustomUpdate(mode0 && dragFollow); source uses per-call one-third, not elapsed time. */
export function stepNativeJoystickFollow(s:NativeJoystickState,c:NativeJoystickConfig):NativeJoystickState{
 if(!c.dragFollow)return s;
 if(nativeAxisNearlyEqual(s.currentScreen,s.targetScreen))return s;
 const d=sub(s.targetScreen,s.currentScreen),currentScreen=d.x*d.x+d.y*d.y>1?add(s.currentScreen,mul(d,1/3)):{...s.targetScreen};
 return{...s,currentScreen};
}
/** CUIUtility uses identity XY for a null camera; otherwise projects with depth0 then retains original Z. */
export function nativeAxisScreenToWorld(screen:JoystickPoint,retainedZ:number,cameraProject?:(p:JoystickWorldPoint)=>JoystickWorldPoint):JoystickWorldPoint{
 const p=cameraProject?cameraProject({...screen,z:0}):screen;return{x:p.x,y:p.y,z:retainedZ};
}
/** A null form camera leaves XY unchanged. */
export function nativeAxisWorldToScreen(world:JoystickWorldPoint,cameraProject?:(p:JoystickWorldPoint)=>JoystickWorldPoint):JoystickPoint{
 const p=cameraProject?cameraProject(world):world;return{x:p.x,y:p.y};
}
/** Explicit browser coordinate adapter, not a native safe-area/DPI policy. rect is the actual UI surface. */
export function clientToNativeScreen(client:JoystickPoint,rect:{left:number;top:number;width:number;height:number},screen:{width:number;height:number}):JoystickPoint{
 if(!(rect.width>0&&rect.height>0))throw new Error('Positive UI surface dimensions required');
 return{x:(client.x-rect.left)*screen.width/rect.width,y:(rect.top+rect.height-client.y)*screen.height/rect.height};
}
