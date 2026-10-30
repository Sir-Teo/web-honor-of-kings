/** Prepared CWatchSkillCameraMovement decisions; requires its separate WatchForm lifecycle. */
export function nativeWatchBulletEnter(mapPresent:boolean,alreadyTracked:boolean,focusOwner:number,owner:number,bullet:number){
 if(!mapPresent||alreadyTracked)return{effects:[]as{kind:string;owner?:number;bullet?:number}[],focusOwner:focusOwner>>>0};
 const effects:{kind:string;owner?:number;bullet?:number}[]=[];
 if((focusOwner>>>0)===(owner>>>0))effects.push({kind:'free-watch-focus'});
 effects.push({kind:'map-add',owner:owner>>>0,bullet:bullet>>>0});return{effects,focusOwner:focusOwner>>>0};
}
export function nativeWatchDefaultBulletBoundaryPoint(position:readonly[number,number,number]):[number,number,number]{return[Math.fround(position[0]),Math.fround(Math.fround(position[1])+Math.fround(10)),Math.fround(position[2])];}
/** Valid bullet object and boundary predicate are prepared source dependencies. */
export function nativeWatchValidBulletTrack(focusOwner:number,owner:number,moving:boolean,position:readonly[number,number,number],insideBoundary:boolean){
 const effects:({kind:'absolute-lock-request';position:[number,number,number];arguments:[number,number,number]}|{kind:'remove-owner-after-enumeration'|'watch-focus-hero';owner:number})[]=[];
 const focused=(focusOwner>>>0)===(owner>>>0);let nextFocus=focusOwner>>>0,nextMoving=moving;
 if(insideBoundary){if(focused){nextMoving=true;effects.push({kind:'absolute-lock-request',position:position.map(Math.fround)as[number,number,number],arguments:[0,0,0]});}}
 else{effects.push({kind:'remove-owner-after-enumeration',owner:owner>>>0});if(focused){nextMoving=false;effects.push({kind:'watch-focus-hero',owner:nextFocus});nextFocus=0;}}
 return{effects,focusOwner:nextFocus,moving:nextMoving,boundaryQueries:[{point:nativeWatchDefaultBulletBoundaryPoint(position),argument0:0}]};
}
