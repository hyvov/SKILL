"""Check technical output properties without claiming visual correctness."""
import argparse
import json
import subprocess
from fractions import Fraction
from pathlib import Path

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('video',type=Path)
    p.add_argument('--duration',type=float,required=True)
    p.add_argument('--fps',type=float,default=30)
    p.add_argument('--width',type=int,default=1920)
    p.add_argument('--height',type=int,default=1080)
    p.add_argument('--silent',action='store_true')
    a=p.parse_args()
    result=subprocess.run(['ffprobe','-v','error','-show_format','-show_streams','-of','json',str(a.video)],check=True,capture_output=True,encoding='utf-8')
    data=json.loads(result.stdout)
    video=next(s for s in data['streams'] if s['codec_type']=='video')
    problems=[]
    if (video['width'],video['height'])!=(a.width,a.height): problems.append('Unexpected resolution')
    if abs(float(Fraction(video['r_frame_rate']))-a.fps)>.01: problems.append('Unexpected frame rate')
    if abs(float(data['format']['duration'])-a.duration)>max(.08,2/a.fps): problems.append('Unexpected duration')
    if not a.silent and not any(s['codec_type']=='audio' for s in data['streams']): problems.append('Audio missing')
    if video['codec_name']!='h264': problems.append('Expected H.264 video')
    if problems: p.exit(1,'; '.join(problems)+'\n')
    print(f'Technical checks passed: {a.video}. Visual and sync review still required.')

if __name__=='__main__': main()
