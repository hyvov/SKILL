"""Original procedural paper foley and short tonal cues; standard library only."""
import json
import math
import random
import wave
import argparse
import subprocess
import sys
from array import array
from pathlib import Path

root=Path(__file__).resolve().parent
p=argparse.ArgumentParser();p.add_argument('--config',default='config.json');args=p.parse_args()
cfg=json.loads((root/args.config).read_text(encoding='utf-8'))
sr=44100
buffer=array('f',[0.0])*round(sr*cfg['duration'])
rng=random.Random(24)
events=[]
mode=cfg.get('mode','intro')
if mode!='lesson':
    for piece in cfg['letters']+cfg['labels']:
        landing=math.pi/34 if piece.get('model',cfg['motion'].get('model'))=='spring' else piece.get('flight',cfg['motion']['flight'])
        events.append({'time':piece['start']+landing,'type':'paper','duration':.09,'gain':.12})
if mode!='brand':
    shift=0 if mode=='lesson' else cfg['hole']['start']
    for i,cue in enumerate(cfg['mobile'].get('cues',[])):
        events.append({'time':cue['start']+shift,'type':'tone','frequency':[520,620,735,880][i%4],'duration':.11,'gain':.035})
        events.append({'time':cue['start']+shift,'type':'paper','duration':.06,'gain':.012})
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
voice_cfg=cfg['sound'].get('voice',{})
if voice_cfg.get('file'):
    result=subprocess.run(['ffmpeg','-v','error','-i',str(root/voice_cfg['file']),'-f','s16le','-ar',str(sr),'-ac','1','pipe:1'],check=True,capture_output=True)
    voice=array('h');voice.frombytes(result.stdout)
    if sys.byteorder!='little':voice.byteswap()
    offset=round(voice_cfg.get('offset',0)*sr)
    if offset<0 or offset+len(voice)>len(buffer):raise ValueError('Voice does not fit duration; increase duration or adjust offset')
    vp=max((abs(v)/32768 for v in voice),default=0)
    if vp==0:raise ValueError('Voice input is silent')
    fp=max((abs(v) for v in buffer),default=0)
    if fp:
        ratio=vp*10**(-voice_cfg.get('effectsBelowVoiceDb',25)/20)/fp
        for i in range(len(buffer)):buffer[i]*=ratio
    for i,value in enumerate(voice):buffer[offset+i]+=value/32768
    peak=max(abs(v) for v in buffer)
    if peak>0.98:
        for i in range(len(buffer)):buffer[i]*=.98/peak
    samples=buffer
else:
    samples=(math.tanh(s*1.3) for s in buffer)
pcm=array('h',(max(-32768,min(32767,round(s*32767))) for s in samples))
if sys.byteorder!='little':pcm.byteswap()
with wave.open(str(root/'out'/'sound.wav'),'wb') as output:
    output.setparams((1,2,sr,0,'NONE','not compressed'))
    output.writeframes(pcm.tobytes())
