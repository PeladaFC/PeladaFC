#include <math.h>
#include <stdlib.h>
#include <string.h>
typedef float f;
static f sd(const f*G,const int*n,const f*o,f h,const f*p,f*g){f q[3];int i[3];for(int k=0;k<3;k++){q[k]=(p[k]-o[k])/h;i[k]=(int)floorf(q[k]);if(i[k]<0||i[k]>=n[k]-1)return 1;q[k]-=i[k];}
#define A(a,b,c) G[((i[0]+a)*n[1]+i[1]+b)*n[2]+i[2]+c]
 f x=q[0],y=q[1],z=q[2],c00=A(0,0,0)*(1-x)+A(1,0,0)*x,c10=A(0,1,0)*(1-x)+A(1,1,0)*x,c01=A(0,0,1)*(1-x)+A(1,0,1)*x,c11=A(0,1,1)*(1-x)+A(1,1,1)*x;
 f d=(c00*(1-y)+c10*y)*(1-z)+(c01*(1-y)+c11*y)*z;
 g[1]=((c10-c00)*(1-z)+(c11-c01)*z)/h; g[2]=((c01*(1-y)+c11*y)-(c00*(1-y)+c10*y))/h;
 g[0]=((A(1,0,0)-A(0,0,0))*(1-y)*(1-z)+(A(1,1,0)-A(0,1,0))*y*(1-z)+(A(1,0,1)-A(0,0,1))*(1-y)*z+(A(1,1,1)-A(0,1,1))*y*z)/h; return d;}
/* C: pares i,j ; L repouso ; W complacencia ; tipo costura encolhe */
void roda(int nv,f*X,f*V,int nc,const int*C,const f*L,const f*W,int ns,const int*Sw,const f*G,const int*gn,const f*go,f gh,int quadros,int sub,int q0,int qcost,f esp,f mu,f amort,f grav,const f*pin,f y0){
 f dt=1.f/60/sub,*P=malloc(sizeof(f)*3*nv),*S0=malloc(sizeof(f)*(ns+1));
 for(int s=0;s<ns;s++){f d=0;for(int k=0;k<3;k++){f e=X[3*Sw[2*s]+k]-X[3*Sw[2*s+1]+k];d+=e*e;}S0[s]=sqrtf(d);}
 for(int q=0;q<quadros;q++)for(int u=0;u<sub;u++){
  f t=(q+q0+(f)u/sub)/qcost;if(t>1)t=1; f gr=t<1?grav*.15f:grav; f am=t<1?.985f:amort;
  memcpy(P,X,sizeof(f)*3*nv);
  for(int i=0;i<nv;i++){V[3*i+2]-=gr*dt;for(int k=0;k<3;k++){V[3*i+k]*=am;X[3*i+k]+=V[3*i+k]*dt;}}
  for(int c=0;c<nc;c++){f*a=X+3*C[2*c],*b=X+3*C[2*c+1];f d0=a[0]-b[0],d1=a[1]-b[1],d2=a[2]-b[2],l=sqrtf(d0*d0+d1*d1+d2*d2)+1e-9f;f al=W[c]/(dt*dt);f s=-(l-L[c])/(2+al)/l;d0*=s;d1*=s;d2*=s;a[0]+=d0;a[1]+=d1;a[2]+=d2;b[0]-=d0;b[1]-=d1;b[2]-=d2;}
  for(int s=0;s<ns;s++){f*a=X+3*Sw[2*s],*b=X+3*Sw[2*s+1];f r=S0[s]*(1-t);f d0=a[0]-b[0],d1=a[1]-b[1],d2=a[2]-b[2],l=sqrtf(d0*d0+d1*d1+d2*d2)+1e-9f;if(l<=r)continue;f k=-(l-r)*.5f/l;a[0]+=d0*k;a[1]+=d1*k;a[2]+=d2*k;b[0]-=d0*k;b[1]-=d1*k;b[2]-=d2*k;}
  for(int i=0;i<nv;i++)if(pin[i]>0)X[3*i+1]+=(y0-X[3*i+1])*pin[i];
  for(int i=0;i<nv;i++){f g[3];f*p=X+3*i;f d=sd(G,gn,go,gh,p,g);if(d<esp){f m=sqrtf(g[0]*g[0]+g[1]*g[1]+g[2]*g[2])+1e-6f;f dd=(esp-d)/(m>.5f?m:.5f);if(dd>.01f)dd=.01f;for(int k=0;k<3;k++)g[k]/=m;for(int k=0;k<3;k++)p[k]+=g[k]*dd;
    f v[3],vn=0;for(int k=0;k<3;k++){v[k]=p[k]-P[3*i+k];vn+=v[k]*g[k];}f vt=0;for(int k=0;k<3;k++){v[k]-=vn*g[k];vt+=v[k]*v[k];}vt=sqrtf(vt)+1e-12f;f r=mu*(dd+2e-6f)/vt;if(r>1)r=1;for(int k=0;k<3;k++)p[k]-=v[k]*r;}}
  for(int i=0;i<3*nv;i++)V[i]=(X[i]-P[i])/dt;
 }free(P);free(S0);}
