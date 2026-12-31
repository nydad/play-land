// A small z-buffer for devices with no usable GPU. The caller owns all memory.
// Input batches are identical to the WebGL version. Texture coordinates use
// perspective correction. Haze and the static light field are per vertex.
#include <wasm_simd128.h>

typedef unsigned int U;
typedef unsigned char Byte;
#define EXPORT(name) __attribute__((export_name(#name)))
#define NEAR .13f
#define MIN(a,b) ((a)<(b)?(a):(b))
#define MAX(a,b) ((a)>(b)?(a):(b))
#define SAT(x) MIN(1.f,MAX(0.f,(x)))
#define MIX(a,b,k) ((a)+((b)-(a))*(k))

typedef struct {
    float x, y, z, u, v, r, g, b, mat;
} Vertex;
// Each interpolation advances two vectors. The first holds reciprocal
// depth and perspective-correct coordinates, the second the RGB lighting.
// col.w carries the vertex material without changing the vertex ABI.
typedef float Vec4 __attribute__((vector_size(16),aligned(4)));
typedef struct {
    union { struct { float d, u, v; }; Vec4 uvz; };
    Vec4 col;
} Attr;
typedef struct {
    float x, y;
    Attr a;
    int mask;
    U stamp;
} Point;
typedef struct {
    float x, y, z;
    float rx, ry, rz, ux, uy, uz, fx, fy, fz;
    float hf, fog, time;
    float hr, hg, hb;
} View;
typedef struct {
    U *image;
    int size;
} Tex;
static View *cam;
static U *fb;
static float *depth;
static int width, height;
static Tex tex[5][7];
static float offX, offY;
static U instance;

// The uploaded relief contains 33 x 33 vertices per patch. Build world-space
// bounds once, after the shoreline has been raised to the water surface.
typedef struct {
    float x,y,z,r,ry;
    float range[32];
} Bounds;
// These match the survey format in dem.js. Larger surveys still render
// normally and simply bypass the optional occlusion tests.
enum { PATCHES=526, AREA=33*33 };
static Bounds patches[PATCHES];
static Vertex *terrain;
static U patchCount;

EXPORT(survey)
void survey(Vertex *src,U count){
    terrain=src;
    patchCount=count<=PATCHES?count:0;
    for(U i=0;i<patchCount;i++,src+=AREA){
        Bounds *p=patches+i;
        const float r=(src[32].x-src[0].x)*.5f;
        p->x=src[0].x+r;
        p->z=src[0].z-r;
        p->r=r;
        float bottom=src[0].y,top=bottom;
        for(int j=0;j<16;j++){
            const Vertex *origin=src+(j&3)*8+(j>>2)*8*33;
            float lo=origin->y,hi=lo;
            for(int v=0;v<=8;v++)for(int u=0;u<=8;u++){
                const float y=origin[33*v+u].y;
                lo=MIN(lo,y);
                hi=MAX(hi,y);
            }
            p->range[j*2]=lo;
            p->range[j*2+1]=hi;
            bottom=MIN(bottom,lo);
            top=MAX(top,hi);
        }
        p->y=(bottom+top)*.5f;
        p->ry=(top-bottom)*.5f;
    }
}

