// Stereo 48 kHz procedural score. Each chord change follows a scene or a light cue.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <vector>
using namespace std;
constexpr int rate = 48000, length = 15 * rate;
double music[length][2];
constexpr double tau = 6.283185307179586;
double hz(int key){ return 440.0 * exp2((key - 69.) / 12.); }
void note(double start, int key, double gain, double pan, bool bell=false){
  double f=hz(key);
  for(int i=int(start*rate);i<length;++i){
    double t=(i-int(start*rate))/double(rate);
    if(t>10) break;
    double phase=tau*f*t;
    double x=0;
    if(bell){
      double m=exp(-t*.82);
      x=(1-exp(-t*90))*m*(sin(phase)+.39*m*sin(phase*2.002)+.17*m*m*sin(phase*3.012)+.089*m*m*m*sin(phase*5.02));
    } else {
      double env=(1-exp(-t*1.7))*exp(-t*.33);
      x=env*(sin(phase)+.34*sin(phase*1.002)+.29*sin(phase*2.001)+.08*sin(phase*3));
    }
    music[i][0]+=gain*x*sqrt(.5-.43*pan);
    music[i][1]+=gain*x*sqrt(.5+.43*pan);
  }
}
void chord(double s,initializer_list<int> keys){
  int i=0;
  for(int k:keys){
    note(s+.084*i,k,i==0?.56:.29,i==0?0:sin(i*2.4)*.75);
    i++;
  }
}
int main(){
  // Leave space between the bell figures. Resolve the suspended A to D
  // under the logo, with a full second of release after the last note.
  chord(0,{38,45,54,61,64});
  chord(3.35,{35,47,54,57,62});
  chord(5.9,{31,43,50,59,66});
  chord(8.45,{33,45,52,59,62});
  chord(10.95,{33,52,57,61});
  chord(12.95,{38,45,54,61,64});
  struct Cue{double t; int pitch; double gain;};
  Cue cues[]={{.30,74,.25},{1.12,81,.13},{2.36,76,.16},
              {3.62,78,.21},{4.46,73,.14},{5.28,74,.16},
              {6.12,71,.21},{6.95,78,.12},{7.78,81,.11},
              {8.62,76,.20},{9.45,74,.12},{11.12,73,.18},
              {11.95,76,.12},{12.76,69,.15},{13.18,74,.26},{13.60,81,.09}};
  for(auto cue:cues) note(cue.t,cue.pitch,cue.gain,.57*sin(cue.t*3.2),true);
  vector<double> wet(length*2);
  // Short, mutually prime delay lines keep the piano-like transients clear.
  for(int lag:{3359,4073,5779,6761,7907,8837}) {
    vector<double> line(lag);
    int side=lag%3==1;
    for(int i=0;i<length;++i){
      int j=i%lag;
      double tap=line[j];
      line[j]=music[i][side]+.54*tap;
      wet[2*i+!side]+=.092*tap;
    }
  }
  double peak=0;
  for(int i=0;i<length;i++) for(int c=0;c<2;c++){
    double fade=min(1.,(length-i)/(rate*1.23));
    music[i][c]=(music[i][c]+wet[2*i+c])*fade*fade*(3.-2.*fade);
    peak=max(peak,abs(music[i][c]));
  }
  for(auto &pair:music) for(double x:pair){
    float sample=x*.58/peak;
    fwrite(&sample,sizeof sample,1,stdout);
  }
}
