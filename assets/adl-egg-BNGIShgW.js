import{G as E,Z as Ve,a as Xe,aq as be,ae as Se,ar as Pe,V as z,as as Ae,at as ye,au as je,av as Ye,C as Ne,aw as qe,a7 as Ke,ax as Je,ay as Ze,az as $e,aA as et,aB as tt,aC as st,aD as De,aE as at,am as it,S as ot,al as Le,aF as nt,D as Te,M as rt,h as Ee,Y as B,aG as lt,aH as ct,aI as ht,ac as Fe,I as ft,g as ut,W as dt,ah as Ie,z as ee,X as pt,aJ as gt,aK as mt,ao as Ge,ab as vt,y as _t,R as wt,aL as Mt}from"./three-CSG9zqyY.js";const Ct={name:"CopyShader",uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = opacity * texel;


		}`};class N{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error("THREE.Pass: .render() must be implemented in derived pass.")}dispose(){}}const xt=new Ve(-1,1,1,-1,0,1);class bt extends Xe{constructor(){super(),this.setAttribute("position",new be([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new be([0,2,0,0,2,0],2))}}const St=new bt;class ke{constructor(e){this._mesh=new E(St,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,xt)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}}class Oe extends N{constructor(e,t="tDiffuse"){super(),this.textureID=t,this.uniforms=null,this.material=null,e instanceof Se?(this.uniforms=e.uniforms,this.material=e):e&&(this.uniforms=Pe.clone(e.uniforms),this.material=new Se({name:e.name!==void 0?e.name:"unspecified",defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this._fsQuad=new ke(this.material)}render(e,t,n){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=n.texture),this._fsQuad.material=this.material,this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}}class Re extends N{constructor(e,t){super(),this.scene=e,this.camera=t,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,t,n){const a=e.getContext(),i=e.state;i.buffers.color.setMask(!1),i.buffers.depth.setMask(!1),i.buffers.color.setLocked(!0),i.buffers.depth.setLocked(!0);let f,r;this.inverse?(f=0,r=1):(f=1,r=0),i.buffers.stencil.setTest(!0),i.buffers.stencil.setOp(a.REPLACE,a.REPLACE,a.REPLACE),i.buffers.stencil.setFunc(a.ALWAYS,f,4294967295),i.buffers.stencil.setClear(r),i.buffers.stencil.setLocked(!0),e.setRenderTarget(n),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(t),this.clear&&e.clear(),e.render(this.scene,this.camera),i.buffers.color.setLocked(!1),i.buffers.depth.setLocked(!1),i.buffers.color.setMask(!0),i.buffers.depth.setMask(!0),i.buffers.stencil.setLocked(!1),i.buffers.stencil.setFunc(a.EQUAL,1,4294967295),i.buffers.stencil.setOp(a.KEEP,a.KEEP,a.KEEP),i.buffers.stencil.setLocked(!0)}}class Tt extends N{constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}}class Et{constructor(e,t){if(this.renderer=e,this._pixelRatio=e.getPixelRatio(),t===void 0){const n=e.getSize(new z);this._width=n.width,this._height=n.height,t=new Ae(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:ye}),t.texture.name="EffectComposer.rt1"}else this._width=t.width,this._height=t.height;this.renderTarget1=t,this.renderTarget2=t.clone(),this.renderTarget2.texture.name="EffectComposer.rt2",this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new Oe(Ct),this.copyPass.material.blending=je,this.timer=new Ye}swapBuffers(){const e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,t){this.passes.splice(t,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){const t=this.passes.indexOf(e);t!==-1&&this.passes.splice(t,1)}isLastEnabledPass(e){for(let t=e+1;t<this.passes.length;t++)if(this.passes[t].enabled)return!1;return!0}render(e){this.timer.update(),e===void 0&&(e=this.timer.getDelta());const t=this.renderer.getRenderTarget();let n=!1;for(let a=0,i=this.passes.length;a<i;a++){const f=this.passes[a];if(f.enabled!==!1){if(f.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(a),f.render(this.renderer,this.writeBuffer,this.readBuffer,e,n),f.needsSwap){if(n){const r=this.renderer.getContext(),c=this.renderer.state.buffers.stencil;c.setFunc(r.NOTEQUAL,1,4294967295),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),c.setFunc(r.EQUAL,1,4294967295)}this.swapBuffers()}Re!==void 0&&(f instanceof Re?n=!0:f instanceof Tt&&(n=!1))}}this.renderer.setRenderTarget(t)}reset(e){if(e===void 0){const t=this.renderer.getSize(new z);this._pixelRatio=this.renderer.getPixelRatio(),this._width=t.width,this._height=t.height,e=this.renderTarget1.clone(),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,t){this._width=e,this._height=t;const n=this._width*this._pixelRatio,a=this._height*this._pixelRatio;this.renderTarget1.setSize(n,a),this.renderTarget2.setSize(n,a);for(let i=0;i<this.passes.length;i++)this.passes[i].setSize(n,a)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}}class Rt extends N{constructor(e,t,n=null,a=null,i=null){super(),this.scene=e,this.camera=t,this.overrideMaterial=n,this.clearColor=a,this.clearAlpha=i,this.clear=!0,this.clearDepth=!1,this.needsSwap=!1,this.isRenderPass=!0,this._oldClearColor=new Ne}render(e,t,n){const a=e.autoClear;e.autoClear=!1;let i,f;this.overrideMaterial!==null&&(f=this.scene.overrideMaterial,this.scene.overrideMaterial=this.overrideMaterial),this.clearColor!==null&&(e.getClearColor(this._oldClearColor),e.setClearColor(this.clearColor,e.getClearAlpha())),this.clearAlpha!==null&&(i=e.getClearAlpha(),e.setClearAlpha(this.clearAlpha)),this.clearDepth==!0&&e.clearDepth(),e.setRenderTarget(this.renderToScreen?null:n),this.clear===!0&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),e.render(this.scene,this.camera),this.clearColor!==null&&e.setClearColor(this._oldClearColor),this.clearAlpha!==null&&e.setClearAlpha(i),this.overrideMaterial!==null&&(this.scene.overrideMaterial=f),e.autoClear=a}}const U={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
		precision highp float;

		uniform mat4 modelViewMatrix;
		uniform mat4 projectionMatrix;

		attribute vec3 position;
		attribute vec2 uv;

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		precision highp float;

		uniform sampler2D tDiffuse;

		#include <tonemapping_pars_fragment>
		#include <colorspace_pars_fragment>

		varying vec2 vUv;

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );

			// tone mapping

			#ifdef LINEAR_TONE_MAPPING

				gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );

			#elif defined( REINHARD_TONE_MAPPING )

				gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );

			#elif defined( CINEON_TONE_MAPPING )

				gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );

			#elif defined( ACES_FILMIC_TONE_MAPPING )

				gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );

			#elif defined( AGX_TONE_MAPPING )

				gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );

			#elif defined( NEUTRAL_TONE_MAPPING )

				gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );

			#elif defined( CUSTOM_TONE_MAPPING )

				gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );

			#endif

			// color space

			#ifdef SRGB_TRANSFER

				gl_FragColor = sRGBTransferOETF( gl_FragColor );

			#endif

		}`};class Pt extends N{constructor(){super(),this.isOutputPass=!0,this.uniforms=Pe.clone(U.uniforms),this.material=new qe({name:U.name,uniforms:this.uniforms,vertexShader:U.vertexShader,fragmentShader:U.fragmentShader}),this._fsQuad=new ke(this.material),this._outputColorSpace=null,this._toneMapping=null}render(e,t,n){this.uniforms.tDiffuse.value=n.texture,this.uniforms.toneMappingExposure.value=e.toneMappingExposure,(this._outputColorSpace!==e.outputColorSpace||this._toneMapping!==e.toneMapping)&&(this._outputColorSpace=e.outputColorSpace,this._toneMapping=e.toneMapping,this.material.defines={},Ke.getTransfer(this._outputColorSpace)===Je&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===Ze?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===$e?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===et?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===tt?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===st?this.material.defines.AGX_TONE_MAPPING="":this._toneMapping===De?this.material.defines.NEUTRAL_TONE_MAPPING="":this._toneMapping===at&&(this.material.defines.CUSTOM_TONE_MAPPING=""),this.material.needsUpdate=!0),this.renderToScreen===!0?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}}const At=["0.250,1.570 0.670,0.570 1.090,1.570 0.250,1.570","0.810,0.950 0.810,1.950","0.810,0.950 1.060,0.950 1.060,0.950 1.125,0.954 1.189,0.967 1.251,0.988 1.310,1.017 1.364,1.053 1.414,1.096 1.457,1.146 1.493,1.200 1.522,1.259 1.543,1.321 1.556,1.385 1.560,1.450 1.556,1.515 1.543,1.579 1.522,1.641 1.493,1.700 1.457,1.754 1.414,1.804 1.364,1.847 1.310,1.883 1.251,1.912 1.189,1.933 1.125,1.946 1.060,1.950 0.810,1.950","1.370,0.270 1.370,1.270 1.970,1.270","1.920,0.000 1.940,0.001 1.959,0.003 1.979,0.006 1.998,0.010 2.016,0.016 2.035,0.023 2.053,0.031 2.070,0.040 2.087,0.051 2.103,0.062 2.118,0.074 2.132,0.088 2.146,0.102 2.158,0.117 2.169,0.133 2.180,0.150 2.189,0.167 2.197,0.185 2.204,0.204 2.210,0.222 2.214,0.241 2.217,0.261 2.219,0.280 2.220,0.300 2.220,1.920 2.219,1.940 2.217,1.959 2.214,1.979 2.210,1.998 2.204,2.016 2.197,2.035 2.189,2.053 2.180,2.070 2.169,2.087 2.158,2.103 2.146,2.118 2.132,2.132 2.118,2.146 2.103,2.158 2.087,2.169 2.070,2.180 2.053,2.189 2.035,2.197 2.016,2.204 1.998,2.210 1.979,2.214 1.959,2.217 1.940,2.219 1.920,2.220 0.300,2.220 0.280,2.219 0.261,2.217 0.241,2.214 0.222,2.210 0.204,2.204 0.185,2.197 0.167,2.189 0.150,2.180 0.133,2.169 0.117,2.158 0.102,2.146 0.088,2.132 0.074,2.118 0.062,2.103 0.051,2.087 0.040,2.070 0.031,2.053 0.023,2.035 0.016,2.016 0.010,1.998 0.006,1.979 0.003,1.959 0.001,1.940 0.000,1.920 0.000,0.300 0.001,0.280 0.003,0.261 0.006,0.241 0.010,0.222 0.016,0.204 0.023,0.185 0.031,0.167 0.040,0.150 0.051,0.133 0.062,0.117 0.074,0.102 0.088,0.088 0.102,0.074 0.117,0.062 0.133,0.051 0.150,0.040 0.167,0.031 0.185,0.023 0.204,0.016 0.222,0.010 0.241,0.006 0.261,0.003 0.280,0.001 0.300,0.000 1.920,0.000"],yt=()=>At.map(l=>l.split(" ").map(e=>e.split(",").map(Number))),$=.055,y=1.11,Nt=.32;function Dt(l){const e=document.createElement("canvas").getContext("2d",{willReadFrequently:!0});if(!e)return[.05,.05,.05];e.fillStyle=l,e.fillRect(0,0,1,1);const[t,n,a]=e.getImageData(0,0,1,1).data;return[t/255,n/255,a/255]}function Lt(){const l=new Le,e=new E(new Fe(60,32,16),new ee({color:658188,side:gt}));l.add(e);const t=(n,a,i,f,r,c)=>{const u=new E(new Ie(n,a),new ee({color:new Ne(i,i,i),side:_t}));u.position.set(f,r,c),u.lookAt(0,0,0),l.add(u)};return t(24,12,2.4,-6,30,14),t(3,40,6,-30,4,-8),t(3,40,5,30,2,-12),t(60,1.4,4,0,9,-34),t(40,10,1.1,0,-12,34),l}function Ft(){const t=new Float32Array(128);let n=7;const a=()=>((n=n*16807%2147483647)-1)/2147483646;for(const[c,u]of[[1,.5],[3,.3],[9,.2]]){const m=Math.ceil(128/c),C=Array.from({length:m},a);for(let g=0;g<128;g++){const p=Math.floor(g/c),x=g%c/c;t[g]+=u*(C[p%m]*(1-x)+C[(p+1)%m]*x)}}const i=c=>{const u=document.createElement("canvas");u.width=8,u.height=128;const m=u.getContext("2d"),C=m.createImageData(8,128);for(let p=0;p<128;p++){const[x,D,L]=c(p);for(let T=0;T<8;T++)C.data.set([x,D,L,255],(p*8+T)*4)}m.putImageData(C,0,0);const g=new Ge(u);return g.wrapS=g.wrapT=wt,g.anisotropy=4,g},f=i(c=>{const u=Math.round(255*(.6+.3*t[c]));return[u,u,u]}),r=i(c=>{const u=(t[(c+1)%128]-t[(c+128-1)%128])*2,m=Math.hypot(u,1);return[128,Math.round(255*(.5-.5*u/m)),Math.round(255*(.5+.5/m))]});return r.colorSpace=mt,{rough:f,normal:r}}function It(){const l=document.createElement("canvas");l.width=l.height=128;const e=l.getContext("2d"),t=e.createRadialGradient(64,64,0,64,64,64);return t.addColorStop(0,"rgba(0,0,0,1)"),t.addColorStop(.45,"rgba(0,0,0,0.45)"),t.addColorStop(1,"rgba(0,0,0,0)"),e.fillStyle=t,e.fillRect(0,0,128,128),new Ge(l)}const Gt={uniforms:{tDiffuse:{value:null},amount:{value:0},seed:{value:0}},vertexShader:"varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",fragmentShader:`
    uniform sampler2D tDiffuse; uniform float amount; uniform float seed; varying vec2 vUv;
    float h(float n) { return fract(sin(n) * 43758.5453); }
    float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      if (amount <= 0.0) { gl_FragColor = c; return; }
      vec2 uv = vUv;
      float rows = 14.0 + floor(h(seed) * 40.0);
      float row = floor(uv.y * rows);
      float r = h(row * 1.31 + seed * 7.7);
      uv.x += step(0.78, r) * (h(row * 2.17 + seed) - 0.5) * 0.05 * amount;
      float band = step(0.93, h(floor(uv.y * 120.0) + seed * 3.3));
      uv.x += band * (h(seed * 5.1) - 0.5) * 0.02 * amount;
      float split = (0.0015 + 0.004 * h(seed * 3.1)) * amount;
      vec4 g = texture2D(tDiffuse, uv);
      // two ghosts pulled apart, tinted cool blue and violet only, behind the picture
      vec4 ga = texture2D(tDiffuse, uv + vec2(split, 0.0)) * vec4(0.45, 0.75, 1.0, 1.0);
      vec4 gb = texture2D(tDiffuse, uv - vec2(split, 0.0)) * vec4(0.7, 0.55, 1.0, 1.0);
      vec4 o = g + (1.0 - g.a) * 0.55 * (ga + gb * (1.0 - ga.a));
      o.rgb *= 1.0 - 0.18 * amount * (0.5 + 0.5 * sin(gl_FragCoord.y * 3.14159));
      o.rgb += (h2(gl_FragCoord.xy + seed * 91.0) - 0.5) * 0.08 * amount * o.a;
      gl_FragColor = o;
    }`};function Ot(l,e={}){const t=document.createElement("canvas"),n=t.getContext("webgl2",{antialias:!1,alpha:!0});if(!n)return!1;let a;try{a=new it({canvas:t,context:n,antialias:!1,alpha:!0})}catch{return!1}const i=matchMedia("(prefers-reduced-motion: reduce)").matches,f=matchMedia("(pointer: coarse)").matches;a.setPixelRatio(Math.min(devicePixelRatio,f?1.5:2)),a.toneMapping=De,a.toneMappingExposure=1,a.outputColorSpace=ot,a.setClearColor(0,0);const r=document.createElement("dialog");r.className="adl-egg",r.setAttribute("aria-label","ADL monogram"),r.setAttribute("data-lenis-prevent",""),r.tabIndex=-1,t.setAttribute("aria-hidden","true");const c=document.createElement("button");c.type="button",c.className="adl-egg-close",c.setAttribute("aria-label","Close"),c.innerHTML='<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg>',r.append(t,c),document.body.appendChild(r);const[u,m,C]=Dt(getComputedStyle(r).backgroundColor),g=.2126*u+.7152*m+.0722*C>.5,p=new Le,x=new nt(a),D=Lt(),L=x.fromScene(D,.03).texture;x.dispose(),D.traverse(s=>{s instanceof E&&(s.geometry.dispose(),s.material.dispose())}),p.environment=L;const T=new Te(16777215,2.2);T.position.set(-3,4,5);const te=new Te(16777215,2.6);te.position.set(3,1.5,-3),p.add(T,te);const{rough:se,normal:ae}=Ft(),H=new rt({color:13817306,metalness:1,roughness:.4,roughnessMap:se,normalMap:ae,normalScale:new z(.06,.06),clearcoat:1,clearcoatRoughness:.04,anisotropy:.5,anisotropyRotation:0,envMapIntensity:1.15}),Be=([s,o])=>new Ee(s-y,y-o,0),ie=[],F=[];for(const s of yt()){const o=s.map(Be).filter((d,_,Z)=>_===0||d.distanceToSquared(Z[_-1])>1e-8);let h=[o[0]];F.push(o[0]);for(let d=1;d<o.length;d++){h.push(o[d]);const _=o[d+1],Z=_&&o[d].clone().sub(o[d-1]).normalize().dot(_.clone().sub(o[d]).normalize())<Math.cos(B.degToRad(25));(!_||Z)&&(ie.push(h),F.push(o[d]),h=[o[d]])}}const oe=ie.map(s=>{const o=new lt;for(let h=1;h<s.length;h++)o.add(new ct(s[h-1],s[h]));return new ht(o,Math.max(8,(s.length-1)*6),$,40,!1)}),ne=new Fe($,40,24),R=H.clone();R.roughnessMap=null,R.normalMap=null,R.roughness=.22;const Q=new ft(ne,R,F.length),Ue=new ut;F.forEach((s,o)=>Q.setMatrixAt(o,Ue.makeTranslation(s)));const W=new dt;W.add(...oe.map(s=>new E(s,H)),Q),p.add(W);const re=It(),le=new Ie(3.4,1.1),ce=new ee({map:re,transparent:!0,depthWrite:!1,opacity:g?.22:.6,color:0}),V=new E(le,ce);V.rotation.x=-Math.PI/2,V.position.y=-y-.32,p.add(V);const he=new vt(new Ee,Math.hypot(y,y)+$),fe=new Ae(1,1,{type:ye,samples:4}),b=new Et(a,fe),w=new pt(30,1,.1,50),ue=new Pt,I=new Oe(Gt);b.addPass(new Rt(p,w)),b.addPass(ue),b.addPass(I);const de=()=>{const s=innerWidth,o=innerHeight;a.setSize(s,o,!1),b.setPixelRatio(a.getPixelRatio()),b.setSize(s,o),w.aspect=s/o;const h=B.degToRad(w.fov/2),d=he.radius*1.4/Math.sin(h)/Math.min(1,w.aspect),_=B.degToRad(7);w.position.set(0,Math.sin(_)*d,Math.cos(_)*d),w.lookAt(0,-.08,0),w.updateProjectionMatrix(),K()};let P=i?0:-.55,S=0,X=0,G=0,pe=0,A=!1,j=0,Y=0,q=0;const K=()=>{W.rotation.set(S+(i?0:Math.sin(pe*.5)*.06),P,0),b.render()},k=(s,o)=>s+Math.random()*(o-s);let M={from:0,len:520,strength:.85,opening:!0},ge=k(3500,7e3),me=-1;const ze=s=>{s>ge&&(M={from:s,len:k(120,320),strength:k(.35,.7),opening:!1},ge=s+M.len+k(4e3,9e3));const o=(s-M.from)/M.len;if(o<0||o>=1)return 0;const h=Math.floor((s-M.from)/50);h!==me&&(me=h,I.uniforms.seed.value=Math.random()*100);const d=Math.sin(h*12.9898+M.from)>-.3?1:.2;return M.strength*d*(M.opening?(1-o)**1.4:1)},ve=s=>{X=requestAnimationFrame(ve);const o=G?Math.min(.05,(s-G)/1e3):0;G=s,pe+=o,A||(P+=o*Nt);const h=ze(s-We);I.uniforms.amount.value=h,h>0!=(r.dataset.glitch==="1")&&(r.dataset.glitch=h>0?"1":"0"),K()},_e=()=>{i&&K()},we=new AbortController,v={signal:we.signal},Me=new Mt,He=s=>{const o=t.getBoundingClientRect();return Me.setFromCamera(new z((s.clientX-o.left)/o.width*2-1,-((s.clientY-o.top)/o.height)*2+1),w),Me.ray.intersectsSphere(he)};t.addEventListener("pointerdown",s=>{A=!0,j=0,Y=s.clientX,q=s.clientY,t.setPointerCapture(s.pointerId)},v),t.addEventListener("pointermove",s=>{if(!A)return;const o=s.clientX-Y,h=s.clientY-q;Y=s.clientX,q=s.clientY,j+=Math.abs(o)+Math.abs(h),P+=o*.008,S=B.clamp(S+h*.008,-1.2,1.2),_e()},v);const Ce=s=>{A&&(A=!1,G=0,s.type==="pointerup"&&j<6&&!He(s)&&O())};t.addEventListener("pointerup",Ce,v),t.addEventListener("pointercancel",Ce,v),r.addEventListener("keydown",s=>{if(s.key==="ArrowLeft")P-=.15;else if(s.key==="ArrowRight")P+=.15;else if(s.key==="ArrowUp")S=Math.max(-1.2,S-.15);else if(s.key==="ArrowDown")S=Math.min(1.2,S+.15);else return;s.preventDefault(),_e()},v),r.addEventListener("cancel",s=>{s.preventDefault(),O()},v),r.addEventListener("close",()=>O(),v),c.addEventListener("click",()=>O(),v),addEventListener("resize",de,v);const J=document.documentElement,Qe=J.style.overflow;J.style.overflow="hidden",e.lock?.();let xe=!1;function O(){if(!xe){xe=!0,cancelAnimationFrame(X),we.abort(),r.close(),r.remove();for(const s of oe)s.dispose();ne.dispose(),Q.dispose(),H.dispose(),R.dispose(),se.dispose(),ae.dispose(),le.dispose(),ce.dispose(),re.dispose(),L.dispose(),I.dispose(),ue.dispose(),b.dispose(),fe.dispose(),a.dispose(),a.forceContextLoss(),J.style.overflow=Qe,e.unlock?.(),l.focus({preventScroll:!0}),e.closed?.()}}r.showModal(),r.focus();const We=performance.now();return de(),i||(X=requestAnimationFrame(ve)),!0}export{Ot as openEgg};
