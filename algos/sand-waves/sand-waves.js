var re=(h,e,t)=>{if(!e.has(h))throw TypeError("Cannot "+t)};var s=(h,e,t)=>(re(h,e,"read from private field"),t?t.call(h):e.get(h)),p=(h,e,t)=>{if(e.has(h))throw TypeError("Cannot add the same private member more than once");e instanceof WeakSet?e.add(h):e.set(h,t)},u=(h,e,t,i)=>(re(h,e,"write to private field"),i?i.call(h,t):e.set(h,t),t);var P=(h,e,t)=>(re(h,e,"access private method"),t);var K=class extends Set{dispatch(e){for(let t of this)t(e)}};var M,C,k,B,j,oe,V,W=class extends K{constructor(){super();p(this,j);p(this,C,void 0);p(this,k,void 0);p(this,B,void 0);p(this,V,()=>{u(this,B,requestAnimationFrame(s(this,V))),u(this,C,window.performance.now()),this.deltaTime=s(this,C)-s(this,k),this.smoothDeltatime+=(this.deltaTime-this.smoothDeltatime)*.05,this.timeScale=this.deltaTime/s(W,M),this.smoothTimeScale=this.smoothDeltatime/s(W,M),u(this,k,s(this,C)),this.dispatch()});P(this,j,oe).call(this),document.addEventListener("visibilitychange",()=>{P(this,j,oe).call(this)})}add(e){return this.size||(P(this,j,oe).call(this),s(this,V).call(this)),super.add(e)}delete(e){let t=super.delete(e);return this.size||cancelAnimationFrame(s(this,B)),t}clear(){cancelAnimationFrame(s(this,B)),super.clear()}},ne=W;M=new WeakMap,C=new WeakMap,k=new WeakMap,B=new WeakMap,j=new WeakSet,oe=function(){u(this,C,u(this,k,window.performance.now())),this.deltaTime=s(W,M),this.smoothDeltatime=this.deltaTime,this.timeScale=1,this.smoothTimeScale=this.timeScale},V=new WeakMap,p(ne,M,1e3/60);var N=new ne;var ae=1,ce=2,he=4,fe=8,I,R,_,T,E,de=class extends HTMLElement{constructor(){super();p(this,_);p(this,I,void 0);p(this,R,()=>console.log("DamdomTickerElement.callback needs to be set"));new IntersectionObserver(t=>{let i=!1;for(let r of t)r.isIntersecting&&(i=!0);i?u(this,_,s(this,_,T)&~ce,E):u(this,_,s(this,_,T)|ce,E)}).observe(this),document.addEventListener("visibilitychange",()=>{document.hidden?u(this,_,s(this,_,T)|he,E):u(this,_,s(this,_,T)&~he,E)})}connectedCallback(){u(this,_,s(this,_,T)&~fe,E),document.hidden&&u(this,_,s(this,_,T)|he,E),s(this,_,T)&ae||s(this,R).call(this)}disconnectedCallback(){u(this,_,s(this,_,T)|fe,E)}play(){u(this,_,s(this,_,T)&~ae,E)}pause(){u(this,_,s(this,_,T)|ae,E)}get paused(){return!!s(this,_,T)}set callback(e){N.delete(s(this,R)),u(this,R,e),s(this,I)||N.add(s(this,R))}};I=new WeakMap,R=new WeakMap,_=new WeakSet,T=function(){return s(this,I)},E=function(e){s(this,I)!==e&&(u(this,I,e),s(this,I)?N.delete(s(this,R)):N.add(s(this,R)))};var le=de;var Q=class{constructor({width:e=1,height:t=1,columns:i=1,rows:r=1,positions:a=!0,normals:l=!0,uvs:n=!0,indices:v=!0}={}){let o=i+1,c=r+1;a&&(this.positions=new Float32Array((i+1)*(r+1)*3)),l&&(this.normals=new Float32Array((i+1)*(r+1)*3)),n&&(this.uvs=new Float32Array((i+1)*(r+1)*2));for(let d=0;d<c;d++){let f=1-d/r,m=d/r*t-t*.5;for(let b=0;b<o;b++){let S=b/i,A=d*o+b;a&&(this.positions[A*3]=S*e-e*.5,this.positions[A*3+1]=m),l&&(this.normals[A*3+2]=1),n&&(this.uvs[A*2]=S,this.uvs[A*2+1]=1-f)}}if(v){let d=i*r*6;d<2**8?this.indices=new Uint8Array(d):d<2**16?this.indices=new Uint16Array(d):this.indices=new Uint32Array(d);for(let f=0;f<r;f++)for(let m=0;m<i;m++){let b=m+o*f,S=m+o*(f+1),A=m+1+o*(f+1),O=m+1+o*f,L=f*i+m;this.indices[L*6]=b,this.indices[L*6+1]=O,this.indices[L*6+2]=S,this.indices[L*6+3]=S,this.indices[L*6+4]=O,this.indices[L*6+5]=A}}}};var J=class{constructor({gl:e,geometry:t=void 0,program:i=void 0}){this.gl=e;let r=e.getExtension("OES_vertex_array_object");r&&(this.gl.createVertexArray=r.createVertexArrayOES.bind(r),this.gl.bindVertexArray=r.bindVertexArrayOES.bind(r)),this._vertexArray=this.gl.createVertexArray(),t&&i&&this.add({geometry:t,program:i})}add({geometry:e=void 0,program:t=void 0}={}){this.bind(),t.attributes.set(e.attributes),e.indices&&e.indices.buffer.bind(),this.unbind()}bind(){this.gl.bindVertexArray(this._vertexArray)}unbind(){this.gl.bindVertexArray(null)}};var F=class{constructor({gl:e,data:t=void 0,width:i=void 0,height:r=void 0,target:a=e.TEXTURE_2D,level:l=0,internalFormat:n=e.RGBA8||e.RGBA,format:v=e.RGBA,type:o=e.UNSIGNED_BYTE,autoGenerateMipmap:c=!0,minFilter:d=c?e.LINEAR_MIPMAP_LINEAR:e.LINEAR,magFilter:f=e.LINEAR,wrapS:m=e.CLAMP_TO_EDGE,wrapT:b=e.CLAMP_TO_EDGE,flipY:S=!1}){this.gl=e,this._texture=this.gl.createTexture(),this._width=i,this._height=r,this._dataWidth=void 0,this._dataHeight=void 0,this._target=a,this._unit=0,this.autoGenerateMipmap=c,this.level=l,this.internalFormat=n,this.format=v,this.type=o,this.minFilter=d,this.magFilter=f,this.wrapS=m,this.wrapT=b,this.flipY=S,this.data=t}generateMipmap(){this.bind(),this.gl.generateMipmap(this._target),this.unbind()}set data(e){this._data=e,this._data&&this._data.length===void 0&&(this._dataWidth=this._data.width||this._data.videoWidth,this._dataHeight=this._data.height||this._data.videoHeight),this.bind(),this.gl.pixelStorei(this.gl.UNPACK_FLIP_Y_WEBGL,this.flipY),this.gl instanceof WebGLRenderingContext&&this._data&&this._data.length===void 0?this.gl.texImage2D(this._target,this.level,this.internalFormat,this.format,this.type,this._data):this.gl.texImage2D(this._target,this.level,this.internalFormat,this.width,this.height,0,this.format,this.type,this._data||null),this.autoGenerateMipmap&&this.gl.generateMipmap(this._target),this.unbind()}get data(){return this._data}set width(e){this._width=e,this.data=this.data}get width(){return this._width||this._dataWidth}set height(e){this._height=e,this.data=this.data}get height(){return this._height||this._dataHeight}set minFilter(e){this._minFilter!==e&&(this._minFilter=e,this.bind(),this.gl.texParameteri(this._target,this.gl.TEXTURE_MIN_FILTER,this._minFilter),this.unbind())}get minFilter(){return this._minFilter}set magFilter(e){this._magFilter!==e&&(this._magFilter=e,this.bind(),this.gl.texParameteri(this._target,this.gl.TEXTURE_MAG_FILTER,this._magFilter),this.unbind())}get magFilter(){return this._magFilter}set wrapS(e){this._wrapS!==e&&(this._wrapS=e,this.bind(),this.gl.texParameteri(this._target,this.gl.TEXTURE_WRAP_S,this._wrapS),this.unbind())}get wrapS(){return this._wrapS}set wrapT(e){this._wrapT!==e&&(this._wrapT=e,this.bind(),this.gl.texParameteri(this._target,this.gl.TEXTURE_WRAP_T,this._wrapT),this.unbind())}get wrapT(){return this._wrapT}set flipY(e){this._flipY!==e&&(this._flipY=e,this.bind(),this.gl.pixelStorei(this.gl.UNPACK_FLIP_Y_WEBGL,this._flipY),this.unbind())}get flipY(){return this._flipY}bind({unit:e=0}={}){this._unit=e,this.gl.activeTexture(this.gl.TEXTURE0+e),this.gl.bindTexture(this._target,this._texture)}unbind({unit:e=this._unit}={}){this.gl.activeTexture(this.gl.TEXTURE0+e),this.gl.bindTexture(this._target,null)}clone(){return new F(this)}};var Z=class{constructor({gl:e,geometry:t=void 0,program:i=void 0}){this.gl=e,this._vertexArrays=new Map,this._boundTextures=new Set,this.geometry=t,this.program=i}get program(){return this._program}set program(e){this._program=e;let t=this._vertexArrays.get(this.geometry);t.get(this._program)||t.set(this._program,new J({gl:this.gl,geometry:this.geometry,program:this.program}))}get geometry(){return this._geometry}set geometry(e){this._geometry=e,this._vertexArrays.has(this.geometry)||this._vertexArrays.set(this.geometry,new Map)}get vertexArray(){return this._vertexArrays.get(this.geometry).get(this.program)}bind(){this.program.use(),this.vertexArray.bind();for(let[e,t]of this.program.uniformTypes)if(t.startsWith("sampler")){let i=this.program.uniforms.get(e);i instanceof F&&(i.bind({unit:this.program.textureUnits.get(e)}),this._boundTextures.add(i))}}draw({mode:e=this.gl.TRIANGLES,bind:t=!1,uniforms:i={},instanceCount:r=void 0,...a}={}){this.program.use();for(let[l,n]of Object.entries(i))this.program.uniforms.set(l,n);t&&this.bind(),this.geometry.draw({mode:e,instanceCount:r,...a}),t&&this.unbind()}unbind(){this.vertexArray.unbind();for(let e of this._boundTextures)e.unbind(),this._boundTextures.delete(e)}};var H=class{constructor({gl:e,data:t=null,target:i=e.ARRAY_BUFFER,usage:r=e.STATIC_DRAW}){this.gl=e,this.target=i,this.usage=r,this._buffer=this.gl.createBuffer(),t&&(this.data=t)}set data(e){this._data=e,this.bind(),this.gl.bufferData(this.target,this._data,this.usage),this.unbind()}get data(){return this._data}bind({target:e=this.target,index:t=void 0,offset:i=0,size:r=void 0}={}){t===void 0?this.gl.bindBuffer(e,this._buffer):r===void 0?this.gl.bindBufferBase(e,t,this._buffer):this.gl.bindBufferRange(e,t,this._buffer,i,r)}unbind({target:e=this.target,index:t=void 0,offset:i=0,size:r=void 0}={}){t===void 0?this.gl.bindBuffer(e,null):r===void 0?this.gl.bindBufferBase(e,t,null):this.gl.bindBufferRange(e,t,null,i,r)}};var Ae=new Map([[WebGLRenderingContext.BYTE,Int8Array],[WebGLRenderingContext.UNSIGNED_BYTE,Uint8Array],[WebGLRenderingContext.SHORT,Int16Array],[WebGLRenderingContext.UNSIGNED_SHORT,Uint16Array],[WebGLRenderingContext.INT,Int32Array],[WebGLRenderingContext.UNSIGNED_INT,Uint32Array],[WebGLRenderingContext.FLOAT,Float32Array]]),Te=new Map([[Int8Array,WebGLRenderingContext.BYTE],[Uint8Array,WebGLRenderingContext.UNSIGNED_BYTE],[Int16Array,WebGLRenderingContext.SHORT],[Uint16Array,WebGLRenderingContext.UNSIGNED_SHORT],[Int32Array,WebGLRenderingContext.INT],[Uint32Array,WebGLRenderingContext.UNSIGNED_INT],[Float32Array,WebGLRenderingContext.FLOAT],[Float64Array,WebGLRenderingContext.FLOAT]]),U=class{constructor({gl:e,data:t=null,target:i=e.ARRAY_BUFFER,size:r=1,componentType:a=Te.get(t==null?void 0:t.constructor),byteOffset:l=0,normalized:n=!1,byteStride:v=0,count:o=(t==null?void 0:t.length)/r||1,divisor:c=0}){this.gl=e,this.data=t,this.size=r,this.componentType=a,this.byteOffset=l,this.normalized=n,this.byteStride=v,this.count=o,this.divisor=c,this._buffer=t instanceof H?t:new H({gl:e,data:t,target:i})}get buffer(){return this._buffer}get typedArray(){return new(Ae.get(this.componentType))(this.buffer.data,this.byteOffset,this.count*this.size)}};var ee=class{constructor({gl:e,positions:t=null,normals:i=null,uvs:r=null,attributes:a={},indices:l=null}){this.gl=e,this.indices=null,this.gl.getExtension("OES_element_index_uint"),this._drawElementsInstanced=()=>{},this._drawArraysInstanced=()=>{};let n=this.gl.getExtension("ANGLE_instanced_arrays");n?(this._drawElementsInstanced=n.drawElementsInstancedANGLE.bind(n),this._drawArraysInstanced=n.drawArraysInstancedANGLE.bind(n)):this.gl.drawElementsInstanced&&(this._drawElementsInstanced=this.gl.drawElementsInstanced.bind(this.gl),this._drawArraysInstanced=this.gl.drawArraysInstanced.bind(this.gl)),this.attributes=new Map(a instanceof Map?a:Object.entries(a)),t&&this.attributes.set("position",new U({gl:e,data:t,size:3})),i&&this.attributes.set("normal",new U({gl:e,data:i,size:3})),r&&this.attributes.set("uv",new U({gl:e,data:r,size:2}));for(let[v,o]of this.attributes)o instanceof U||this.attributes.set(v,new U(Object.assign({gl:e},o)));l&&(this.indices=new U({gl:this.gl,target:this.gl.ELEMENT_ARRAY_BUFFER,...l.length!==void 0?{data:l}:l}))}draw({mode:e=this.gl.TRIANGLES,elements:t=!!this.indices,count:i=t?this.indices.count:this.attributes.get("position").count,offset:r=this.indices?this.indices.byteOffset:0,type:a=t?this.indices.componentType:null,first:l=0,instanceCount:n=void 0}={}){t?n!==void 0?this._drawElementsInstanced(e,i,a,r,n):this.gl.drawElements(e,i,a,r):n!==void 0?this._drawArraysInstanced(e,l,i,n):this.gl.drawArrays(e,l,i)}};var y=class{static addChunks(e="void main() {}",t){for(let[i,r]of t)switch(i){case"start":e=e.replace(/^(#version .*?\n(\s*precision highp float;\s)?)?([\s\S]*)/,`$1
${r}
$3`);break;case"end":e=e.replace(/(}\s*$)/,`
${r}
$1`);break;case"main":e=e.replace(/(\bvoid\b +\bmain\b[\s\S]*?{\s*)/,`$1
${r}
`);break;default:e=e.replace(i,r)}return e}constructor({vertex:e=`#version 300 es
      void main() {
        gl_Position = vec4(0., 0., 0., 1.);
      }
    `,fragment:t=`#version 300 es
      precision highp float;

      out vec4 fragColor;

      void main() {
        fragColor = vec4(1.);
      }
    `,vertexChunks:i=[],fragmentChunks:r=[],uniforms:a={},dataTypeConctructors:l={Vector2:class extends Float32Array{constructor(){super(2)}},Vector3:class extends Float32Array{constructor(){super(3)}},Vector4:class extends Float32Array{constructor(){super(4)}},Matrix3:class extends Float32Array{constructor(){super([1,0,0,0,1,0,0,0,1])}},Matrix4:class extends Float32Array{constructor(){super([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])}},Texture:class{},TextureCube:class{}}}={}){this.uniforms=a,this.uniformTypes=new Map,this._dataTypeConctructors=l,this._vertex=y.addChunks(e,i),this._fragment=y.addChunks(t,r),this._parseUniforms()}get vertex(){return this._vertex}set vertex(e){this._vertex=e,this._parseUniforms()}get fragment(){return this._fragment}set fragment(e){this._fragment=e,this._parseUniforms()}_createUniform({uniforms:e,name:t,type:i,arrayLength:r,structures:a}){if(r){for(let o=0;o<r;o++)this._createUniform({uniforms:e,name:`${t}[${o}]`,type:i,arrayLength:null,structures:a});return}let l=a==null?void 0:a.get(i);if(l){for(let o of Object.keys(l))this._createUniform({uniforms:e,name:`${t}.${o}`,type:l[o].type,arrayLength:l[o].arrayLength,structures:a});return}let n,v;if(/bool/.test(i))isNaN(r)?n=!1:n=new Array(r).fill(!1);else if(/float|double/.test(i))isNaN(r)?n=0:n=new Array(r).fill(0);else if(/int|uint/.test(i))isNaN(r)?n=0:n=new Array(r).fill(0);else if(/sampler2D/.test(i))isNaN(r)?n=new this._dataTypeConctructors.Texture:n=new Array(r).fill(void 0).map(o=>new this._dataTypeConctructors.Texture);else if(/samplerCube/.test(i))isNaN(r)?n=new this._dataTypeConctructors.TextureCube:n=new Array(r).fill(void 0).map(o=>new this._dataTypeConctructors.TextureCube);else if(v=/(.?)vec(\d)/.exec(i)){let o=v[2];isNaN(r)?n=new this._dataTypeConctructors[`Vector${o}`]:n=new Array(r).fill(void 0).map(c=>new this._dataTypeConctructors[`Vector${o}`])}else if(v=/mat(\d)/.exec(i)){let o=v[1];isNaN(r)?n=new this._dataTypeConctructors[`Matrix${o}`]:n=new Array(r).fill(void 0).map(c=>new this._dataTypeConctructors[`Matrix${o}`])}else n=void 0;return this.uniformTypes.set(t,i),e[t]=n,n}_parseUniforms(){let e={};this.uniformTypes.clear();for(let t of[this.vertex,this.fragment]){let i=new Map,r=/struct\s*(.*)\s*{\s*([\s\S]*?)}/g,a=/^\s*(?:highp|mediump|lowp)?\s*(.[^ ]+) (.[^ ;[\]]+)\[? *(\d+)? *\]?/gm;for(let[,n,v]of t.matchAll(r)){let o={};for(let[,c,d,f]of v.matchAll(a)){let m=parseInt(f);o[d]={type:c,...m?{arrayLength:m}:{}}}i.set(n,o)}let l=/^\s*uniform (?:highp|mediump|lowp)? *(.[^ ]+) (.[^ ;[\]]+)\[? *(\d+)? *\]?/gm;for(let[,n,v,o]of t.matchAll(l))this._createUniform({uniforms:e,name:v,type:n,arrayLength:parseInt(o),structures:i})}for(let[t,i]of Object.entries(e))t in this.uniforms||(this.uniforms[t]=i);for(let t of Object.keys(this.uniforms))t in e||delete this.uniforms[t]}};var z=class{constructor({gl:e,shader:t=new y,transformFeedbackVaryings:i=void 0}){this.gl=e,this._webGL1=this.gl.getParameter(this.gl.VERSION).startsWith("WebGL 1.0"),this._shader=t instanceof y?t:new y(t),this._program=e.createProgram(),this._attachedShaders=new Map,this._textureUnits=new Map,this._vertexAttribDivisor=()=>{};let r=this.gl.getExtension("ANGLE_instanced_arrays");r?this._vertexAttribDivisor=r.vertexAttribDivisorANGLE.bind(r):this.gl.vertexAttribDivisor&&(this._vertexAttribDivisor=this.gl.vertexAttribDivisor.bind(this.gl));let a=this;class l extends Map{set(c,{buffer:d=void 0,location:f=a._attributesLocations.get(c),size:m=1,componentType:b=e.FLOAT,normalized:S=!1,byteStride:A=0,byteOffset:O=0,divisor:L=0}={}){if(c instanceof Map){for(let[we,ye]of c)this.set(we,ye);return}d.bind(),f===void 0&&(f=e.getAttribLocation(a._program,c),a._attributesLocations.set(c,f)),f!==-1&&(e.enableVertexAttribArray(f),a._webGL1||b===e.FLOAT||b===e.HALF_FLOAT?(b===e.UNSIGNED_INT&&(b=e.FLOAT),e.vertexAttribPointer(f,m,b,S,A,O)):e.vertexAttribIPointer(f,m,b,A,O),a._vertexAttribDivisor(f,L)),d.unbind(),super.set(c,{buffer:d,size:m,componentType:b,normalized:S,byteStride:A,byteOffset:O})}}let n=(o,c)=>{if(c===void 0)return;let d=a.uniformTypes.get(o);if(c instanceof Object&&!d){for(let m of[...Object.keys(c),...Object.keys(Object.getPrototypeOf(c))])n(c[0]!==void 0?`${o}[${m}]`:`${o}.${m}`,c[m]);return}a._shader.uniforms[o]=c;let f=a._uniformLocations.get(o);f===void 0&&(f=e.getUniformLocation(a._program,o),a._uniformLocations.set(o,f)),f!==null&&(d==="float"||d==="bool"?e.uniform1f(f,c):d==="vec2"?e.uniform2fv(f,c):d==="vec3"?e.uniform3fv(f,c):d==="vec4"?e.uniform4fv(f,c):d==="int"?e.uniform1i(f,c):d==="ivec2"?e.uniform2iv(f,c):d==="ivec3"?e.uniform3iv(f,c):d==="ivec4"?e.uniform4iv(f,c):d==="uint"?e.uniform1ui(f,c):d==="uvec2"?e.uniform2uiv(f,c):d==="uvec3"?e.uniform3uiv(f,c):d==="uvec4"?e.uniform4uiv(f,c):d==="mat3"?e.uniformMatrix3fv(f,!1,c):d==="mat4"?e.uniformMatrix4fv(f,!1,c):d.startsWith("sampler")&&e.uniform1i(f,a._textureUnits.get(o)))};class v extends Map{set(c,d){return n(c,d),super.set(c,d)}}i&&this.gl.transformFeedbackVaryings(this._program,i,e.INTERLEAVED_ATTRIBS),this.attributes=new l,this.uniforms=new v,this._updateShader(this.gl.VERTEX_SHADER,this._shader.vertex),this._updateShader(this.gl.FRAGMENT_SHADER,this._shader.fragment)}set vertexShader(e){this._shader.vertex=e,this._updateShader(this.gl.VERTEX_SHADER,this._shader.vertex)}get vertexShader(){return this._shader.vertex}set fragmentShader(e){this._shader.fragment=e,this._updateShader(this.gl.FRAGMENT_SHADER,this._shader.fragment)}get fragmentShader(){return this._shader.fragment}get uniformTypes(){return this._shader.uniformTypes}get textureUnits(){return this._textureUnits}use(){this.gl.useProgram(this._program)}_updateShader(e,t){if(!t)return;if(this._webGL1)if(t=t.replace(/#version.*?\n/g,""),t=t.replace(/\btexture\b/g,"texture2D"),t=t.replace(/\buvec(.)\b/g,"vec$1"),t=t.replace(/\bflat\b/g,""),e===this.gl.VERTEX_SHADER)t=t.replace(/(^\s*)\bin\b/gm,"$1attribute"),t=t.replace(/(^\s*)\bout\b/gm,"$1varying");else{t=t.replace(/(^\s*)\bin\b/gm,"$1varying");let l=/out vec4 (.*?);/.exec(t);if(l){let n=l[1];t=t.replace(/out.*?;/,""),t=t.replace(new RegExp(`\\b${n}\\b`,"g"),"gl_FragColor")}}let i=this.gl.createShader(e);this.gl.shaderSource(i,t),this.gl.compileShader(i);let r=this.gl.getShaderInfoLog(i);if(this.gl.getShaderParameter(i,this.gl.COMPILE_STATUS))r&&console.warn(r);else{let l=/ERROR: 0:(\d+):/.exec(r);if(l){let n=parseFloat(l[1]),v=t.split(`
`),o=e===this.gl.VERTEX_SHADER?"Vertex Shader":"Fragment Shader";throw console.groupCollapsed(`${o} source`),console.warn(t),console.groupEnd(),new Error(`${o}: ${r}
at: ${v[n-1].replace(/^\s*/,"")}`)}else throw new Error(r)}let a=this._attachedShaders.get(e);if(a&&(this.gl.detachShader(this._program,a),this.gl.deleteShader(a)),this.gl.attachShader(this._program,i),this.gl.deleteShader(i),this._attachedShaders.set(e,i),this._attachedShaders.size===2){this.gl.linkProgram(this._program);let l=this.gl.getProgramInfoLog(this._program);if(this.gl.getProgramParameter(this._program,this.gl.LINK_STATUS))l&&console.warn(l);else throw new Error(l);this._attributesLocations=new Map,this._uniformLocations=new Map,this.use(),this.uniforms.clear(),this._textureUnits.clear();let n=0;for(let[v,o]of Object.entries(this._shader.uniforms))this.uniformTypes.get(v).startsWith("sampler")&&(this._textureUnits.set(v,n),n++),this.uniforms.set(v,o)}}};var te=class extends Z{constructor({gl:e,width:t=void 0,height:i=void 0,columns:r=void 0,rows:a=void 0,normals:l=!1,uvs:n=!1,attributes:v=void 0,program:o=new z({gl:e,shader:new y({vertexChunks:[["start",`
            in vec3 position;
          `],["end",`
            gl_Position = vec4(position, 1.);
          `]]})})}){super({gl:e,geometry:new ee(Object.assign({gl:e,attributes:v},new Q({width:t,height:i,columns:r,rows:a,normals:l,uvs:n}))),program:o})}};var ue=({hashFunctionName:h="hash2"}={})=>`float gradientNoise2D(in vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);

  vec2 u = f * f * (3.0 - 2.0 * f);

  return mix(mix(dot(${h}(i + vec2(0.0, 0.0)) * 2. - 1., f - vec2(0.0, 0.0)), dot(${h}(i + vec2(1.0, 0.0)) * 2. - 1., f - vec2(1.0, 0.0)), u.x), mix(dot(${h}(i + vec2(0.0, 1.0)) * 2. - 1., f - vec2(0.0, 1.0)), dot(${h}(i + vec2(1.0, 1.0)) * 2. - 1., f - vec2(1.0, 1.0)), u.x), u.y);
}
`;var ve=({noUInt:h=!1}={})=>`float hash1(float n) {
  return fract(sin(n) * 43758.5453123);
}

float hash1(vec2 n) {
  return fract(sin(dot(n.xy, vec2(12.9898, 78.233))) * 43758.5453);
}

float hash1(vec3 n) {
  return hash1(vec2(hash1(n.xy), n.z));
}

float hash1(vec4 n) {
  return hash1(vec2(hash1(n.xyz), n.w));
}
`+(h?"":`
float hash1(uint n) {
  // integer hash copied from Hugo Elias
  n = (n << 13U) ^ n;
  n = n * (n * n * 15731U + 789221U) + 1376312589U;
  return float(n & uvec3(0x7fffffffU)) / float(0x7fffffff);
}

float hash1(uvec2 x) {
  uvec2 q = 1103515245U * ((x >> 1U) ^ (x.yx));
  uint n = 1103515245U * ((q.x) ^ (q.y >> 3U));
  return float(n) * (1.0 / float(0xffffffffU));
}
`),ge=({noUInt:h=!1}={})=>`vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453123);
}
`+(h?"":`
vec2 hash2(uint n) {
  // integer hash copied from Hugo Elias
  n = (n << 13U) ^ n;
  n = n * (n * n * 15731U + 789221U) + 1376312589U;
  uvec3 k = n * uvec3(n, n * 16807U, n * 48271U);
  return (vec3(k & uvec3(0x7fffffffU)) / float(0x7fffffff)).xy;
}

vec2 hash2(uvec2 x) {
  x = ((x >> 8U) ^ x.yx) * 1103515245U;
  x = ((x >> 8U) ^ x.yx) * 1103515245U;
  x = ((x >> 8U) ^ x.yx) * 1103515245U;

  return vec2(x) * (1.0 / float(0xffffffffU));
}
`);function me(h,e){return(h%e+e)%e}function w(h){return me(Math.sin(h)*43758.5453123,1)}var pe=()=>`
    vec3 hslToRGB(vec3 c) {
      vec3 rgb = clamp( abs(mod(c.x*6.0+vec3(0.0,4.0,2.0),6.0)-3.0)-1.0, 0.0, 1.0 );
      return c.z + c.y * (rgb-0.5)*(1.0-abs(2.0*c.z-1.0));
    }
  `;var xe=20,x,$,g,Y,q,X,be,ie=class{constructor({canvas:e}){p(this,X);p(this,x,void 0);p(this,$,void 0);p(this,g,void 0);p(this,Y,0);p(this,q,Math.random());u(this,$,e);let t={alpha:!1,antialias:!0};/\bforcewebgl1\b/.test(window.location.search)||u(this,x,s(this,$).getContext("webgl2",t)),s(this,x)||u(this,x,s(this,$).getContext("webgl",t)||s(this,$).getContext("experimental-webgl",t)),s(this,x).clearColor(0,0,0,1),u(this,g,new te({gl:s(this,x),width:2,height:2,program:new z({gl:s(this,x),shader:new y({uniforms:{rotation:0,time:0,depthScale:.03,waveNumber:3,blur:.01,centerFocus:.8,noiseSpeed:.6,noiseIntensity:.2,noiseScale:9.5,waveOffset:.42,waveDisturbance:.15,waveSpeed:.02,wavePeriod:.2,waveDisturbancePeriod:.12,gradientStretch:.2},vertex:`#version 300 es
in vec3 position;
out vec2 vPosition;
void main() {
  vPosition = position.xy;
  gl_Position = vec4(position, 1.);
}
`,fragment:`#version 300 es
precision highp float;

#define PI 3.141592653589793

uniform float time;
uniform float seed;
uniform vec2 resolution;
uniform float depthScale;
uniform float rotation;
uniform float gradientStretch;
uniform int waveNumber;
uniform float wavePeriod;
uniform float waveDisturbance;
uniform float waveDisturbancePeriod;
uniform float centerFocus;
uniform float blur;
uniform float waveOffset;
uniform float waveSpeed;
uniform float noiseSpeed;
uniform float noiseIntensity;
uniform float noiseScale;

in vec2 vPosition;

out vec4 fragColor;

${ve({noUInt:!0})}
${ge({noUInt:!0})}
${ue()}
${pe()}

float wave(vec2 position, float waveLength) {
  position.x += cos(position.y * 1. / (waveDisturbancePeriod + .01)) * .1 * waveDisturbance;
  float waveNumber = 1. / waveLength;
  float depth = 1. - pow((cos(position.x * waveNumber + PI) * .5 + .5), .6);
  return depth;
}

float computeDepth(vec2 position) {
  float depth = 0.;

  float aspectRatio = max(resolution.x / resolution.y,  resolution.y / resolution.x);

  float centerDepth = smoothstep(0., 1., 1. - length(position) / aspectRatio / 1.41421356237);

  float noise = gradientNoise2D(seed * 100. + position * noiseScale + vec2(time * .1 * noiseSpeed * noiseScale, 0.));
  position += noise * noiseIntensity * centerDepth;

  position.x += time * waveSpeed * .1;

  // for (int index = 0; index < ${xe}; index++) {
  //   if(index > waveNumber) break;
  //   float indexOffset = float(index + 1);
  //   // position.y += (hash1(indexOffset * seed * 3.) * 2. - 1.) * waveOffset;
  //   float waveLength = (.1 + .1 * hash1(indexOffset + seed * 30.)) * (.01 + wavePeriod);
  //   position.x += hash1(indexOffset) * (1. / waveLength) - time * waveSpeed * .1;
  //   depth += wave(position, waveLength);
  // }

  depth += wave(position, 1.5);
  depth += wave(position, .75);
  depth += wave(position, .0375);
  depth += wave(position, .035);
  // position += noise * .1 * centerDepth;
  depth += wave(position, .03);
  // depth += wave(position, .01875) * .5;

  depth *= centerDepth;
  // depth += centerDepth * 10.;

  return depth;
}

vec4 bumpFromDepth(vec2 position, vec2 resolution, float scale) {
  vec2 step = 1. / resolution;

  float depth = computeDepth(position);

  vec2 dxy = depth - vec2(
    computeDepth(position + vec2(step.x, 0.)),
    computeDepth(position + vec2(0., step.y))
  );

  return vec4(depth, normalize(vec3(dxy * scale / step, 1.)));
}

void main() {
  vec2 position = vPosition;
  position.x *= resolution.x / resolution.y;
  // position.y *= min(1., resolution.y / resolution.x);

  float s = sin(rotation);
  float c = cos(rotation);
  mat2 m = mat2(c, -s, s, c);
  position = m * position;

  vec4 bump = bumpFromDepth(position, vec2(1. + 255. * (1. - pow(blur, .2))), depthScale * .05);
  vec3 normal = bump.yzw;

  // normal.x += position.y / max(resolution.x / resolution.y, resolution.y / resolution.x);

  float light = dot(normal, vec3(1., 0., 0.));
  // light = light * .5 + .5;
  light += (m * vPosition).y;

  // vec3 hsl = vec3(hash1(seed) + light * 0.1, .8, .5);
  vec3 hsl1 = vec3(hash1(seed) + hash1(seed * 20.) * .5, .8, .5 + light * .25);
  vec3 hsl2 = vec3(hash1(seed) - hash1(seed * 20.) * .5, .8, .5 + light * .25);
  vec3 color = mix(hslToRGB(hsl1), hslToRGB(hsl2), light * .5 + .5);
  // vec3 hsl = vec3(hash1(seed) + light * 0.1, .8, .5 + (hash1(seed * 14.) * 2. - 1.) * .25);
  // vec3 color = hslToRGB(hsl);

  fragColor = vec4(color, 1.);
  // fragColor = vec4(vec3(bump.x), 1.);
}
`})})})),P(this,X,be).call(this);for(let[i,r]of[["depthScale"],["rotation",{max:Math.PI*2}],["waveNumber"],["blur"],["wavePeriod"],["waveDisturbance"],["waveDisturbancePeriod"],["waveOffset"],["waveSpeed"],["noiseSpeed"],["noiseIntensity"],["noiseScale"]])window.dispatchEvent(new CustomEvent("damo:sketches",{detail:{id:"sketch-waves2d:seed",label:i,value:s(this,g).program.uniforms.get(i),onchange:a=>{s(this,g).bind(),s(this,g).program.uniforms.set(i,a.target.value)},...r}}))}get seed(){return s(this,q)}set seed(e){u(this,q,e),P(this,X,be).call(this)}resize(e,t){s(this,g).bind(),s(this,g).program.uniforms.set("resolution",[s(this,x).drawingBufferWidth,s(this,x).drawingBufferHeight]),this.update()}update(){s(this,x).viewport(0,0,s(this,x).drawingBufferWidth,s(this,x).drawingBufferHeight),s(this,x).clear(s(this,x).COLOR_BUFFER_BIT|s(this,x).DEPTH_BUFFER_BIT),u(this,Y,s(this,Y)+N.deltaTime*.001),s(this,g).draw({bind:!0,uniforms:{time:s(this,Y)}})}};x=new WeakMap,$=new WeakMap,g=new WeakMap,Y=new WeakMap,q=new WeakMap,X=new WeakSet,be=function(){let e=this.seed;s(this,g).bind(),s(this,g).program.uniforms.set("seed",e++),s(this,g).program.uniforms.set("depthScale",w(e++)*.1+.05),s(this,g).program.uniforms.set("rotation",w(e++)*Math.PI*2),s(this,g).program.uniforms.set("waveNumber",1+Math.floor(w(e++)*xe)),s(this,g).program.uniforms.set("blur",w(e++)*.1),s(this,g).program.uniforms.set("noiseSpeed",w(e++)),s(this,g).program.uniforms.set("wavePeriod",w(e++)*.2+.2),s(this,g).program.uniforms.set("waveDisturbance",w(e++)),s(this,g).program.uniforms.set("waveDisturbancePeriod",.1+w(e++)*.2),s(this,g).program.uniforms.set("waveOffset",w(e++)*.1),s(this,g).program.uniforms.set("waveSpeed",w(e++)*.1),s(this,g).program.uniforms.set("noiseSpeed",w(e++)),s(this,g).program.uniforms.set("noiseIntensity",w(e++)),s(this,g).program.uniforms.set("noiseScale",w(e++)*4)};var D,G,se,_e;window.customElements.define("sketch-waves2d",(_e=class extends le{constructor(){super();p(this,D,void 0);p(this,G,void 0);p(this,se,()=>{s(this,G).update()});this.callback=s(this,se),this.attachShadow({mode:"open"}).innerHTML=`
      <style>
        :host {
          display: block;
          position: relative;
          contain: content;
          width: 300px;
          height: 150px;
        }
        
        canvas {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
        }
      </style>
      <canvas></canvas>
    `,u(this,D,this.shadowRoot.querySelector("canvas")),u(this,G,new ie({canvas:s(this,D)})),new ResizeObserver(e=>{let t=e[0].contentRect.width,i=e[0].contentRect.height;s(this,D).width=t*window.devicePixelRatio,s(this,D).height=i*window.devicePixelRatio,s(this,G).resize(t,i)}).observe(s(this,D)),window.dispatchEvent(new CustomEvent("damo:sketches",{detail:{id:"sketch-waves2d:seed",object:this,key:"seed",saveToSessionStorage:!0}})),window.dispatchEvent(new CustomEvent("damo:sketches",{detail:{tagName:"button",textContent:"Randomize seed",onclick:()=>{this.seed=Math.random()}}}))}get seed(){return s(this,G).seed}set seed(h){s(this,G).seed=h}},D=new WeakMap,G=new WeakMap,se=new WeakMap,_e));
