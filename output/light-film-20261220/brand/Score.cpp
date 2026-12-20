// Stereo 48 kHz procedural score. Each chord change follows a scene or a light cue.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <vector>
using namespace std;
constexpr int rate = 48000, length = 30 * rate;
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
  chord(0,{38,45,54,61,64});
  chord(3.8,{35,47,54,57,62});
  chord(7.25,{31,43,50,59,66});
  chord(12.1,{33,45,52,59,62});
  chord(16.5,{35,47,54,57,62});
  chord(19.5,{31,43,50,59,66});
  chord(22.9,{33,45,52,59,62});
  chord(25.1,{33,52,57,61});
  chord(26.94,{38,45,54,61,64,69});
  struct Cue{double t; int pitch; double gain;};
  Cue cues[]={{.42,74,.25},{1.16,81,.13},{2.3,76,.16},{3.95,66,.18},{4.65,73,.17},{5.38,74,.21},
              {7.43,71,.22},{7.81,78,.16},{8.58,81,.13},{9.32,76,.16},{10.8,74,.16},
              {12.32,69,.22},{13.06,76,.14},{13.81,83,.11},{15.34,73,.17},{16.1,76,.16},
              {16.61,78,.19},{17.36,74,.14},{18.11,81,.10},{19.61,71,.19},{20.36,78,.12},
              {21.11,83,.12},{21.86,81,.14},{23.06,76,.20},{23.81,74,.16},{25.31,73,.18},
              {26.06,76,.14},{26.96,69,.19},{27.34,74,.30},{27.72,81,.13}};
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
    double fade=min(1.,(length-i)/(rate*1.95));
    music[i][c]=(music[i][c]+wet[2*i+c])*fade*fade*(3.-2.*fade);
    peak=max(peak,abs(music[i][c]));
  }
  for(auto &pair:music) for(double x:pair){
    float sample=x*.58/peak;
    fwrite(&sample,sizeof sample,1,stdout);
  }
}
