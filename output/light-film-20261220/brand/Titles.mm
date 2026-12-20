#import <AppKit/AppKit.h>
#include <algorithm>
#include <vector>
#include <cmath>
using namespace std;
constexpr int W=1920,H=1080, fps=30, sceneFrames=393, filmFrames=15*fps;
struct Mask {
  int w,h;
  vector<unsigned char> pixels;
  Mask(int width,int height): w(width),h(height),pixels(w*h*4) {}
  void draw(void (^paint)()) {
    auto space=CGColorSpaceCreateWithName(kCGColorSpaceSRGB);
    auto context=CGBitmapContextCreate(pixels.data(),w,h,8,w*4,space,kCGImageAlphaPremultipliedLast);
    [NSGraphicsContext saveGraphicsState];
    NSGraphicsContext.currentContext=[NSGraphicsContext graphicsContextWithCGContext:context flipped:NO];
    paint();
    [NSGraphicsContext restoreGraphicsState];
    CGContextRelease(context);
    CGColorSpaceRelease(space);
  }
};
Mask title(NSString *line) {
  Mask image(1480,140);
  image.draw(^{
    CGFloat size=82;
    NSFont *font=[NSFont fontWithName:@"AppleSDGothicNeo-SemiBold" size:size];
    [line drawAtPoint:NSMakePoint(0,5) withAttributes:@{NSFontAttributeName:font, NSForegroundColorAttributeName:NSColor.whiteColor, NSKernAttributeName:@(-.042*size)}];
  });
  return image;
}
unsigned char frame[H][W][4];
double ease(double x){ x=clamp(x,0.,1.); return x*x*(3.-2.*x); }
void overlay(const Mask &a,int left,int top,double opacity) {
  if(!opacity) return;
  for(int j=0;j<a.h;++j) for(int i=0;i<a.w;++i){
    // Core Graphics stores RGB already multiplied by alpha. Applying alpha to the
    // source twice would leave a dark fringe around the lettering and red mark.
    const auto *src=&a.pixels[(j*a.w+i)*4];
    if(!src[3]) continue;
    double mix=src[3]*opacity/255.;
    auto *dst=frame[top+j][left+i];
    for(int c=0;c<3;++c) dst[c]=round(dst[c]*(1.-mix)+src[c]*opacity);
  }
}
struct Card { double start,end; Mask headline; };
int main(int argc,char **argv) {
 @autoreleasepool {
  if(argc!=2) return 2;
  NSImage* brand=[[NSImage alloc] initWithContentsOfFile:[NSString stringWithUTF8String:argv[1]]];
  if(!brand) return 2;
  // One third of the official 1551 × 1014 artwork, including its clear space.
  Mask logo(517,338);
  logo.draw(^{
    [NSGraphicsContext.currentContext setImageInterpolation:NSImageInterpolationHigh];
    [brand drawInRect:NSMakeRect(0,0,517,338)];
  });
  Mask company(800,96);
  company.draw(^{
    NSString *name=@"디에프코리아";
    NSDictionary *attr=@{NSFontAttributeName:[NSFont fontWithName:@"AppleSDGothicNeo-Medium" size:42],NSForegroundColorAttributeName:[NSColor colorWithSRGBRed:.10 green:.16 blue:.27 alpha:1],NSKernAttributeName:@4};
    [name drawAtPoint:NSMakePoint((800-[name sizeWithAttributes:attr].width)/2,15) withAttributes:attr];
  });
  Card cards[]={
    {.28,3.30,title(@"디에프코리아")},
    {3.57,5.85,title(@"LED 소자")},
    {6.08,8.43,title(@"LED 몰드바")},
    {8.65,12.24,title(@"LED 주차장등")}
  };
  // A soft local scrim keeps letters readable without dimming the light sources above.
  vector<float> shade(W*H);
  for(int y=0;y<H;y++) for(int x=0;x<W;x++){
    shade[y*W+x]=.66*ease((y-485.)/410.)*(1.-ease((x-560.)/900.));
  }
  // A warm wash behind the mark falls off to cooler silver at the edges.
  // Cache it once so that fully exposed frames stay still during the end hold.
  Mask backdrop(W,H);
  for(int y=0;y<H;y++) for(int x=0;x<W;x++){
    double u=(x-W*.47)/W, v=(y-H*.38)/H;
    double light=exp(-4.8*u*u-3.6*v*v);
    auto *rgb=&backdrop.pixels[(y*W+x)*4];
    rgb[0]=round(220+35*light);
    rgb[1]=round(228+26*light);
    rgb[2]=round(236+12*light);
    rgb[3]=255;
  }
  for(int n=0;n<filmFrames;n++){
    double t=n/double(fps);
    if(n<sceneFrames && fread(frame,1,sizeof frame,stdin)!=sizeof frame) return 3;
    double cut=ease((t-12.5)/.6), intro=ease(t/.35);
    for(auto &card:cards){
      double enter=ease((t-card.start)/.40);
      double opacity=enter*ease((card.end-t)/.30);
      if(opacity<=0) continue;
      for(int y=485;y<H;y++) for(int x=0;x<W;x++){
        auto p=frame[y][x];
        float k=shade[y*W+x]*opacity;
        for(int c=0;c<3;c++) p[c]=p[c]*(1.f-k)+(4+c*4)*k;
      }
      overlay(card.headline,144,768+round(16*(1-enter)),opacity);
    }
    if(intro<1) {
      for(auto &row:frame) for(auto &p:row)
        for(int c=0;c<3;c++) p[c]=round(p[c]*intro+(8+c*6)*(1.-intro));
    }
    if(n>=sceneFrames) memcpy(frame,backdrop.pixels.data(),sizeof frame);
    else if(cut>0) overlay(backdrop,0,0,cut);
    double reveal=ease((t-13.1)/.36);
    overlay(logo,(W-logo.w)/2-7,319+round(12*(1-reveal)),reveal);
    overlay(company,(W-company.w)/2,624,ease((t-13.24)/.38));
    if(fwrite(frame,1,sizeof frame,stdout)!=sizeof frame) return 4;
  }
 }
 return 0;
}
