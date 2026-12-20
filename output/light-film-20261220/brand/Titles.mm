#import <AppKit/AppKit.h>
#include <algorithm>
#include <vector>
#include <cmath>
using namespace std;
constexpr int W=1920,H=1080;
struct Mask {
  int w,h;
  vector<unsigned char> pixels;
  Mask(int width,int height): w(width),h(height),pixels(w*h*4) {}
  void draw(void (^paint)()) {
    auto space=CGColorSpaceCreateDeviceRGB();
    auto context=CGBitmapContextCreate(pixels.data(),w,h,8,w*4,space,kCGImageAlphaPremultipliedLast);
    [NSGraphicsContext saveGraphicsState];
    NSGraphicsContext.currentContext=[NSGraphicsContext graphicsContextWithCGContext:context flipped:NO];
    paint();
    [NSGraphicsContext restoreGraphicsState];
    CGContextRelease(context);
    CGColorSpaceRelease(space);
  }
};
Mask title(NSString *line,bool large) {
  Mask image(1480,140);
  image.draw(^{
    CGFloat size=large?86:46;
    NSFont *font=[NSFont fontWithName:large?@"AppleSDGothicNeo-SemiBold":@"AppleSDGothicNeo-Medium" size:size];
    [line drawAtPoint:NSMakePoint(0,5) withAttributes:@{NSFontAttributeName:font, NSForegroundColorAttributeName:NSColor.whiteColor, NSKernAttributeName:@(-.042*size)}];
  });
  return image;
}
unsigned char frame[H][W][4];
double ease(double x){ x=clamp(x,0.,1.); return x*x*(3.-2.*x); }
void overlay(const Mask &a,int left,int top,double opacity) {
  if(!opacity) return;
  for(int j=0;j<a.h;++j) for(int i=0;i<a.w;++i){
    double mix=a.pixels[(j*a.w+i)*4+3]*opacity/255;
    if(mix<.002) continue;
    unsigned char *p=frame[top+j][left+i];
    for(int c=0;c<3;++c) p[c]+=round((255.-p[c])*mix);
  }
}
struct Card { double start,end; Mask headline,caption; };
int main(int argc,char **argv) {
 @autoreleasepool {
  NSImage* brand=[[NSImage alloc] initWithContentsOfFile:[NSString stringWithUTF8String:argv[1]]];
  if(!brand) return 2;
  Mask logo(390,255);
  logo.draw(^{
    [NSGraphicsContext.currentContext setImageInterpolation:NSImageInterpolationHigh];
    [brand drawInRect:NSMakeRect(0,0,390,255)];
  });
  Mask company(800,96);
  company.draw(^{
    NSString *name=@"디에프코리아";
    NSDictionary *attr=@{NSFontAttributeName:[NSFont fontWithName:@"AppleSDGothicNeo-Medium" size:42],NSForegroundColorAttributeName:NSColor.whiteColor,NSKernAttributeName:@4};
    [name drawAtPoint:NSMakePoint((800-[name sizeWithAttributes:attr].width)/2,15) withAttributes:attr];
  });
  Card cards[]={
    {.6,6.96,title(@"디에프코리아",true),title(@"공용부와 산업 공간을 위한 LED 조명을 만듭니다.",false)},
    {7.54,11.96,title(@"몰드바부터 벽부등까지",true),title(@"설치 환경에 맞춰 조명을 설계하고 생산합니다.",false)},
    {12.38,17.20,title(@"스마트 조명 제어 시스템 킨다",true),title(@"구역별 조명 상태를 확인하고 밝기를 조절합니다.",false)}
  };
  // A soft local scrim keeps letters readable without dimming the light sources above.
  vector<float> shade(W*H);
  for(int y=0;y<H;y++) for(int x=0;x<W;x++){
    shade[y*W+x]=.82*ease((y-385.)/480.)*(1.-.9*ease((x-880.)/1030.));
  }
  for(int n=0;n<630;n++){
    double t=n/30.;
    if(n<540 && fread(frame,1,sizeof frame,stdin)!=sizeof frame) return 3;
    double cut=ease((t-16.83)/1.01), intro=ease(t/.65);
    for(auto &card:cards){
      double au=ease((t-card.start)/.71), bu=ease((t-card.start-.23)/.75);
      double fade=ease((card.end-t)/.49);
      if(au*fade<=0) continue;
      for(int y=385;y<H;y++) for(int x=0;x<W;x++){
        auto p=frame[y][x];
        float k=shade[y*W+x]*au*fade;
        for(int c=0;c<3;c++) p[c]=p[c]*(1.f-k)+(4+c*4)*k;
      }
      overlay(card.headline,144,706+round(23*(1-au)),au*fade);
      overlay(card.caption,147,782+round(19*(1-bu)),bu*fade*.93);
    }
    if(cut>0 || intro<1) {
      float k=1.-intro*(1.-cut);
      for(auto &row:frame) for(auto &p:row){
        for(int c=0;c<3;c++) p[c]=p[c]*(1.f-k)+(8+c*6)*k;
        p[3]=255;
      }
    }
    double start=ease((t-17.47)/.72), out=ease((21-t)/.6);
    overlay(logo,765,360+round(14*(1-start)),start*out);
    overlay(company,560,591,ease((t-17.85)/.64)*out*.94);
    if(fwrite(frame,1,sizeof frame,stdout)!=sizeof frame) return 4;
  }
 }
 return 0;
}
