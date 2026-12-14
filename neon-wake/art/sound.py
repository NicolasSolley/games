"""Bake original engine, water and chine spray loops. Requires NumPy, SciPy and ffmpeg."""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter,sosfilt
rng=np.random.default_rng(2285)
sr=44100
def timeline(seconds):
    global n,t
    n=seconds*sr
    t=np.arange(n)/sr
def noise(lo,hi):
    a=rng.normal(size=n)
    sos=butter(3,[lo,hi],fs=sr,btype='bandpass',output='sos')
    v=sosfilt(sos,np.r_[a[-sr:],a])[sr:]
    return v/v.std()
def bake(name,signals,rate):
    out=np.array(signals).T
    out=.88*np.tanh(out/out.std()*.256)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac',str(len(signals)),'-i','-','-b:a',rate,str(Path(__file__).parent.parent/(name+'.mp3'))],input=out.astype('<f4').tobytes(),check=True)
# Fire eight exhaust pulses over two rotations, with small cylinder-to-cylinder variations.
timeline(4)
phase=24*t+.012*noise(.9,4)+.0015*noise(7,22)
exhaust=np.zeros(n)
for i,gain in enumerate([1,.77,.93,.69,.95,.84,1.02,.72]):
    a=((phase-i/8+rng.uniform(-.004,.004))%1)/24
    exhaust+=gain*(np.exp(-a*1420)-.19*np.exp(-a*245))
exhaust*=1+.105*noise(3,28)
def pipe(x,delay,amt):
    return x+amt*np.roll(x,int(sr*delay))
motor=pipe(pipe(exhaust,.00265,.64),.0054,.29)
motor=np.tanh(6*motor)
motor+=.13*noise(67,162)+.077*noise(210,740)+.048*noise(800,2700)+.017*noise(3800,7300)
motor+=.13*np.sin(phase*4*np.pi)+.052*np.sin(phase*32*np.pi)
bake('motor',[motor-motor.mean()],'96k')
# Advancing whitecaps, low wave wash and airy retreat have staggered envelopes.
timeline(12)
breakers=[(.3,.83),(3.6,.51),(5.3,.88),(9.5,.76)]
low=noise(50,183)
def surf(side):
    rumble=.42*low+.27*noise(66,285)
    mid=noise(210,765)
    hiss=noise(780,7500)
    out=rumble+.29*mid+.088*hiss
    for start,size in breakers:
        u=(t-start-side*.19+1)%12-1
        flow=np.exp(-np.maximum(u,0)*.69)*np.clip(1+u*1.88,0,1)
        out+=size*(flow*(rumble+mid)+np.roll(flow,15100)*hiss*.56)*(1+.086*noise(2,16))
    return out
bake('swell',[surf(-1),surf(1)],'128k')
timeline(3)
spray=noise(340,1180)*.76+noise(1150,6200)+.43*noise(5800,13100)
bake('spray',[spray*(1+.14*noise(6,80))+.63*noise(112,308)],'112k')
