import {nativeAngelaS1ActiveDragAxes} from './native-angela-touch-mapping';
import {nativeAngelaS1CursorRadiusForm,nativeAngelaS1MatchedFormScale,NATIVE_ANGELA_TOUCH_SELECTION} from './native-angela-touch-selection';
/** Browser choices, distinct from recovered native defaults. The adapter starts
 * after activation and receives CSS pointer delta relative to the press origin.
 * Its viewport/reference pairing is chosen, not recovered native form config. */
export const BROWSER_ANGELA_S1_ACTIVE_TOUCH_POLICY = {
 center:'press-origin',coordinateUnits:'css-pixels',referenceWidth:1136,referenceHeight:640,
 preferLargerRatio:false,formHook:'none',skillOverride:'none',sizeFeatureOverride:'none',
 strategy:'source-default-identity',cameraStage:'external',freshActivation:'external',
 deadZone:'external',minimumStrength:'external',cancellation:'external',
 sourceProofSha256:NATIVE_ANGELA_TOUCH_SELECTION.proofSha256,
} as const;
/** Already-active touch mapping only. Positive CSS Y remains positive; caller
 * owns camera/world-axis orientation and the established flat input bridge.
 * No devicePixelRatio multiplication, minimum strength, dead zone or cast. */
export function browserAngelaS1ActiveTouchAxes(deltaCss:{x:number;y:number},viewportCss:{width:number;height:number}){
 const p=BROWSER_ANGELA_S1_ACTIVE_TOUCH_POLICY;
 const formScale=nativeAngelaS1MatchedFormScale(viewportCss.width,viewportCss.height,p.referenceWidth,p.referenceHeight,p.preferLargerRatio);
 const cursorRadiusForm=nativeAngelaS1CursorRadiusForm(NATIVE_ANGELA_TOUCH_SELECTION.wheelMode,NATIVE_ANGELA_TOUCH_SELECTION.joystickSize);
 return{...nativeAngelaS1ActiveDragAxes(deltaCss.x,deltaCss.y,formScale,cursorRadiusForm),formScale,cursorRadiusForm};
}