// Cached depth values are conservative minima. Only nearer pixels can
// replace samples within one frame. The last partial blocks are clamped.
#define BLOCK 8
#define MAX_AREA (2048*1024)
#define BUCKETS (MAX_AREA/(BLOCK*BLOCK))
static float coarse[BUCKETS];
static U calls, stride;
// Test the entire projected box, padded by two pixels for scan conversion.
// Nothing closer than 50 m is culled, including every near-plane crossing.
EXPORT(occluded)
int occluded(float cx,float cy,float cz,float r,float ry){
    if(!stride)return 0;
    const float x=cx-cam->x,y=cy-cam->y,z=cz-cam->z;
    float lx=(float)width,ly=(float)height,hx=0,hy=0,nearest=0;
    for(int i=0;i<8;i++){
        const float a=x+(i&1?r:-r), b=y+(i&2?ry:-ry), c=z+(i&4?r:-r);
        const float d=a*cam->fx+b*cam->fy+c*cam->fz;
        if(d<50.f)return 0;
        const float inv=1.f/d;
        const float p=(a*cam->rx+b*cam->ry+c*cam->rz)*cam->hf*inv+offX;
        const float q=-(a*cam->ux+b*cam->uy+c*cam->uz)*cam->hf*inv+offY;
        lx=MIN(lx,p);ly=MIN(ly,q);hx=MAX(hx,p);hy=MAX(hy,q);
        nearest=MAX(nearest,inv);
    }
    const int x0=MAX(0,(int)lx-2)/BLOCK,y0=MAX(0,(int)ly-2)/BLOCK;
    const int x1=MIN(width-1,(int)hx+2)/BLOCK,y1=MIN(height-1,(int)hy+2)/BLOCK;
    // Inverse depth increases towards the camera. Require a wide depth
    // margin before discarding terrain, even for edge-on triangles.
    nearest*=1.15f;
    for(int by=y0;by<=y1;by++)for(int bx=x0;bx<=x1;bx++){
        const int slot=by*stride+bx;
        if(coarse[slot]<nearest){
            const int x0px=MIN(bx*BLOCK,width-BLOCK),y0px=MIN(by*BLOCK,height-BLOCK);
            const float *row=depth+width*y0px+x0px;
            if(row[0]<nearest)return 0;
            v128_t q=wasm_f32x4_pmin(wasm_v128_load(row),wasm_v128_load(row+4));
            for(int j=1;j<BLOCK;j++){
                row+=width;
                const v128_t q2=wasm_f32x4_pmin(wasm_v128_load(row),wasm_v128_load(row+4));
                q=wasm_f32x4_pmin(q,q2);
            }
            q=wasm_f32x4_pmin(q,wasm_i32x4_shuffle(q,q,2,3,0,1));
            q=wasm_f32x4_pmin(q,wasm_i32x4_shuffle(q,q,1,0,3,2));
            coarse[slot]=wasm_f32x4_extract_lane(q,0);
        }
        if(coarse[slot]<nearest)return 0;
    }
    return 1;
}

EXPORT(base)
U base(void) {
    extern Byte __heap_base;
    return (U)&__heap_base;
}
EXPORT(point_size)
U point_size(void) {return sizeof(Point);}

EXPORT(texture)
void texture(int slot, int level, U *data, int size){
    tex[slot][level]=(Tex){data,size};
    // Slots 0 and 1 only supply terrain grain. Convert once in place,
    // keeping the exact float used by each material and mip.
    if(slot<2){
        const float base=slot?134.f:151.f, k=slot?.0056f:.0069f;
        for(int i=0;i<size*size;i++){
            const float g=(float)(int)((data[i]>>8)&255);
            data[i]=__builtin_bit_cast(U,(g-base)*k);
        }
    }
}
EXPORT(begin)
void begin(U *color, float *buffer, int w, int h, View *eye){
    calls=0;
    stride=(w+BLOCK-1)/BLOCK;
    const U cells=stride*((h+BLOCK-1)/BLOCK);
    if(w<BLOCK||h<BLOCK||cells>BUCKETS)stride=0;
    else __builtin_memset(coarse,0,cells*sizeof(float));
    cam=eye;
    fb=color;
    depth=buffer;
    width=w; height=h;
    offX=w*.5f; offY=h*.5f;
    __builtin_memset(buffer,0,4*w*h);
    __builtin_memset(color,0,4*w*h);
}

