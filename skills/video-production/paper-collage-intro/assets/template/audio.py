"""Original procedural paper foley and short tonal cues; standard library only."""
import json
import math
import random
import wave
from array import array
from pathlib import Path

root=Path(__file__).resolve().parent
cfg=json.loads((root/'config.json').read_text(encoding='utf-8'))
sr=44100
buffer=array('f',[0.0])*round(sr*cfg['duration'])
rng=random.Random(24)
events=[]
for p in cfg['letters']+cfg['labels']:
    events.append({'time':p['start']+p.get('flight',cfg['motion']['flight']),'type':'paper','duration':.09,'gain':.12})
events+=cfg['sound']['events']
for event in events:
    start=round(event['time']*sr)
    duration=event.get('duration',.2)
    gain=event.get('gain',.1)
    for i in range(round(duration*sr)):
        t=i/sr
        if event['type']=='tone':
            freq=event['frequency']
            sample=(math.sin(2*math.pi*freq*t)+.28*math.sin(2*math.pi*freq*2.76*t))*math.exp(-18*t)*(1-math.exp(-450*t))
        else:
            sample=rng.uniform(-1,1)*math.sin(math.pi*t/duration)**2
        if 0<=start+i<len(buffer):buffer[start+i]+=sample*gain
pcm=array('h',(round(math.tanh(s*1.3)*32767) for s in buffer))
import sys
if sys.byteorder!='little':pcm.byteswap()
with wave.open(str(root/'out'/'sound.wav'),'wb') as output:
    output.setparams((1,2,sr,0,'NONE','not compressed'))
    output.writeframes(pcm.tobytes())
