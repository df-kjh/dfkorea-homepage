#import <Foundation/Foundation.h>
#import <Metal/Metal.h>
#include <stdio.h>
struct Params { int w,h,quality,mode; float t; };
int main(int argc,char** argv) {
 @autoreleasepool {
 auto d=MTLCreateSystemDefaultDevice(); if (!d) return 2;
 NSError *e=nil;
 auto shader=[NSString stringWithContentsOfFile:@"Film.metal" encoding:NSUTF8StringEncoding error:&e];
 auto lib=[d newLibraryWithSource:shader options:nil error:&e];
 if(!lib){NSLog(@"%@",e);return 1;}
 auto q=[d newCommandQueue]; id<MTLComputePipelineState> pipe[3];
 for(int i=0;i<3;i++)pipe[i]=[d newComputePipelineStateWithFunction:[lib newFunctionWithName:@[@"expose",@"glow",@"printFrame"][i]] error:&e];
 Params p={atoi(argv[1]),atoi(argv[2]),atoi(argv[3]),atoi(argv[4]),0};
 int frames=atoi(argv[5]); float start=atof(argv[6]), step=atof(argv[7]);
 id<MTLBuffer> buf[4];
 for(int i=0;i<4;i++)buf[i]=[d newBufferWithLength:p.w*p.h*(i==3?4:8) options:MTLResourceStorageModeShared];
 for(int n=0;n<frames;n++) @autoreleasepool{
 p.t=start+step*n;
 auto c=[q commandBuffer];
 for(int i=0;i<3;i++){
 auto enc=[c computeCommandEncoder];[enc setComputePipelineState:pipe[i]];
 [enc setBytes:&p length:sizeof(p) atIndex:0];
 for(int j=0;j<4;j++)[enc setBuffer:buf[j] offset:0 atIndex:j+1];
 [enc dispatchThreads:MTLSizeMake(p.w,p.h,1) threadsPerThreadgroup:MTLSizeMake(16,8,1)];[enc endEncoding];
 }
 [c commit];[c waitUntilCompleted];
 if(c.error){NSLog(@"%@",c.error);return 3;}
 fwrite([buf[3] contents],4,p.w*p.h,stdout);
 }
 }
}
