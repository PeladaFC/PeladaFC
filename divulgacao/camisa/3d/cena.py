import sys,math,numpy as np,bpy
op,tipo,vista,LG,AM=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]),int(sys.argv[5])
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; col=sc.collection
z=np.load(f'sim-{tipo}.npz'); X=z['X'];F=z['F'];UV=z['UV'];E=z['E'];mi=z['mi']
# funde a costura (um so vertice), mantendo a arte de cada lado
mp=np.arange(len(X)); mp[E[:,1]]=E[:,0]; us=np.unique(mp); inv=np.zeros(len(X),int); inv[us]=np.arange(len(us)); Fm=inv[mp[F]]
V=X[us].astype(float); UV=UV.copy(); UV[F[mi==1].min():,0]=1-UV[F[mi==1].min():,0]; C=UV[F].astype(float); mang=(np.abs(z['UV'][us,0]-.5)>.255)&(z['punho'][us]<.05); gr=np.maximum(np.maximum(z['gola'],z['punho']*.45),z['barra']*.35)[us]
def arestas(T): e=np.sort(np.stack([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]],1),2).reshape(-1,2); return np.unique(e,axis=0,return_inverse=True,return_counts=True)
def suave(V,T,it,l=.5):
    e,_,n=arestas(T); bo=np.zeros(len(V),bool); bo[e[n==1].ravel()]=True; ei=e; eb=e[n==1]
    for _ in range(it):
        S=np.zeros_like(V); c=np.zeros(len(V))
        for k in(0,1): np.add.at(S,ei[:,k],V[ei[:,1-k]]); np.add.at(c,ei[:,k],1)
        S[bo]=0; c[bo]=0
        for k in(0,1): np.add.at(S,eb[:,k],V[eb[:,1-k]]); np.add.at(c,eb[:,k],1)
        V=V*(1-l)+l*S/c[:,None]
    return V
V=suave(V,Fm,3); V2=suave(V,Fm,30); pm_=np.clip((np.abs(z['UV'][us,0]-.5)-.235)/.04,0,1)*np.clip((385-z['UV'][us,1]*1100)/90,0,1); V3=suave(V,Fm,8); pt_=.8*(1-np.clip(gr*2,0,1)); V=V*(1-pt_)[:,None]+V3*pt_[:,None]; V=V*(1-pm_)[:,None]+V2*pm_[:,None]; T=Fm; mt=mi
e,iv,_=arestas(T); iv=iv.reshape(-1,3)+len(V); V=np.vstack([V,V[e].mean(1)]); gr=np.r_[gr,gr[e].mean(1)]
c0,c1,c2=C[:,0],C[:,1],C[:,2]; m0,m1,m2=(c0+c1)/2,(c1+c2)/2,(c2+c0)/2; i0,i1,i2=iv.T
T2=np.vstack([np.c_[T[:,0],i0,i2],np.c_[i0,T[:,1],i1],np.c_[i2,i1,T[:,2]],np.c_[i0,i1,i2]]); C=np.concatenate([np.stack(q,1) for q in((c0,m0,m2),(m0,c1,m1),(m2,m1,c2),(m0,m1,m2))]); mt=np.tile(mi,4); T=T2; V=suave(V,T,2)
import cv2,types
sys.path.insert(0,'/home/claude/peladafc/divulgacao/camisa'); sys.modules.setdefault('playwright',types.ModuleType('playwright'))
import gerar
Hs=[cv2.GaussianBlur(gerar.relevo(c)[0],(0,0),3) for c in(0,1)]; Hs=[h-cv2.GaussianBlur(h,(0,0),60) for h in Hs]
ac=np.zeros(len(V)); nc=np.zeros(len(V))
for k in range(3):
    u=np.clip(C[:,k,0]*1000,0,999).astype(int); v=np.clip(C[:,k,1]*1100,0,1099).astype(int); hh=np.where(mt==0,Hs[0][v,u],Hs[1][v,u]); es=np.exp(-(((u-616)/95)**4+((v-330)/95)**4)); hh=hh*np.where(mt==0,1-.75*es,1); np.add.at(ac,T[:,k],hh); np.add.at(nc,T[:,k],1)