static inline void divide(Point *p){
    const float id=1.f/p->a.d;
    p->a.d=id;
    p->a.u*=id;
    p->a.v*=id;
    p->x=offX+p->x*id;
    p->y=offY+p->y*id;
}
static inline void transform(Point *o,const Vertex *v, int material){
    o->stamp=instance;
    const float x=v->x-cam->x, y=v->y-cam->y, z=v->z-cam->z;
    const float p=(x*cam->rx+y*cam->ry+z*cam->rz)*cam->hf;
    const float q=-(x*cam->ux+y*cam->uy+z*cam->uz)*cam->hf;
    const float d=x*cam->fx+y*cam->fy+z*cam->fz;
    o->x=p;
    o->y=q;
    o->mask=(d<NEAR)|((p<-offX*d)<<1)|((p>offX*d)<<2)
        |((q<-offY*d)<<3)|((q>offY*d)<<4)|((d>cam->fog*1.18f)<<5);
    const float fd=SAT(d/(cam->fog*1.38f));
    const float t=fd*(1.76f-.76f*fd);
    const float flow=material==2?cam->time*.29f:(material==3&&v->mat>=16?cam->time*.64f:0.f);
    o->a=(Attr){.uvz={d,v->u,v->v+flow,0.f},.col=(Vec4){MIX(v->r,cam->hr,t),MIX(v->g,cam->hg,t),MIX(v->b,cam->hb,t),v->mat}};
    if(!(o->mask&1))divide(o);
}
static inline int ceil32(float a){
    return (int)__builtin_ceilf(a-.5f);
}
static inline void advance(Attr *v,const Attr *step,float n){
    // Preserve the horizontal-then-vertical add order. Reassociation
    // can otherwise move a sample into a neighbouring texel.
#pragma clang fp reassociate(off)
    v->uvz+=n*step->uvz;
    v->col+=n*step->col;
}
static inline Attr gradient(const Attr *a,const Attr *b,const Attr *c,float ab,float ac){
#define GR(field) ((b->field-a->field)*ab+(c->field-a->field)*ac)
    return (Attr){.uvz=GR(uvz),.col=GR(col)};
#undef GR
}
// Saturating narrowing clamps the RGB channels to the byte range.
static inline U pixel(Vec4 c){
    const v128_t packed=wasm_i32x4_trunc_sat_f32x4((v128_t)c);
    const v128_t half=wasm_i16x8_narrow_i32x4(packed,packed);
    const v128_t bytes=wasm_u8x16_narrow_i16x8(half,half);
    return 0xff000000 | wasm_i32x4_extract_lane(bytes,0);
}
// Dispatch once per triangle. Material specialization removes town UVs,
// transparency and unrelated lighting branches from the terrain hot loop.
static inline __attribute__((always_inline)) void spans(int lo,int hi,int half,
    const Point *restrict a, const Point *restrict b, const Attr *restrict dh, const Attr *restrict dv,
    float x1,float x2,float y1,float y2,float det,float slope,int material,int tile,int level){
    const int slot=material==0?tile==2?4:tile==1?1:0:material==1?2:material==2?4:3;
    const Tex sample=tex[slot][level];
    const U *debris=tex[1][level].image;
    const Tex detail=tex[4][MIN(6,level+2)];
    const int mask=sample.size-1;
    const int town=material==3&&tile<16;
    const float mul=sample.size;
    const int tx=(tile&3)*(sample.size>>2);
    const int ty=(3-(tile>>2))*(sample.size>>2);
    const float fog=cam->fog,fogScale=1.f/fog;
    for(int lower=0;lower<2;lower++){
        const int start=lower?half:lo,stop=lower?hi:half;
        if(stop<=start)continue;
        const Point *edge=lower?b:a;
        const float side=lower?(x2-x1)/(y2-y1):x1/y1;
        const float l=a->x+(start+.5f-a->y)*slope;
        const float r=edge->x+(start+.5f-edge->y)*side;
        const float slopeA=det>0.f?slope:side;
        const float slopeB=det>0.f?side:slope;
        // Advance both edges together, preserving each scanline addition.
        Vec4 edges=det>0.f?(Vec4){l,r,0,0}:(Vec4){r,l,0,0};
        const Vec4 rates={slopeA,slopeB,0,0};
        for(int y=start;y<stop;y++){
            const v128_t ix=wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_ceil((v128_t)(edges-.5f)));
            const int left=MAX(0,wasm_i32x4_extract_lane(ix,0));
            const int right=MIN(width,wasm_i32x4_extract_lane(ix,1));
            edges+=rates;
            if(left>=right)continue;
            Attr attr=a->a;
            advance(&attr,dh,left+.5f-a->x);
            advance(&attr,dv,y+.5f-a->y);
            int end=width*y+right;
            for(int i=width*y+left;i<end;i++,advance(&attr,dh,1.f)){
                if(attr.d<=depth[i])continue;
                float d=1.f/attr.d;
                float u=attr.u*d, v=attr.v*d;
                int s,t;
                if(town) {
                    s=tx+(int)((.00325f+.2435f*(u-__builtin_floorf(u)))*mul);
                    t=ty+(int)((.24675f-.2435f*(v-__builtin_floorf(v)))*mul);
                }else{
                    // Pair the signed UV floor and conversion without rounding
                    // or rearranging the preceding perspective multiplies.
                    const Vec4 at=(Vec4){u*mul,-v*mul,0.f,0.f};
                    const v128_t uv=wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_floor((v128_t)at));
                    s=wasm_i32x4_extract_lane(uv,0)&mask;
                    t=wasm_i32x4_extract_lane(uv,1)&mask;
                }
                const U col=sample.image[t*sample.size+s];
                if(material==1&&!(col&0x80000000))continue;
                const float red=(float)(int)(col&255),green=(float)(int)((col>>8)&255);
                const float contrast=MAX(0.f,1.f-d*fogScale*1.25f);
                U final;
                if(material==0){
                    float grain=tile==2?(green-126.f)*.0016f:__builtin_bit_cast(float,col);
                    // Vertices on a cliff edge can have very different slopes.
                    // Interpolate the two material weights in the free SIMD lane.
                    if(tile==3){
                        const float gravel=__builtin_bit_cast(float,debris[t*sample.size+s]);
                        grain=MIX(grain,gravel,SAT(attr.col[3]));
                    }
                    if(d<22.f && tile!=2){
                        const int size=detail.size, fineMask=size-1;
                        const int fineX=((int)__builtin_floorf(u*(size*5)))&fineMask;
                        const int fineY=((int)__builtin_floorf(-v*(size*5)))&fineMask;
                        const float fine=(float)(int)((detail.image[fineY*size+fineX]>>8)&255);
                        grain+=(fine-141.f)*.00375f*(1.f-d/22.f);
                    }
                    final=pixel(attr.col*MAX(.05f,1.f+contrast*grain));
                }else if(material==2||tile>=16){
                    float white=SAT((green-139.f)*.022f);
                    white=contrast*(white*.68f+(red-128.f)*.00165f);
                    final=pixel(MIX(attr.col,((Vec4){244.f,255.f,255.f,0.f}),white));
                }else{
                    const float c=contrast*(material==1?.0042f:.00393f);
                    const float q=1.f-contrast;
                    const v128_t raw=wasm_i32x4_splat(col&0xffffff);
                    const v128_t bytes=wasm_u16x8_extend_low_u8x16(raw);
                    const Vec4 rgb=(Vec4)wasm_f32x4_convert_i32x4(wasm_u32x4_extend_low_u16x8(bytes));
                    final=pixel(attr.col*(q+rgb*c));
                }
                // A thin, translucent far band hides range changes against the
                // sky panorama. Z testing stays opaque.
                if(d>fog*.65f){
                    const float fade=SAT((1.f-d*fogScale)*2.86f);
                    final=(final&0xffffff)|((U)(int)(fade*255.f)<<24);
                }
                fb[i]=final;
                depth[i]=attr.d;
            }
        }
    }
}
static inline void sortY(Point **a,Point **b){
    if((*a)->y>(*b)->y){Point *t=*a; *a=*b; *b=t;}
}
static void triangle(Point *a, Point *b, Point *c, int mat, int tile){
    sortY(&a,&b);sortY(&b,&c);sortY(&a,&b);
    const int lo=MAX(0,ceil32(a->y));
    const int hi=MIN(height,ceil32(c->y));
    if(hi<=lo)return;
    const float x1=b->x-a->x, x2=c->x-a->x;
    const float y1=b->y-a->y, y2=c->y-a->y;
    const float det=x1*y2-x2*y1;
    if(__builtin_fabsf(det)<.055f)return;
    const float inv=1.f/det;
    const Attr dx=gradient(&a->a,&b->a,&c->a,y2*inv,-y1*inv);
    const Attr dy=gradient(&a->a,&b->a,&c->a,-x2*inv,x1*inv);
    int half=MIN(hi,MAX(lo,ceil32(b->y)));
    const float slope=x2/y2;
    const float z=3.f/(a->a.d+b->a.d+c->a.d);
    const float lod=z*(mat==1?18.f:mat==3?15.f:27.f)/cam->hf;
    const int level=(lod>1.75f)+(lod>3.65f)+(lod>7.6f)+(lod>14.5f)+(lod>30.f)+(lod>62.f);
    if(mat==0)spans(lo,hi,half,a,b,&dx,&dy,x1,x2,y1,y2,det,slope,0,tile,level);
    else if(mat==1)spans(lo,hi,half,a,b,&dx,&dy,x1,x2,y1,y2,det,slope,1,tile,level);
    else spans(lo,hi,half,a,b,&dx,&dy,x1,x2,y1,y2,det,slope,mat,tile,level);
}
static Point intersect(Point *hidden,Point *visible){
    // Invert the perspective divide of the one visible endpoint.
    const float d=1.f/visible->a.d;
    const float t=(NEAR-hidden->a.d)/(d-hidden->a.d);
    Point p;
    p.x=MIX(hidden->x,(visible->x-offX)*d,t);
    p.y=MIX(hidden->y,(visible->y-offY)*d,t);
    p.a=(Attr){.uvz={NEAR,MIX(hidden->a.u,visible->a.u*d,t),MIX(hidden->a.v,visible->a.v*d,t),0.f},
      .col=MIX(hidden->a.col,visible->a.col,t)};
    p.mask=0; p.stamp=instance;
    divide(&p);
    return p;
}
static inline void triangles(Vertex *src, Point *points, const U *index, U count, int mat){
    for(U i=0;i<count;i+=3){
        U ia=index[i],ib=index[i+1],ic=index[i+2];
        Point *a=points+ia,*b=points+ib,*c=points+ic;
        if(a->stamp!=instance)transform(a,&src[ia],mat);
        if(b->stamp!=instance)transform(b,&src[ib],mat);
        if(c->stamp!=instance)transform(c,&src[ic],mat);
        if(a->mask&b->mask&c->mask)continue;
        if(mat==0 && !((a->mask|b->mask|c->mask)&1)){
            if((b->x-a->x)*(c->y-a->y) >= (c->x-a->x)*(b->y-a->y))continue;
        }
        int tile;
        if(mat==0){
            const float a0=a->a.col[3], b0=b->a.col[3], c0=c->a.col[3];
            const float sum=a0+b0+c0;
            const int sea=(a0>1.f)+(b0>1.f)+(c0>1.f);
            tile=sea>=2?2:sea?1:sum<=.012f?0:sum>=2.988f?1:3;
        }else tile=(int)a->a.col[3];
        if(!((a->mask|b->mask|c->mask)&1)){
            triangle(a,b,c,mat,tile);
            continue;
        }
        Point *hidden[2], *visible[2];
        int n=0,m=0;
        Point *v[3]={a,b,c};
        for(int j=0;j<3;j++){
            if(v[j]->mask&1)hidden[n++]=v[j];else visible[m++]=v[j];
        }
        if(n==1){
            Point p=intersect(hidden[0],visible[0]);
            Point q=intersect(hidden[0],visible[1]);
            triangle(&p,visible[0],visible[1],mat,tile);
            triangle(&p,&q,visible[1],mat,tile);
        }else{
            Point p=intersect(hidden[0],visible[0]);
            Point q=intersect(hidden[1],visible[0]);
            triangle(&p,&q,visible[0],mat,tile);
        }
    }
}
EXPORT(render)
void render(Vertex *src, Point *points, const U *index, U count, int mat){
    instance++;
    triangles(src,points,index,count,mat);
}

