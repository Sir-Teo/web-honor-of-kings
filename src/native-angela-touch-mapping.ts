export {NATIVE_ANGELA_TOUCH_MAPPING} from './native-angela-touch-mapping-profile';
const f=Math.fround;
function finite(n:number){if(!Number.isFinite(n)||!Number.isFinite(f(n)))throw new RangeError('Finite float32 drag field required');return f(n);}
/** Conditional already-active drag, before optional strategy/camera stages.
 * Screen delta must use the current native-style drag center, not necessarily
 * press origin. Source form conversion hook absent; caller supplies positive
 * form scale and actual cursor radius. No dead-zone or fresh activation claim. */
export function nativeAngelaS1ActiveDragAxes(screenDeltaX:number,screenDeltaY:number,formScale:number,cursorRadiusForm:number){
 const dx=finite(screenDeltaX),dy=finite(screenDeltaY),scale=finite(formScale),radius=finite(cursorRadiusForm);
 if(scale<=0||radius<1)throw new RangeError('Positive form scale and ordinary radius >=1 required');
 const rawMagnitude=f(Math.sqrt(f(f(dx*dx)+f(dy*dy))));
 if(!Number.isFinite(rawMagnitude))throw new RangeError('Ordinary finite drag magnitude required');
 const formDistance=f(rawMagnitude/scale);let x=f(dx/scale),y=f(dy/scale);const outerClamp=formDistance>radius;
 if(outerClamp){const length=f(Math.sqrt(f(f(x*x)+f(y*y))));if(!Number.isFinite(length))throw new RangeError('Ordinary finite converted magnitude required');x=f(f(x/length)*radius);y=f(f(y/length)*radius);}
 return{x:f(x/radius),y:f(y/radius),formDistance,outerClamp};
}