dob=ac/nc*(1-np.clip(gr,0,1)); print('dobra',dob.std().round(2),abs(dob).max().round(1))
fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]); N=np.zeros_like(V)
for k in range(3): np.add.at(N,T[:,k],fn)
N/=np.linalg.norm(N,axis=1)[:,None]+1e-12
nv=len(V); V=V+N*np.clip(dob*.00075,-.009,.009)[:,None]; VV=np.vstack([V+N*(gr*.0017)[:,None],V-N*.0011])
de=np.vstack([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); fi=np.tile(np.arange(len(T)),3); ck=np.repeat([0,1,2],len(T)); ky=np.sort(de,1); _,ix,ct=np.unique(ky,axis=0,return_inverse=True,return_counts=True); r_=np.where(ct[ix.ravel()]==1)[0]
p,q=de[r_].T; cp,cq=C[fi[r_],ck[r_]],C[fi[r_],(ck[r_]+1)%3]
TT=np.vstack([T,T[:,::-1]+nv,np.c_[q,p,p+nv],np.c_[q,p+nv,q+nv]]); CC=np.concatenate([C,C[:,::-1],np.stack([cq,cp,cp],1),np.stack([cq,cp,cq],1)]); MM=np.r_[mt,mt,mt[fi[r_]],mt[fi[r_]]]
me=bpy.data.meshes.new('c'); me.vertices.add(len(VV)); me.vertices.foreach_set('co',VV.ravel().astype('float32')); me.loops.add(3*len(TT)); me.loops.foreach_set('vertex_index',TT.ravel().astype('int32')); me.polygons.add(len(TT)); me.polygons.foreach_set('loop_start',np.arange(0,3*len(TT),3,dtype='int32'))
me.update(calc_edges=True); o=bpy.data.objects.new('c',me); col.objects.link(o)
L=CC.reshape(-1,2); uv=me.uv_layers.new(name='uv'); uv.data.foreach_set('uv',np.c_[L[:,0],1-L[:,1]].ravel().astype('float32')); 
bg={'manto-creme-v':(.40,.52,.42)}.get(op,(.84,.77,.62))
def mat(c,dentro=False):
    m=bpy.data.materials.new(f'm{c}'); m.use_nodes=True; n=m.node_tree; b=next(k for k in n.nodes if k.type=='BSDF_PRINCIPLED')
    im=n.nodes.new('ShaderNodeTexImage'); im.image=bpy.data.images.load(f'./{op}-{c}.png'); im.interpolation='Cubic'
    lado_ok=(c==0)==(vista=='frente')
    if not lado_ok:
        im.image.scale(1000,1100); n.links.new(im.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.7; return m
    hi=n.nodes.new('ShaderNodeTexImage'); hi.image=bpy.data.images.load(f'./{op}-{c}-h.png'); hi.image.colorspace_settings.name='Non-Color'
    bu=n.nodes.new('ShaderNodeBump'); bu.inputs['Distance'].default_value=.0020; bu.inputs['Strength'].default_value=.8
    n.links.new(im.outputs[0],b.inputs['Base Color']); n.links.new(hi.outputs[0],bu.inputs['Height']); n.links.new(bu.outputs[0],b.inputs['Normal'])
    b.inputs['Roughness'].default_value=.62; b.inputs['Specular IOR Level'].default_value=.28; b.inputs['Sheen Weight'].default_value=.05; b.inputs['Sheen Roughness'].default_value=.4; return m
KL=.86 if 'creme' in op else 1.12
me.materials.append(mat(0)); me.materials.append(mat(1))
me.polygons.foreach_set('material_index',MM.astype('int32')); me.polygons.foreach_set('use_smooth',np.ones(len(TT),bool)); me.update()
# fundo infinito
fr=1 if vista=='frente' else -1
def luz(n,loc,tam,W,alvo=(0,0,-.45),c=(1,1,1)):
    l=bpy.data.lights.new(n,'AREA'); l.energy=W; l.size=tam; l.color=c; q=bpy.data.objects.new(n,l); q.location=loc; col.objects.link(q)
    import mathutils; q.rotation_euler=(mathutils.Vector(alvo)-q.location).to_track_quat('-Z','Y').to_euler(); return q
luz('chave',(-1.5*fr,-1.5*fr,.75),.9,58*KL,c=(1,.97,.93)); luz('preenche',(1.9*fr,-1.6*fr,.0),1.8,17*KL,c=(.95,.98,1)); luz('topo',(0,.5*fr,1.3),1.2,24); luz('contra',(1.4*fr,1.2*fr,.3),.8,22)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.28
pl=bpy.data.meshes.new('p'); W_=4; pl.from_pydata([(-W_,.85*fr,-3),(W_,.85*fr,-3),(W_,.85*fr,3),(-W_,.85*fr,3)],[],[(0,1,2,3)]); po=bpy.data.objects.new('p',pl); col.objects.link(po)
pm=bpy.data.materials.new('pm'); pm.use_nodes=True; pb=next(k for k in pm.node_tree.nodes if k.type=='BSDF_PRINCIPLED'); pb.inputs['Base Color'].default_value=(*bg,1); pb.inputs['Roughness'].default_value=.9; pb.inputs['Specular IOR Level'].default_value=.1; pl.materials.append(pm)
cam=bpy.data.cameras.new('cam'); cam.lens=85; cam.sensor_width=36; co=bpy.data.objects.new('cam',cam); col.objects.link(co); co.location=(0,-2.32*fr,-.505); co.rotation_euler=(math.pi/2,0,0 if fr>0 else math.pi); sc.camera=co
r=sc.render; r.engine='CYCLES'; sc.cycles.samples=AM; sc.cycles.use_denoising=True; sc.cycles.adaptive_threshold=.02; sc.cycles.max_bounces=5; r.resolution_x=LG; r.resolution_y=int(LG*1.12); sc.view_settings.view_transform='Standard'; sc.view_settings.look='None'
sc.cycles.use_auto_tile=True; sc.cycles.tile_size=1024; ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
import resource; print('faces',len(ev.polygons),'MB',resource.getrusage(resource.RUSAGE_SELF).ru_maxrss//1024,flush=True)
if 'seco' in sys.argv: sys.exit()
r.image_settings.file_format='PNG'; r.filepath=f'./r-{op}-{vista}.png'; bpy.ops.render.render(write_still=True)
