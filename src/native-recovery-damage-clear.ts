/** Source BuffComponent ordinary hurt branch and specific clear-rule consumer.
 * The caller admits that the native hurt path reaches this point. This is not
 * a damage/HP predicate: clearing precedes the final resource application. */
export function nativeRecoveryDamageClearPrepared(input:{incomingRule:1;packetSuppressClear13b:boolean;sourceHandleValid:boolean;sourceActorType:number},admittedOrdinaryHurt:true){
 if(admittedOrdinaryHurt!==true||input.incomingRule!==1||typeof input.packetSuppressClear13b!=='boolean'||typeof input.sourceHandleValid!=='boolean'||!Number.isInteger(input.sourceActorType)||input.sourceActorType< -2147483648||input.sourceActorType>2147483647)throw new RangeError('Admitted ordinary hurt rule1 and typed source handle/packet inputs required');
 return !input.packetSuppressClear13b&&input.sourceHandleValid&&input.sourceActorType!==1;
}