// A survey uses the same conservative 4 x 4 block mask as WebGL. Reuse
// transformed seam vertices for all visible runs within the same patch.
EXPORT(relief)
void relief(Vertex *src,Point *points,const U *index,U count,const U *offsets,U blocks){
    instance++;
    const U patch=((U)src-(U)terrain)/(sizeof(Vertex)*AREA);
    // Give the nearest few patches time to fill depth before probing it.
    if(++calls>=10 && stride && patch<patchCount){
        const Bounds *p=patches+patch;
        const float x=p->x,y=p->y,z=p->z,r=p->r,ry=p->ry;
        const float *boxes=p->range;
        if(occluded(x,y,z,r,ry+.05f))return;
        // The coarsest level is a single 408-index run. Finer levels use
        // 16 independently bounded sections in the same order as mesh.js.
        if(count>408u){
            const float d=.25f*r;
            for(U bits=blocks;bits;bits&=bits-1){
                const U i=__builtin_ctz(bits);
                const float u=x+d*(2.f*(i&3)-3.f),v=z-d*(2.f*(i>>2)-3.f);
                const float lo=boxes[i*2],hi=boxes[i*2+1];
                if(occluded(u,(hi+lo)*.5f,v,d,(hi-lo)*.5f+.05f))blocks^=1u<<i;
            }
        }
    }
    if(blocks==65535u){
        triangles(src,points,index,count,0);
        return;
    }
    while(blocks){
        const U start=__builtin_ctz(blocks);
        const U end=start+__builtin_ctz(~(blocks>>start));
        triangles(src,points,index+offsets[start],offsets[end]-offsets[start],0);
        blocks&=~((1u<<end)-1u);
    }
}
