// A small z-buffer for devices with no usable GPU. The caller owns all memory.
// Input batches are identical to the WebGL version. Texture coordinates use
// perspective correction. Haze and the static light field are per vertex.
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
typedef struct {
    float d, u, v, r, g, b;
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
static Tex tex[4][5];
static float offX, offY;
static U instance;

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
}
EXPORT(begin)
void begin(U *color, float *buffer, int w, int h, View *eye){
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
    if(o->stamp==instance)return;
    o->stamp=instance;
    const float x=v->x-cam->x, y=v->y-cam->y, z=v->z-cam->z;
    const float p=(x*cam->rx+y*cam->ry+z*cam->rz)*cam->hf;
    const float q=-(x*cam->ux+y*cam->uy+z*cam->uz)*cam->hf;
    const float d=x*cam->fx+y*cam->fy+z*cam->fz;
    o->x=p;
    o->y=q;
    o->mask=(d<NEAR)|((p<-offX*d)<<1)|((p>offX*d)<<2)
        |((q<-offY*d)<<3)|((q>offY*d)<<4)|((d>cam->fog*1.18f)<<5);
    const float fd=SAT(d/cam->fog);
    const float t=fd*(1.58f-.58f*fd);
    const float flow=material==2?cam->time*.29f:(material==3&&v->mat>=16?cam->time*.64f:0.f);
    o->a=(Attr){d,v->u,v->v+flow,MIX(v->r,cam->hr,t),MIX(v->g,cam->hg,t),MIX(v->b,cam->hb,t)};
    if(!(o->mask&1))divide(o);
}
static inline int ceil32(float a){
    return (int)__builtin_ceilf(a-.5f);
}
static inline void advance(Attr *v,const Attr *step,float n){
    v->d+=n*step->d;
    v->u+=n*step->u;
    v->v+=n*step->v;
    v->r+=n*step->r;
    v->g+=n*step->g;
    v->b+=n*step->b;
}
static inline Attr gradient(const Attr *a,const Attr *b,const Attr *c,float ab,float ac){
#define GR(field) ((b->field-a->field)*ab+(c->field-a->field)*ac)
    return (Attr){GR(d),GR(u),GR(v),GR(r),GR(g),GR(b)};
#undef GR
}
static inline U pixel(float r,float g,float b){
    return 0xff000000 | (U)MIN(255.f,r) | ((U)MIN(255.f,g)<<8) | ((U)MIN(255.f,b)<<16);
}
static inline void scan(int lo,int hi,float startX,float endX,float slopeA,float slopeB,
    const Point *p, const Attr *dh, const Attr *dv, int material, int tile, int level){
    if(hi<=lo)return;
    const int slot=material==0?(tile==1):material==1?2:material==2||tile>=16?1:3;
    const Tex sample=tex[slot][level];
    const int mask=sample.size-1;
    const int town=material==3&&tile<16;
    float mul=sample.size;
    const int tx=(tile&3)*(sample.size>>2);
    const int ty=(3-(tile>>2))*(sample.size>>2);
    const float fogScale=1.f/cam->fog;
    for(int y=lo;y<hi;y++){
        const int left=MAX(0,ceil32(startX));
        const int right=MIN(width,ceil32(endX));
        startX+=slopeA;
        endX+=slopeB;
        if(left>=right)continue;
        Attr a=p->a;
        advance(&a,dh,left+.5f-p->x);
        advance(&a,dv,y+.5f-p->y);
        int end=width*y+right;
        for(int i=width*y+left;i<end;i++,advance(&a,dh,1.f)){
            if(a.d<=depth[i])continue;
            float d=1.f/a.d;
            float u=a.u*d, v=a.v*d;
            int s,t;
            if(town) {
                s=tx+(int)((.00325f+.2435f*(u-__builtin_floorf(u)))*mul);
                t=ty+(int)((.24675f-.2435f*(v-__builtin_floorf(v)))*mul);
            }else{
                s=((int)__builtin_floorf(u*mul))&mask;
                t=((int)__builtin_floorf(-v*mul))&mask;
            }
            const U col=sample.image[t*sample.size+s];
            if(material==1&&!(col&0x80000000))continue;
            const float red=(float)(col&255),green=(float)((col>>8)&255),blue=(float)((col>>16)&255);
            const float contrast=MAX(0.f,1.f-d*fogScale*1.25f);
            U final;
            if(material==0){
                const float k=1.f+contrast*((green-123.f)*(tile==1?.0049f:.0069f));
                final=pixel(a.r*k,a.g*k,a.b*k);
            }else if(material==2||tile>=16){
                float white=SAT((green-139.f)*.022f);
                white=contrast*(white*.68f+(red-128.f)*.00165f);
                final=pixel(MAX(0.f,MIX(a.r,244.f,white)),MIX(a.g,255.f,white),MIX(a.b,255.f,white));
            }else{
                const float c=contrast*(material==1?.0042f:.00393f);
                const float q=1.f-contrast;
                final=pixel(a.r*(q+red*c),a.g*(q+green*c),a.b*(q+blue*c));
            }
            // A thin, translucent far band hides range changes against the
            // course panorama. It affects silhouettes only, not z testing.
            if(d>cam->fog*.65f){
                const float fade=SAT((1.f-d*fogScale)*2.86f);
                final=(final&0xffffff)|((U)(fade*255.f)<<24);
            }
            fb[i]=final;
            depth[i]=a.d;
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
    const float lod=z*(mat==1?13.f:mat==3?11.f:mat==2?24.f:12.f)/cam->hf;
    const int level=(lod>1.75f)+(lod>3.65f)+(lod>7.6f)+(lod>14.5f);
    for(int i=0;i<2;i++){
        const int start=i?half:lo,end=i?hi:half;
        if(end<=start)continue;
        const Point *k=i?b:a;
        const float side=i?(x2-x1)/(y2-y1):x1/y1;
        const float l=a->x+(start+.5f-a->y)*slope;
        const float r=k->x+(start+.5f-k->y)*side;
        if(det>0.f)scan(start,end,l,r,slope,side,a,&dx,&dy,mat,tile,level);
        else scan(start,end,r,l,side,slope,a,&dx,&dy,mat,tile,level);
    }
}
static Point intersect(Point *hidden,Point *visible){
    // Invert the perspective divide of the one visible endpoint.
    const float d=1.f/visible->a.d;
    const float t=(NEAR-hidden->a.d)/(d-hidden->a.d);
    Point p;
    p.x=MIX(hidden->x,(visible->x-offX)*d,t);
    p.y=MIX(hidden->y,(visible->y-offY)*d,t);
    p.a=(Attr){NEAR,MIX(hidden->a.u,visible->a.u*d,t),MIX(hidden->a.v,visible->a.v*d,t),
      MIX(hidden->a.r,visible->a.r,t),MIX(hidden->a.g,visible->a.g,t),MIX(hidden->a.b,visible->a.b,t)};
    p.mask=0; p.stamp=instance;
    divide(&p);
    return p;
}
EXPORT(render)
void render(Vertex *src, Point *points, const U *index, U count, int mat){
    instance++;
    for(U i=0;i<count;i+=3){
        U ia=index[i],ib=index[i+1],ic=index[i+2];
        Point *a=points+ia,*b=points+ib,*c=points+ic;
        transform(a,&src[ia],mat);
        transform(b,&src[ib],mat);
        transform(c,&src[ic],mat);
        if(a->mask&b->mask&c->mask)continue;
        const int tile=mat==0?(src[ia].mat+src[ib].mat+src[ic].mat>1.5f):(int)src[ia].mat;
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
