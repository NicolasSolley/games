"""Original score and effects. Run in starbloom with numpy, scipy, FluidSynth, TimGM and ffmpeg."""
import ctypes as C, numpy as np, subprocess, random
from scipy import signal
from scipy.io import wavfile
from tempfile import TemporaryDirectory
rng=np.random.default_rng(39);random.seed(81)
sr=44100
def write(name,y):
 with TemporaryDirectory() as d:
  wavfile.write(d+'/mix.wav',sr,(np.clip(y,-1,1)*32766).astype('int16'))
  subprocess.run(['ffmpeg','-loglevel','error','-y','-i',d+'/mix.wav','-b:a','112k',name+'.mp3'],check=True)
lib=C.CDLL('libfluidsynth.so.3')
P=C.c_void_p
lib.new_fluid_settings.restype=P
lib.new_fluid_synth.restype=P
settings=P(lib.new_fluid_settings())
s=P(lib.new_fluid_synth(settings))
assert lib.fluid_synth_sfload(s,b'/usr/share/sounds/sf2/TimGM6mb.sf2',1)>=0
for c,p in enumerate([46,45,48,73,8,42,60,47,11]):lib.fluid_synth_program_change(s,c,p)
# Harp, pizzicato strings, flute, celesta and timpani in D minor, 128 bpm.
events=[];beat=60/128
def note(c,n,at,d,v):
 events.extend([(round(at*beat*sr),1,c,n,v),(round((at+d)*beat*sr),0,c,n,0)])
chords=[[50,57,62,65,69],[46,53,58,62,65],[41,48,57,60,65],[48,55,60,64,67],
 [43,50,58,62,65],[45,52,57,61,64],[50,57,60,65,69],[48,55,58,64,67]]
melodies=[
 [(0,74,1.3),(1.5,77,.38),(2,81,.68),(3,79,.38),(3.5,77,.35)],
 [(0,74,1.7),(2,72,.4),(2.5,74,.44),(3,77,.8)],
 [(0,69,.66),(1,72,.39),(1.5,77,1.15),(3,76,.42),(3.5,77,.39)],
 [(0,79,1.33),(1.5,76,.32),(2,72,.88)],
 [(0,82,.81),(1,81,.38),(1.5,77,.9),(2.5,74,.38),(3,77,.41),(3.5,79,.36)],
 [(0,76,1.4),(1.5,73,.4),(2,69,1.23),(3.5,73,.36)],
 [(0,81,1.25),(1.5,79,.39),(2,77,.74),(3,74,.42),(3.5,72,.37)],
 [(0,76,.42),(.5,77,.42),(1,79,1.7),(3,84,.45),(3.5,81,.4)]]
for bar,ch in enumerate([0,1,2,3,6,1,4,5,0,1,2,7,4,3,1,5,4,1,6,3,4,1,5,5,0,1,2,3,4,5,0,5]):
 b=4*bar;A=chords[ch];intense=16<=bar<24
 for n in A[1:4]:note(2,n,b,3.91,47 if not intense else 67)
 for i,j in enumerate([0,1,2,3,4,2,3,1] if bar%2==0 else [0,2,1,3,2,4,3,2]):
  note(0,A[j]+12,b+i*.5,.46,random.randint(49,72))
 for i in ([0,.75,1.5,2,2.75,3.5] if intense else [0,1.5,2,3.5]):
  note(1,A[0]+(12 if i%1 else 0),b+i,.29,84)
 note(5,A[0],b,1.37,69);note(5,A[1],b+2,1.2,57)
 if bar not in (3,7,15,23,31):
  for at,n,d in melodies[ch]:
   note(3 if bar%8<4 else 8,n,b+at,d,63)
   if bar>=8:note(4,n+12,b+at,.24,37)
 else:
  for i,j in enumerate([2,3,4,3,2]):note(4,A[j]+12,b+1.5+i*.5,.41,56)
 for k in [0,2.5]+([1.5,3.5] if intense else []):note(9,36,b+k,.17,77)
 for k in [1,3]:note(9,37,b+k,.14,65)
 for k in [.5,1.5,2.5,3.5]:note(9,42,b+k,.14,41)
 if bar%4==3:
  for k in [2,3,3.5,3.75]:note(7,45 if k==2 else 50,b+k,.2,74)
 if bar%8==0:note(9,49,b,.8,46)
 if intense:
  for j in [0,1.5,3]:note(6,A[2],b+j,.49,68)
N=sr*60;data=np.zeros((N+sr*4,2),'float32')
pos=0
for end,on,c,n,v in sorted(events)+[(len(data),0,0,0,0)]:
 if end>pos:
  ptr=P(data[pos:].ctypes.data)
  lib.fluid_synth_write_float(s,end-pos,ptr,0,2,ptr,1,2);pos=end
 if on:lib.fluid_synth_noteon(s,c,n,v)
 else:lib.fluid_synth_noteoff(s,c,n)
data[:sr*4]+=data[N:];data=data[:N]
write('grove',np.tanh(data/np.std(data)*.188)*.91)
# Two seconds per slot, with a short stereo room response.
x=np.arange(sr*2)/sr
def exp(k):return np.exp(-k*x)
def wave(f,k):return np.sin(2*np.pi*f*x)*exp(k)
def noise(f,g):return signal.sosfilt(signal.butter(3,[f,g],fs=sr,btype='band',output='sos'),rng.normal(size=len(x)))
def thud(f):return np.sin(2*np.pi*f*x+12*(1-exp(59)))*exp(18)
def wind(f,g,t,k):return noise(f,g)*np.exp(-((x-t)/k)**2)
def bell(f):return sum(wave(f*r,k)*a for r,k,a in [(1,5,1),(2.004,7,.34),(2.72,13,.25),(4.15,12,.1)])
def delay(a,t):return np.roll(a,int(sr*t))*(x>=t)
samples=[
 .48*wave(208,15)+.25*wave(418,21)+noise(800,6200)*exp(48)+.69*wind(1200,5600,.103,.049)+.3*wind(320,940,.15,.074),
 thud(103)+3*noise(340,3200)*exp(41)+.27*wave(433,34)+delay(.6*noise(260,1230)*exp(34),.038),
 thud(72)+2*noise(150,3700)*exp(15)+sum(delay(.16*bell(f),i*.034) for i,f in enumerate([712,891,1066])),
 bell(988)+delay(.54*bell(1482),.04),wind(320,2700,.127,.079)+.35*wind(2000,7200,.183,.083),
 .48*thud(167)+.31*wave(525,30)+delay(.42*thud(185),.07)+wind(350,1700,.14,.072),
 sum(delay(.46*bell(f),i*.097) for i,f in enumerate([587,740,880,1175,1480]))+wave(146,2.7),
 thud(52)+.4*wave(109,4)+wind(100,1200,.089,.076),
 .5*wave(295,8)+delay(.37*wave(370,8),.112)+delay(.28*wave(440,8),.231)+wind(780,1400,.21,.125),
 .36*bell(783)+delay(.23*bell(1175),.048)]
out=[]
for y in samples:
 y*=np.minimum(x*1100,1)*np.clip((1.88-x)*10,0,1)
 y/=np.max(np.abs(y));y=np.tanh(y*1.5)*.84
 out.append(np.stack([y+.15*delay(y,.049)+.075*delay(y,.113),y+.13*delay(y,.064)+.09*delay(y,.137)],axis=1))
write('grove-fx',np.vstack(out))
