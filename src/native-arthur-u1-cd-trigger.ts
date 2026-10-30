/** Exact omitted-template defaults of root7 SkillCDTriggerTick, after actor/component admission. */
export function nativeArthurU1DefaultCdStartRequestPrepared(input:{contextSlotC8:number;contextGenerationValid:boolean;slotGenerationValid:boolean;slotReady:boolean},actualActor0AndComponentAndDefaultTemplateAdmitted:true){
 if(actualActor0AndComponentAndDefaultTemplateAdmitted!==true||!Number.isInteger(input.contextSlotC8)||input.contextSlotC8<0||input.contextSlotC8>=16)throw new RangeError('Source default actor/component/template and valid slot index required');
 for(const x of[input.contextGenerationValid,input.slotGenerationValid,input.slotReady])if(typeof x!=='boolean')throw new RangeError('Actual source validity flags required');
 if(!input.contextGenerationValid||!input.slotGenerationValid)return null;
 return{slotIndex:input.contextSlotC8,w1:0,ratioW2:0,elapsedW3:0,overrideW4:0,specifiedCfgW5:0}as const;
}
