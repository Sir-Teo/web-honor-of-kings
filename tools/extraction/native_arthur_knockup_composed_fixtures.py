"""Original control counters→PickFly Enter/Actor/Leave→fallback with held EA."""
import native_arthur_knockup_full_sequence_fixtures as full
from native_arthur_knockup_full_sequence_fixtures import *
s=full.s.replace('def full_sequence(validController=True,actorSteps=6,initialYRaw=0):','def composed_sequence(laterForbid=True):\n validController=True;actorSteps=6;initialYRaw=0')
s=s.replace("try:u.emu_start(0x35ff444,0x35ffe1c,count=100000)","run(0x358e244,0x226000,[1]) # admitted own ForbidMove before PickFly\n for r,v in[(UC_ARM64_REG_X0,event),(UC_ARM64_REG_X1,execution),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,RET)]:u.reg_write(r,v)\n try:u.emu_start(0x35ff444,0x35ffe1c,count=100000)")
s=s.replace("commits.clear();output.append(snapshot('enter-prefix-installed'))", "commits.clear();output.append(snapshot('own-forbid-then-pickfly-installed'))\n if laterForbid:run(0x358e244,0x226000,[1]);output.append(snapshot('later166310-forbid-enter'))")
s=s.replace("return {'validController':validController,'actorSteps':actorSteps,'initialYRaw':initialYRaw,'samples':output}","run(0x358e2b0,0x226000,[1]);output.append(snapshot('own-forbid-leave'))\n if laterForbid:run(0x358e2b0,0x226000,[1]);output.append(snapshot('later166310-forbid-leave'))\n return {'laterForbid':laterForbid,'samples':output}")
exec(s,globals())
if __name__=='__main__':
 import json
 print(json.dumps([composed_sequence(False),composed_sequence(True)],indent=2))
