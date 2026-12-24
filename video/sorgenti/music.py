import numpy as np, wave
sr=44100; dur=94.5; n=int(sr*dur); t=np.arange(n)/sr
rng=np.random.default_rng(7)
def note(f): return 440*2**((f-69)/12)
def env(length,a,r,sr=sr):
    e=np.ones(length); na=int(a*sr); nr=int(r*sr)
    if na>0: e[:na]=np.linspace(0,1,na)**2
    if nr>0: e[-nr:]*=np.linspace(1,0,nr)**2
    return e
L=np.zeros(n); R=np.zeros(n)
# progressione: Am9, Fmaj7, Cmaj7, G6  (7.9 s ciascun accordo)
chords=[[57,60,64,67,71],[53,57,60,64,67],[48,55,60,64,67],[55,59,62,64,71]]
cl=7.875; k=0; pos=0.0
while pos<dur:
    ch=chords[k%4]; ln=int(min(cl+1.5,dur-pos)*sr); i0=int(pos*sr); tt=np.arange(ln)/sr
    sig_l=np.zeros(ln); sig_r=np.zeros(ln)
    for j,m in enumerate(ch):
        f=note(m)
        for d,(gl,gr) in zip((-0.35,0,0.4),((1,0.5),(0.8,0.8),(0.5,1))):
            ff=f*2**(d/1200)
            s=np.sin(2*np.pi*ff*tt)+0.35*np.sin(4*np.pi*ff*tt)+0.12*np.sin(6*np.pi*ff*tt+j)
            s*=0.5+0.5*np.sin(2*np.pi*(0.07+0.013*j)*tt+j)*0.5+0.5
            sig_l+=s*gl; sig_r+=s*gr
    e=env(ln,2.2,2.6)
    L[i0:i0+ln]+=sig_l*e*0.030; R[i0:i0+ln]+=sig_r*e*0.030
    # basso
    b=note(ch[0]-12); tb=np.arange(int(cl*sr))/sr; eb=env(len(tb),0.5,1.2)
    bs=(np.sin(2*np.pi*b*tb)+0.25*np.sin(4*np.pi*b*tb))*eb*0.16
    seg=min(len(bs),n-i0); L[i0:i0+seg]+=bs[:seg]; R[i0:i0+seg]+=bs[:seg]
    pos+=cl; k+=1
# arpeggio morbido (da 5 s a 64 s e da 83 s)
bpm=96; step=60/bpm/2
def pluck(f,ln=int(0.9*sr)):
    tt=np.arange(ln)/sr; return (np.sin(2*np.pi*f*tt)+0.3*np.sin(4*np.pi*f*tt))*np.exp(-tt*5.5)
tcur=5.0; idx=0
while tcur<dur-2:
    if tcur<64 or tcur>=83:
        ch=chords[int(tcur//cl)%4]; m=ch[(idx*2)%len(ch)]+12; p=pluck(note(m)); i0=int(tcur*sr); seg=min(len(p),n-i0)
        g=0.05*(0.6+0.4*np.sin(idx*0.7)); pan=0.5+0.4*np.sin(idx*0.9)
        L[i0:i0+seg]+=p[:seg]*g*(1-pan); R[i0:i0+seg]+=p[:seg]*g*pan
    tcur+=step; idx+=1
# riser verso lo sprint (70.0 - 74.8) + impatto
t0,t1=70.0,74.8; i0,i1=int(t0*sr),int(t1*sr); nz=rng.standard_normal(i1-i0); tt=np.arange(i1-i0)/sr; ph=np.cumsum(120*2**(tt/(t1-t0)*3.2)/sr)
sw=np.sin(2*np.pi*ph); lp=np.convolve(nz,np.ones(8)/8,mode='same')
rs=(0.5*sw+0.5*lp*(tt/(t1-t0)))*(tt/(t1-t0))**2*0.14; L[i0:i1]+=rs; R[i0:i1]+=rs
ib=int(t1*sr); tb=np.arange(int(2.2*sr))/sr; boom=np.sin(2*np.pi*(55*np.exp(-tb*1.4)+30)*tb)*np.exp(-tb*1.6)*0.5+rng.standard_normal(len(tb))*np.exp(-tb*7)*0.12
L[ib:ib+len(tb)]+=boom; R[ib:ib+len(tb)]+=boom
# battito dallo sprint (74.8-83)
bt=60/120; tc=t1
while tc<83:
    kk=np.arange(int(0.35*sr))/sr; kick=np.sin(2*np.pi*(45+90*np.exp(-kk*30))*kk)*np.exp(-kk*9)*0.28; i0=int(tc*sr); L[i0:i0+len(kick)]+=kick; R[i0:i0+len(kick)]+=kick
    hh=rng.standard_normal(int(0.05*sr))*np.exp(-np.arange(int(0.05*sr))/sr*80)*0.05; i2=int((tc+bt/2)*sr); L[i2:i2+len(hh)]+=hh; R[i2:i2+len(hh)]+=hh*0.8
    tc+=bt
# onda/mare in sottofondo
nz=rng.standard_normal(n); kern=np.ones(900)/900; sea=np.convolve(nz,kern,mode='same'); sea=sea-np.convolve(sea,np.ones(40000)/40000,mode='same'); sea*=(0.5+0.5*np.sin(2*np.pi*t/9.0))**1.5
sea=sea/np.abs(sea).max()*0.05; L+=sea; R+=np.roll(sea,2000)
# riverbero
ir_n=int(1.8*sr); ir=rng.standard_normal(ir_n)*np.exp(-np.arange(ir_n)/sr*2.6); ir=np.convolve(ir,np.ones(6)/6,mode='same'); ir/=np.abs(ir).sum()*0.18
def rev(x):
    N=1<<int(np.ceil(np.log2(len(x)+len(ir)))); y=np.fft.irfft(np.fft.rfft(x,N)*np.fft.rfft(ir,N),N)[:len(x)]; return y
wl=0.7*L+0.5*rev(L); wr=0.7*R+0.5*rev(R)
fade=np.ones(n); fade[:int(1.5*sr)]=np.linspace(0,1,int(1.5*sr)); fade[-int(3.2*sr):]=np.linspace(1,0,int(3.2*sr))**1.5
wl*=fade; wr*=fade; pk=max(np.abs(wl).max(),np.abs(wr).max()); wl*=0.8/pk; wr*=0.8/pk
st=np.stack([wl,wr],1); pcm=(st*32767).astype(np.int16)
with wave.open('film/music.wav','wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes(pcm.tobytes())
print('ok',dur)
