import {NATIVE_ANGELA_TOUCH_SELECTION as P} from './native-angela-touch-selection-profile';
export {NATIVE_ANGELA_TOUCH_SELECTION} from './native-angela-touch-selection-profile';
const f=Math.fround;
function positive(n:number){if(!Number.isFinite(n)||!Number.isFinite(f(n))||f(n)<=0)throw new RangeError('Positive finite float32 policy field required');return f(n);}
/** Exact sizeDelta.x policy; supportedRectSizeDeltaX is supplied only for the
 * getter's admitted mode0 RectTransform. Undefined denotes source fallback.
 * Source unchanged S1 size210 gives110 after successful size setup. */
export function nativeAngelaS1CursorRadiusForm(joystickMode:number,supportedRectSizeDeltaX?:number):number {
 if(!Number.isInteger(joystickMode))throw new RangeError('Integer joystick mode required');
 if(joystickMode!==0||supportedRectSizeDeltaX===undefined)return P.ordinaryRadiusForm;
 const size=positive(supportedRectSizeDeltaX);return size===210?110:f(size*.5);
}
/** MatchScreen ordinary ratio selection, no hook override. Inputs are actual
 * source dimension values and scaler reference fields, not assumed browser CSS
 * pixels. preferLargerRatio corresponds to the source form40 flag. */
export function nativeAngelaS1MatchedFormScale(widthValue:number,heightValue:number,referenceWidth:number,referenceHeight:number,preferLargerRatio:boolean):number {
 const x=f(positive(widthValue)/positive(referenceWidth)),y=f(positive(heightValue)/positive(referenceHeight));
 return preferLargerRatio?Math.max(x,y):Math.min(x,y);
}
