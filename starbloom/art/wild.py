"""Run from starbloom with blender -b -t 6 -P art/wild.py."""
exec(open('art/cast.py').read().split('for i,c in enumerate((jade,orange,violet)):')[0])
# Seedspitter, rooted and surrounded by a crown of warning-red petals.
for j in range(7):
 a=2*pi*j/7
 make(.63*sin(a),.58*cos(a),.43,.56,.24,.24,lime if j%2 else jade).rotation_euler.z=pi/2-a
make(0,0,1,.25,.24,.77,jade)
for j in range(10):
 a=j*pi/5
 make(.85*sin(a),.1,1.64+.85*cos(a),.327,.32,.59,pink if j%2 else orange,a)
 make(.72*sin(a),-.23,1.64+.72*cos(a),.16,.18,.31,lemon,a)
make(0,-.18,1.61,.87,.7,.82,plum)
face(-.845,1.86,lemon,True)
make(0,-.888,1.31,.412,.245,.32,gold)
make(0,-1.08,1.31,.287,.1,.225,mask)
make(0,-1.16,1.31,.139,.058,.106,rose)
save('spitter',3.68,200)
# Lantern moth
for a in [-1,1]:
 for j in range(2):
  make(a*.91,.14,1.38+.5*j,.47,.17,.83,violet if j else blue,a*(.98 if j else 1.97))
  make(a*1.13,-.027,1.22+.88*j,.26,.05,.36,ice,a)
  make(a*1.13,-.081,1.22+.88*j,.11,.04,.15,navy,a)
 make(.31*a,0,2.14,.064,.058,.52,gold,.47*a)
 make(.54*a,0,2.6,.148,.13,.148,lemon)
make(0,.12,.95,.42,.46,.76,jade)
make(0,-.16,.61,.32,.38,.46,ice)
make(0,-.12,1.67,.73,.69,.68,ink)
face(-.77,1.73,ice,True)
save('moth',3.94,200)
# Geode slime with a fracture seam
make(0,0,1,.98,.89,.96,violet)
for j in range(9):
 a=j*2.4
 make(.89*sin(a),.65*cos(a),.48,.421,.42,.35,plum)
for a in [-1,0,1]:
 make(a*.44,0,2.06-.24*abs(a),.33,.33,.83,ice if a else pink,.49*a,2)
make(0,-.61,1.28,.82,.45,.6,mask)
face(-1.026,1.37,rose,True)
save('geode',3.48,196)
# Burrowing thorn crab
for a in [-1,1]:
 for j in range(3):
  make(.84*a,.42-j*.4,.71,.19,.18,.685,gold,a*1.12)
  make(1.32*a,.42-j*.4,.43,.158,.144,.41,orange,-a*.34,1)
 make(1.11*a,-.58,1.41,.436,.37,.59,orange,a*.42)
 make(1.37*a,-.59,1.94,.18,.24,.36,white,.31*a,1)
 make(.93*a,-.59,1.87,.156,.23,.28,white,-.35*a,1)
make(0,0,1.33,.98,.77,.86,orange)
make(0,-.55,1.34,.79,.43,.59,navy)
face(-.948,1.48,lemon,True)
for a in [-1,0,1]:make(.44*a,0,2.12-abs(a)*.11,.2,.23,.43,gold,a*.35,1)
save('burrow',3.77,196)
