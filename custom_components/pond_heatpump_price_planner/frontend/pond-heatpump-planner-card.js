var ve=globalThis,ke=ve.ShadowRoot&&(ve.ShadyCSS===void 0||ve.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,Ie=Symbol(),bt=new WeakMap,ie=class{constructor(e,o,n){if(this._$cssResult$=!0,n!==Ie)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=o}get styleSheet(){let e=this.o,o=this.t;if(ke&&e===void 0){let n=o!==void 0&&o.length===1;n&&(e=bt.get(o)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),n&&bt.set(o,e))}return e}toString(){return this.cssText}},xt=t=>new ie(typeof t=="string"?t:t+"",void 0,Ie),L=(t,...e)=>{let o=t.length===1?t[0]:e.reduce((n,r,i)=>n+(s=>{if(s._$cssResult$===!0)return s.cssText;if(typeof s=="number")return s;throw Error("Value passed to 'css' function must be a 'css' function result: "+s+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(r)+t[i+1],t[0]);return new ie(o,t,Ie)},_t=(t,e)=>{if(ke)t.adoptedStyleSheets=e.map(o=>o instanceof CSSStyleSheet?o:o.styleSheet);else for(let o of e){let n=document.createElement("style"),r=ve.litNonce;r!==void 0&&n.setAttribute("nonce",r),n.textContent=o.cssText,t.appendChild(n)}},Be=ke?t=>t:t=>t instanceof CSSStyleSheet?(e=>{let o="";for(let n of e.cssRules)o+=n.cssText;return xt(o)})(t):t;var{is:Tn,defineProperty:Pn,getOwnPropertyDescriptor:Hn,getOwnPropertyNames:Rn,getOwnPropertySymbols:On,getPrototypeOf:Ln}=Object,Me=globalThis,yt=Me.trustedTypes,Nn=yt?yt.emptyScript:"",zn=Me.reactiveElementPolyfillSupport,se=(t,e)=>t,De={toAttribute(t,e){switch(e){case Boolean:t=t?Nn:null;break;case Object:case Array:t=t==null?t:JSON.stringify(t)}return t},fromAttribute(t,e){let o=t;switch(e){case Boolean:o=t!==null;break;case Number:o=t===null?null:Number(t);break;case Object:case Array:try{o=JSON.parse(t)}catch{o=null}}return o}},$t=(t,e)=>!Tn(t,e),wt={attribute:!0,type:String,converter:De,reflect:!1,useDefault:!1,hasChanged:$t};Symbol.metadata??=Symbol("metadata"),Me.litPropertyMetadata??=new WeakMap;var I=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,o=wt){if(o.state&&(o.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((o=Object.create(o)).wrapped=!0),this.elementProperties.set(e,o),!o.noAccessor){let n=Symbol(),r=this.getPropertyDescriptor(e,n,o);r!==void 0&&Pn(this.prototype,e,r)}}static getPropertyDescriptor(e,o,n){let{get:r,set:i}=Hn(this.prototype,e)??{get(){return this[o]},set(s){this[o]=s}};return{get:r,set(s){let l=r?.call(this);i?.call(this,s),this.requestUpdate(e,l,n)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??wt}static _$Ei(){if(this.hasOwnProperty(se("elementProperties")))return;let e=Ln(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(se("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(se("properties"))){let o=this.properties,n=[...Rn(o),...On(o)];for(let r of n)this.createProperty(r,o[r])}let e=this[Symbol.metadata];if(e!==null){let o=litPropertyMetadata.get(e);if(o!==void 0)for(let[n,r]of o)this.elementProperties.set(n,r)}this._$Eh=new Map;for(let[o,n]of this.elementProperties){let r=this._$Eu(o,n);r!==void 0&&this._$Eh.set(r,o)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let o=[];if(Array.isArray(e)){let n=new Set(e.flat(1/0).reverse());for(let r of n)o.unshift(Be(r))}else e!==void 0&&o.push(Be(e));return o}static _$Eu(e,o){let n=o.attribute;return n===!1?void 0:typeof n=="string"?n:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,o=this.constructor.elementProperties;for(let n of o.keys())this.hasOwnProperty(n)&&(e.set(n,this[n]),delete this[n]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return _t(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,o,n){this._$AK(e,n)}_$ET(e,o){let n=this.constructor.elementProperties.get(e),r=this.constructor._$Eu(e,n);if(r!==void 0&&n.reflect===!0){let i=(n.converter?.toAttribute!==void 0?n.converter:De).toAttribute(o,n.type);this._$Em=e,i==null?this.removeAttribute(r):this.setAttribute(r,i),this._$Em=null}}_$AK(e,o){let n=this.constructor,r=n._$Eh.get(e);if(r!==void 0&&this._$Em!==r){let i=n.getPropertyOptions(r),s=typeof i.converter=="function"?{fromAttribute:i.converter}:i.converter?.fromAttribute!==void 0?i.converter:De;this._$Em=r;let l=s.fromAttribute(o,i.type);this[r]=l??this._$Ej?.get(r)??l,this._$Em=null}}requestUpdate(e,o,n,r=!1,i){if(e!==void 0){let s=this.constructor;if(r===!1&&(i=this[e]),n??=s.getPropertyOptions(e),!((n.hasChanged??$t)(i,o)||n.useDefault&&n.reflect&&i===this._$Ej?.get(e)&&!this.hasAttribute(s._$Eu(e,n))))return;this.C(e,o,n)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,o,{useDefault:n,reflect:r,wrapped:i},s){n&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,s??o??this[e]),i!==!0||s!==void 0)||(this._$AL.has(e)||(this.hasUpdated||n||(o=void 0),this._$AL.set(e,o)),r===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(o){Promise.reject(o)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[r,i]of this._$Ep)this[r]=i;this._$Ep=void 0}let n=this.constructor.elementProperties;if(n.size>0)for(let[r,i]of n){let{wrapped:s}=i,l=this[r];s!==!0||this._$AL.has(r)||l===void 0||this.C(r,void 0,i,l)}}let e=!1,o=this._$AL;try{e=this.shouldUpdate(o),e?(this.willUpdate(o),this._$EO?.forEach(n=>n.hostUpdate?.()),this.update(o)):this._$EM()}catch(n){throw e=!1,this._$EM(),n}e&&this._$AE(o)}willUpdate(e){}_$AE(e){this._$EO?.forEach(o=>o.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(o=>this._$ET(o,this[o])),this._$EM()}updated(e){}firstUpdated(e){}};I.elementStyles=[],I.shadowRootOptions={mode:"open"},I[se("elementProperties")]=new Map,I[se("finalized")]=new Map,zn?.({ReactiveElement:I}),(Me.reactiveElementVersions??=[]).push("2.1.2");var Ge=globalThis,vt=t=>t,Ae=Ge.trustedTypes,kt=Ae?Ae.createPolicy("lit-html",{createHTML:t=>t}):void 0,Tt="$lit$",V=`lit$${Math.random().toFixed(9).slice(2)}$`,Pt="?"+V,Un=`<${Pt}>`,G=document,le=()=>G.createComment(""),ce=t=>t===null||typeof t!="object"&&typeof t!="function",Qe=Array.isArray,In=t=>Qe(t)||typeof t?.[Symbol.iterator]=="function",je=`[ 	
\f\r]`,ae=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Mt=/-->/g,At=/>/g,q=RegExp(`>|${je}(?:([^\\s"'>=/]+)(${je}*=${je}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),Et=/'/g,St=/"/g,Ht=/^(?:script|style|textarea|title)$/i,Ze=t=>(e,...o)=>({_$litType$:t,strings:e,values:o}),_=Ze(1),b=Ze(2),_o=Ze(3),Q=Symbol.for("lit-noChange"),m=Symbol.for("lit-nothing"),Ct=new WeakMap,K=G.createTreeWalker(G,129);function Rt(t,e){if(!Qe(t)||!t.hasOwnProperty("raw"))throw Error("invalid template strings array");return kt!==void 0?kt.createHTML(e):e}var Bn=(t,e)=>{let o=t.length-1,n=[],r,i=e===2?"<svg>":e===3?"<math>":"",s=ae;for(let l=0;l<o;l++){let a=t[l],h,g,p=-1,c=0;for(;c<a.length&&(s.lastIndex=c,g=s.exec(a),g!==null);)c=s.lastIndex,s===ae?g[1]==="!--"?s=Mt:g[1]!==void 0?s=At:g[2]!==void 0?(Ht.test(g[2])&&(r=RegExp("</"+g[2],"g")),s=q):g[3]!==void 0&&(s=q):s===q?g[0]===">"?(s=r??ae,p=-1):g[1]===void 0?p=-2:(p=s.lastIndex-g[2].length,h=g[1],s=g[3]===void 0?q:g[3]==='"'?St:Et):s===St||s===Et?s=q:s===Mt||s===At?s=ae:(s=q,r=void 0);let d=s===q&&t[l+1].startsWith("/>")?" ":"";i+=s===ae?a+Un:p>=0?(n.push(h),a.slice(0,p)+Tt+a.slice(p)+V+d):a+V+(p===-2?l:d)}return[Rt(t,i+(t[o]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),n]},pe=class t{constructor({strings:e,_$litType$:o},n){let r;this.parts=[];let i=0,s=0,l=e.length-1,a=this.parts,[h,g]=Bn(e,o);if(this.el=t.createElement(h,n),K.currentNode=this.el.content,o===2||o===3){let p=this.el.content.firstChild;p.replaceWith(...p.childNodes)}for(;(r=K.nextNode())!==null&&a.length<l;){if(r.nodeType===1){if(r.hasAttributes())for(let p of r.getAttributeNames())if(p.endsWith(Tt)){let c=g[s++],d=r.getAttribute(p).split(V),A=/([.?@])?(.*)/.exec(c);a.push({type:1,index:i,name:A[2],strings:d,ctor:A[1]==="."?Fe:A[1]==="?"?We:A[1]==="@"?qe:Y}),r.removeAttribute(p)}else p.startsWith(V)&&(a.push({type:6,index:i}),r.removeAttribute(p));if(Ht.test(r.tagName)){let p=r.textContent.split(V),c=p.length-1;if(c>0){r.textContent=Ae?Ae.emptyScript:"";for(let d=0;d<c;d++)r.append(p[d],le()),K.nextNode(),a.push({type:2,index:++i});r.append(p[c],le())}}}else if(r.nodeType===8)if(r.data===Pt)a.push({type:2,index:i});else{let p=-1;for(;(p=r.data.indexOf(V,p+1))!==-1;)a.push({type:7,index:i}),p+=V.length-1}i++}}static createElement(e,o){let n=G.createElement("template");return n.innerHTML=e,n}};function X(t,e,o=t,n){if(e===Q)return e;let r=n!==void 0?o._$Co?.[n]:o._$Cl,i=ce(e)?void 0:e._$litDirective$;return r?.constructor!==i&&(r?._$AO?.(!1),i===void 0?r=void 0:(r=new i(t),r._$AT(t,o,n)),n!==void 0?(o._$Co??=[])[n]=r:o._$Cl=r),r!==void 0&&(e=X(t,r._$AS(t,e.values),r,n)),e}var Ve=class{constructor(e,o){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=o}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:o},parts:n}=this._$AD,r=(e?.creationScope??G).importNode(o,!0);K.currentNode=r;let i=K.nextNode(),s=0,l=0,a=n[0];for(;a!==void 0;){if(s===a.index){let h;a.type===2?h=new ue(i,i.nextSibling,this,e):a.type===1?h=new a.ctor(i,a.name,a.strings,this,e):a.type===6&&(h=new Ke(i,this,e)),this._$AV.push(h),a=n[++l]}s!==a?.index&&(i=K.nextNode(),s++)}return K.currentNode=G,r}p(e){let o=0;for(let n of this._$AV)n!==void 0&&(n.strings!==void 0?(n._$AI(e,n,o),o+=n.strings.length-2):n._$AI(e[o])),o++}},ue=class t{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,o,n,r){this.type=2,this._$AH=m,this._$AN=void 0,this._$AA=e,this._$AB=o,this._$AM=n,this.options=r,this._$Cv=r?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,o=this._$AM;return o!==void 0&&e?.nodeType===11&&(e=o.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,o=this){e=X(this,e,o),ce(e)?e===m||e==null||e===""?(this._$AH!==m&&this._$AR(),this._$AH=m):e!==this._$AH&&e!==Q&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):In(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==m&&ce(this._$AH)?this._$AA.nextSibling.data=e:this.T(G.createTextNode(e)),this._$AH=e}$(e){let{values:o,_$litType$:n}=e,r=typeof n=="number"?this._$AC(e):(n.el===void 0&&(n.el=pe.createElement(Rt(n.h,n.h[0]),this.options)),n);if(this._$AH?._$AD===r)this._$AH.p(o);else{let i=new Ve(r,this),s=i.u(this.options);i.p(o),this.T(s),this._$AH=i}}_$AC(e){let o=Ct.get(e.strings);return o===void 0&&Ct.set(e.strings,o=new pe(e)),o}k(e){Qe(this._$AH)||(this._$AH=[],this._$AR());let o=this._$AH,n,r=0;for(let i of e)r===o.length?o.push(n=new t(this.O(le()),this.O(le()),this,this.options)):n=o[r],n._$AI(i),r++;r<o.length&&(this._$AR(n&&n._$AB.nextSibling,r),o.length=r)}_$AR(e=this._$AA.nextSibling,o){for(this._$AP?.(!1,!0,o);e!==this._$AB;){let n=vt(e).nextSibling;vt(e).remove(),e=n}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},Y=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,o,n,r,i){this.type=1,this._$AH=m,this._$AN=void 0,this.element=e,this.name=o,this._$AM=r,this.options=i,n.length>2||n[0]!==""||n[1]!==""?(this._$AH=Array(n.length-1).fill(new String),this.strings=n):this._$AH=m}_$AI(e,o=this,n,r){let i=this.strings,s=!1;if(i===void 0)e=X(this,e,o,0),s=!ce(e)||e!==this._$AH&&e!==Q,s&&(this._$AH=e);else{let l=e,a,h;for(e=i[0],a=0;a<i.length-1;a++)h=X(this,l[n+a],o,a),h===Q&&(h=this._$AH[a]),s||=!ce(h)||h!==this._$AH[a],h===m?e=m:e!==m&&(e+=(h??"")+i[a+1]),this._$AH[a]=h}s&&!r&&this.j(e)}j(e){e===m?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},Fe=class extends Y{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===m?void 0:e}},We=class extends Y{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==m)}},qe=class extends Y{constructor(e,o,n,r,i){super(e,o,n,r,i),this.type=5}_$AI(e,o=this){if((e=X(this,e,o,0)??m)===Q)return;let n=this._$AH,r=e===m&&n!==m||e.capture!==n.capture||e.once!==n.once||e.passive!==n.passive,i=e!==m&&(n===m||r);r&&this.element.removeEventListener(this.name,this,n),i&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},Ke=class{constructor(e,o,n){this.element=e,this.type=6,this._$AN=void 0,this._$AM=o,this.options=n}get _$AU(){return this._$AM._$AU}_$AI(e){X(this,e)}};var Dn=Ge.litHtmlPolyfillSupport;Dn?.(pe,ue),(Ge.litHtmlVersions??=[]).push("3.3.3");var Ot=(t,e,o)=>{let n=o?.renderBefore??e,r=n._$litPart$;if(r===void 0){let i=o?.renderBefore??null;n._$litPart$=r=new ue(e.insertBefore(le(),i),i,void 0,o??{})}return r._$AI(t),r};var Xe=globalThis,H=class extends I{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let o=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=Ot(o,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return Q}};H._$litElement$=!0,H.finalized=!0,Xe.litElementHydrateSupport?.({LitElement:H});var jn=Xe.litElementPolyfillSupport;jn?.({LitElement:H});(Xe.litElementVersions??=[]).push("4.2.2");var de="pond_heatpump_price_planner",he=["heat_pump","thermostat","plan","figures","switches","model"],Lt=["water_in","water_out","air_in","air_out","power","liquid","gas","fan","flow","compressor","pump_speed","pump_power","pump_fault"],Nt=["auto","en","nl"];function zt(t){let e=new Set;for(let o of Object.values(t.entities??{}))o.platform===de&&o.device_id&&e.add(o.device_id);return[...e].sort((o,n)=>o.localeCompare(n))}function Ee(t,e){let o={};if(!e)return o;for(let n of Object.values(t.entities??{}))n.platform===de&&n.device_id===e&&n.translation_key&&(o[n.translation_key]=n.entity_id);return o}function k(t){let e=typeof t=="number"?t:Number.parseFloat(String(t));return Number.isFinite(e)?e:null}function w(t,e,o){return new Intl.NumberFormat(o,{minimumFractionDigits:e,maximumFractionDigits:e,useGrouping:!1}).format(t)}function J(t,e,o="en"){return t===null?null:w(t,e,o)}function me(t,e="en"){return t===null?null:Math.abs(t)>=1e3?`${w(t/1e3,2,e)} kW`:`${Math.round(t)} W`}function ee(t,e="en"){return t===null?null:`${w(t,1,e)} \xB0C`}function B(t,e,o=0,n="en"){return t===null?null:e?`${w(t,o,n)} ${e}`:w(t,o,n)}function F(t,e){return new Date(t).toLocaleTimeString(e,{hour:"2-digit",minute:"2-digit",hourCycle:"h23"})}function ge(t,e="en"){if(!t)return null;let o=new Date(t);return Number.isNaN(o.getTime())?null:F(o.getTime(),e)}function Ye(t,e=180,o=180,n=118){return{cx:e,cy:o,r:n,lo:t-3,hi:t+3}}function te(t,e){return 135+270*Math.min(Math.max((e-t.lo)/(t.hi-t.lo),0),1)}function z(t,e,o=t.r){let n=e*Math.PI/180;return[t.cx+o*Math.cos(n),t.cy+o*Math.sin(n)]}function Se(t,e,o,n=t.r){let[r,i]=z(t,e,n),[s,l]=z(t,o,n),a=o-e>180?1:0;return`M${r.toFixed(1)} ${i.toFixed(1)} A${n} ${n} 0 ${a} 1 ${s.toFixed(1)} ${l.toFixed(1)}`}function Ut(t,e,o,n){if(t.length<2)return null;let r=t.map(c=>c.temp),i=Math.min(...r,e-o),s=Math.max(...r,e+o);if(s-i<.5){let c=(s+i)/2;i=c-.25,s=c+.25}let l=t[0].t,a=t[t.length-1].t,h=c=>n.x+(c-l)/(a-l)*n.w,g=c=>n.y+(s-c)/(s-i)*n.h;return{line:t.map((c,d)=>`${d?"L":"M"}${h(c.t).toFixed(1)} ${g(c.temp).toFixed(1)}`).join(" "),bandTop:g(e+o),bandBottom:g(e-o),target:g(e),lo:i,hi:s}}function It(t,e,o,n,r,i){let s=Math.atan2(o-t.cy,e-t.cx)*180/Math.PI;s<90&&(s+=360);let l=Math.min(Math.max((s-135)/270,0),1),a=t.lo+l*(t.hi-t.lo);return Ce(a,n,r,i)}function Ce(t,e,o,n){let r=Math.round(t/e)*e;return Number(Math.min(Math.max(r,o),n).toFixed(2))}var Fn=1e3,Dt=.1,jt=1,Je=.05,Vt={x:116,y:212,w:128,h:38},Z=class extends H{constructor(){super(...arguments);this.language="en";this._target=null;this._band=null;this._timers={};this._dragging=!1;this.onDown=o=>{this._dragging=!0,o.currentTarget.setPointerCapture?.(o.pointerId),this.setTarget(this.pointerTemp(o))};this.onMove=o=>{this._dragging&&this.setTarget(this.pointerTemp(o))};this.onUp=()=>{this._dragging=!1}}get target(){return this._target??this.model.target}get band(){return this._band??this.model.band}emit(o,n){clearTimeout(this._timers[o]),this._timers[o]=setTimeout(()=>{this.dispatchEvent(new CustomEvent(o,{detail:{value:n},bubbles:!0,composed:!0})),o==="set-target"?this._target=null:this._band=null},Fn)}setTarget(o){let n=this.model;this._target=Ce(o,n.step,n.min,n.max),this.emit("set-target",this._target)}setBand(o){this._band=Ce(o,Je,Dt,jt),this.emit("set-band",this._band)}pointerTemp(o){let r=o.currentTarget.closest("svg").getBoundingClientRect(),i=(o.clientX-r.left)/r.width*360,s=(o.clientY-r.top)/r.height*360;return It(Ye(this.model.target),i,s,this.model.step,this.model.min,this.model.max)}onKey(o,n){let r=o.key==="ArrowUp"||o.key==="ArrowRight"?1:o.key==="ArrowDown"||o.key==="ArrowLeft"?-1:0;r&&(o.preventDefault(),n==="target"?this.setTarget(this.target+r*this.model.step):this.setBand(this.band+r*Je))}onSlider(o){this.setBand(Number(o.target.value))}disconnectedCallback(){super.disconnectedCallback(),Object.values(this._timers).forEach(o=>clearTimeout(o))}render(){let o=this.model,n=this.t,r=this.target,i=this.band,s=Ye(o.target),l=[];for(let $=Math.ceil(s.lo);$<=Math.floor(s.hi);$++){let T=te(s,$),[O,N]=z(s,T,s.r+11),[W,D]=z(s,T,s.r+17),[x,u]=z(s,T,s.r+30);l.push(b`<line x1=${O} y1=${N} x2=${W} y2=${D} class="tick"/>
        <text x=${x} y=${u+4} class="tick-label" text-anchor="middle">${$}</text>`)}let[a,h]=z(s,te(s,r)),g=b``;if(o.pond!==null){let $=te(s,o.pond),T=z(s,$,s.r-12),O=z(s,$-4,s.r-26),N=z(s,$+4,s.r-26);g=b`<polygon class="pond-marker" points="${T.join(",")} ${O.join(",")} ${N.join(",")}"/>`}let p=[o.heating===null?null:n(o.heating?"heating":"idle"),o.mode?n(o.mode):null,o.position?n(o.position):null].filter(Boolean),c=Ut(o.history,r,i,Vt),d=Vt,A=c?b`<g class="spark" role="img" aria-label=${n("history_24h")}>
          <rect x=${d.x} y=${Math.max(c.bandTop,d.y)} width=${d.w}
            height=${Math.max(Math.min(c.bandBottom,d.y+d.h)-Math.max(c.bandTop,d.y),0)} class="spark-band"/>
          <line x1=${d.x} x2=${d.x+d.w} y1=${c.target} y2=${c.target} class="spark-target"/>
          <path d=${c.line} class="spark-line"/>
          <text x=${d.x} y=${d.y+d.h+11} class="spark-label">−24 h</text>
          <text x=${d.x+d.w} y=${d.y+d.h+11} class="spark-label" text-anchor="end">${n("now")}</text>
          <text x=${d.x-4} y=${d.y+4} class="spark-label" text-anchor="end">${w(c.hi,1,this.language)}</text>
          <text x=${d.x-4} y=${d.y+d.h} class="spark-label" text-anchor="end">${w(c.lo,1,this.language)}</text>
        </g>`:b``;return _`
      <div class="wrap">
        <svg viewBox="0 0 360 330" class="gauge">
          <path d=${Se(s,135,405)} class="ring"/>
          <path d=${Se(s,te(s,r-i),te(s,r+i))} class="band"/>
          ${l}
          ${g}
          <circle cx=${a} cy=${h} r="12" class="handle" tabindex="0" role="slider"
            aria-label=${n("target")} aria-valuemin=${o.min} aria-valuemax=${o.max} aria-valuenow=${r}
            @pointerdown=${this.onDown} @pointermove=${this.onMove} @pointerup=${this.onUp}
            @keydown=${$=>this.onKey($,"target")}/>
          <path d=${Se(s,135,405)} class="hit"
            @pointerdown=${this.onDown} @pointermove=${this.onMove} @pointerup=${this.onUp}/>
          <text x="180" y="140" class="caption" text-anchor="middle">${n("pond")}</text>
          <text x="180" y="178" class="pond" text-anchor="middle">${o.pond===null?"\u2013":`${w(o.pond,1,this.language)} \xB0C`}</text>
          <text x="180" y="200" class="status ${o.position??""}" text-anchor="middle">${p.join(" \xB7 ")}</text>
          ${A}
        </svg>
        <div class="stepper" style="--window:${3}">
          <span class="caption">${n("target")}</span>
          <button @click=${()=>this.setTarget(r-o.step)} aria-label="−">−</button>
          <span class="number">${w(r,1,this.language)} °C</span>
          <button @click=${()=>this.setTarget(r+o.step)} aria-label="+">+</button>
        </div>
        ${o.bandEntity===null?m:_`
          <div class="band-slider">
            <span class="caption">${n("band")}</span>
            <span class="number">± ${w(i,2,this.language)} °C</span>
            <input type="range" min=${Dt} max=${jt} step=${Je} .value=${String(i)}
              aria-label=${n("band")} @input=${this.onSlider} @keydown=${$=>this.onKey($,"band")}/>
          </div>`}
      </div>`}};Z.properties={model:{attribute:!1},t:{attribute:!1},language:{},_target:{state:!0},_band:{state:!0}},Z.styles=L`
    .wrap { display: grid; grid-template-columns: 1fr auto; grid-template-areas: "gauge band" "step band"; align-items: center; gap: 0 12px; }
    .gauge { grid-area: gauge; width: 100%; max-width: 340px; height: auto; justify-self: center; touch-action: none; }
    .ring { fill: none; stroke: var(--divider-color, #e0e0e0); stroke-width: 18; stroke-linecap: round; }
    .band { fill: none; stroke: var(--success-color, #66bb6a); stroke-width: 18; }
    .hit { fill: none; stroke: transparent; stroke-width: 40; cursor: pointer; }
    .tick { stroke: var(--secondary-text-color); stroke-width: 1.5; }
    .tick-label { font-size: 11px; fill: var(--secondary-text-color); }
    .handle { fill: var(--card-background-color, #fff); stroke: var(--primary-color, #1e88e5); stroke-width: 4; cursor: grab; }
    .handle:focus-visible { outline: none; stroke-width: 6; }
    .pond-marker { fill: var(--phpc-pond-color, #1e88e5); }
    .caption { font-size: 12px; fill: var(--secondary-text-color); color: var(--secondary-text-color); }
    .pond { font-size: 34px; font-weight: 700; fill: var(--phpc-pond-color, #1e88e5); }
    .spark-line { fill: none; stroke: var(--phpc-pond-color, #1e88e5); stroke-width: 1.5; }
    .spark-band { fill: var(--success-color, #66bb6a); opacity: 0.15; }
    .spark-target { stroke: var(--primary-text-color); stroke-dasharray: 3 3; opacity: 0.5; }
    .spark-label { font-size: 8px; fill: var(--secondary-text-color); }
    .status { font-size: 12px; fill: var(--success-color, #43a047); }
    .status.above_band { fill: var(--warning-color, #ef6c00); }
    .status.below_band { fill: var(--info-color, #1e88e5); }
    .stepper { grid-area: step; display: flex; align-items: center; justify-content: center; gap: 10px; }
    .stepper .caption { margin-right: 4px; }
    .number { font-size: 16px; font-weight: 600; color: var(--primary-text-color); min-width: 72px; text-align: center; }
    button { width: 32px; height: 32px; border-radius: 50%; border: none; background: var(--secondary-background-color, #eceff1); color: var(--primary-text-color); font-size: 18px; cursor: pointer; }
    .band-slider { grid-area: band; display: flex; flex-direction: column; align-items: center; gap: 6px; }
    .band-slider input { writing-mode: vertical-lr; direction: rtl; height: 180px; accent-color: var(--success-color, #43a047); }
  `;var Ft=`M-98 394 q20 -7 40 0 ${"t40 0 ".repeat(19)}V458 H-98 Z`,Wt=`M-98 400 q20 5 40 0 ${"t40 0 ".repeat(19)}V458 H-98 Z`;function S(t,e,o,n="label",r="start",i=""){return o===null?m:b`<text x=${t} y=${e} class=${n} text-anchor=${r} style=${i}>${o}</text>`}function Wn(){return b`
    <path d="M60 380 H580 V450 Q580 460 570 460 H70 Q60 460 60 450 Z" class="tub"/>
    <clipPath id="phpc-tub"><path d="M61 381 H579 V450 Q579 459 570 459 H70 Q61 459 61 450 Z"/></clipPath>
    <g clip-path="url(#phpc-tub)">
      <path class="wave" d=${Ft}/><path class="wave2" d=${Wt}/>
      ${qn()}
    </g>`}function qn(){return b`
    <g class="koi" transform="translate(150 436) scale(0.2)">
      <path class="koi-body" d="M0 0 C 14 -52 110 -66 200 -26 L 262 -52 L 246 0 L 262 52 L 200 26 C 110 66 14 52 0 0 Z"/>
      <path class="koi-patch" d="M70 -46 C 100 -52 140 -44 160 -30 C 140 -10 100 -10 76 -22 Z"/>
      <path class="koi-patch" d="M150 24 C 170 20 190 22 200 26 C 186 40 164 42 150 24 Z"/>
      <path class="koi-fin" d="M96 -54 C 120 -78 160 -74 180 -36 C 150 -46 124 -52 96 -54 Z"/>
      <circle cx="38" cy="-14" r="7" fill="#111"/>
    </g>`}function Kn(){return b`
    <rect x="60" y="380" width="520" height="80" class="tub"/>
    <clipPath id="phpc-tub"><rect x="61" y="381" width="518" height="78"/></clipPath>
    <g clip-path="url(#phpc-tub)">
      <path class="wave" d=${Ft}/><path class="wave2" d=${Wt}/>
    </g>
    <g class="ring" transform="translate(190 394)">
      <ellipse rx="20" ry="8" class="ring-band"/><ellipse rx="20" ry="8" class="ring-stripes"/>
    </g>
    <path d="M52 376 H588" class="tiles"/>
    <g class="ladder">
      <path d="M490 440 V372 Q490 362 500 362"/><path d="M504 440 V372 Q504 362 514 362"/>
      <path d="M490 392 H504 M490 408 H504 M490 424 H504"/>
    </g>`}function qt(t,e){let o=n=>n?"on":"";return b`
  <svg viewBox="0 0 640 480" role="img" aria-label=${e("heat_pump")} class="illustration">
    <g class="air ${o(t.fan)}">
      <path d="M40 122 H160"/><path d="M40 142 H160"/><path d="M472 122 H600"/><path d="M472 142 H600"/>
    </g>
    <polygon points="160,116 172,132 160,148" class="arrow"/>
    <polygon points="600,116 612,132 600,148" class="arrow"/>
    ${S(40,104,t.airIn===null?null:e("air_in"))}
    ${S(40,170,t.airIn,"value")}
    ${S(520,104,t.airOut===null?null:e("air_out"))}
    ${S(520,170,t.airOut,"value")}

    <g class="legend" transform="translate(40 210)">
      <line x1="0" y1="0" x2="18" y2="0" class="hotgas-line"/><text x="24" y="4">${e("hot_gas")}</text>
      <line x1="0" y1="16" x2="18" y2="16" class="liquid-line"/><text x="24" y="20">${e("liquid")}</text>
      <line x1="0" y1="32" x2="18" y2="32" class="suction-line"/><text x="24" y="36">${e("suction_gas")}</text>
    </g>

    <rect class="housing" x="176" y="40" width="288" height="240" rx="14"/>
    <text x="192" y="58" class="label">${e("heat_pump")}</text>
    ${t.mode===null?m:b`
      <rect class="badge ${t.mode}" x=${t.mode==="boost_low"?386:398} y="48" width=${t.mode==="boost_low"?78:54} height="22" rx="11"/>
      <text x="425" y="64" class="badge-text" text-anchor="middle">${e(t.mode).toUpperCase()}</text>`}

    <rect class="hx" x="252" y="196" width="136" height="48" rx="8"/>
    <polyline class="coil" points="366,206 350,230 334,206 318,230 302,206 286,230 274,206"/>
    <text x="320" y="190" class="label" text-anchor="middle">${e("heat_exchanger")}</text>
    ${S(320,258,t.thermal===null?null:e("thermal"),"label","middle")}
    ${S(320,274,t.thermal,"small","middle")}

    <g class="refrigerant ${o(t.compressor)}">
      <path class="rpipe" d="M196 86 V74 H378 V86"/><path class="rflow suction" d="M196 86 V74 H378 V86"/>
      <path class="rpipe" d="M404 122 H420 V206 H366"/><path class="rflow hotgas" d="M404 122 H420 V206 H366"/>
      <path class="rpipe" d="M274 206 H262 V188 H196 V178"/><path class="rflow liquid" d="M274 206 H262 V188 H196 V178"/>
    </g>
    <g transform="translate(228 188)" class="valve">
      <polygon points="-9,-7 -9,7 0,0"/><polygon points="9,-7 9,7 0,0"/>
    </g>
    ${S(424,150,t.gas===null?null:e("gas"),"label hot")}
    ${S(424,166,t.gas,"tiny hot")}
    ${S(246,208,t.liquid===null?null:e("liquid"),"label warmtext","end")}
    ${S(246,223,t.liquid,"small warmtext","end")}

    <rect class="evaporator" x="188" y="86" width="16" height="92" rx="3"/>
    <path class="fins" d="M188 98 H204 M188 110 H204 M188 122 H204 M188 134 H204 M188 146 H204 M188 158 H204 M188 170 H204"/>
    <text transform="translate(214 132) rotate(-90)" class="tiny-label" text-anchor="middle">${e("evaporator")}</text>

    <circle class="fan-ring" cx="274" cy="132" r="48"/>
    <g class="fan ${o(t.fan)}">
      <path d="M274 132 C274 104 291 89 304 95 C298 112 285 123 274 132 Z"/>
      <path d="M274 132 C302 132 317 149 311 162 C294 156 283 143 274 132 Z"/>
      <path d="M274 132 C274 160 257 175 244 169 C250 152 263 141 274 132 Z"/>
      <path d="M274 132 C246 132 231 115 237 102 C254 108 265 121 274 132 Z"/>
      <circle cx="274" cy="132" r="7" class="hub"/>
    </g>

    <rect class="comp-body" x="352" y="86" width="52" height="72" rx="10"/>
    <rect class="cylinder" x="363" y="98" width="30" height="48" rx="3"/>
    <g class="piston ${o(t.compressor)}">
      <rect x="365" y="126" width="26" height="10" rx="2" class="piston-head"/>
      <rect x="375" y="136" width="6" height="12" class="piston-rod"/>
    </g>
    <text x="378" y="172" class="label" text-anchor="middle">${e("compressor")}</text>

    ${t.electrical===null?m:b`
      <path class="cord" d="M464 250 C496 250 512 272 548 270"/>
      <rect x="546" y="262" width="16" height="16" rx="3" class="plug"/>
      <rect x="562" y="266" width="6" height="2.5" class="pin"/><rect x="562" y="271.5" width="6" height="2.5" class="pin"/>
      <rect x="570" y="248" width="44" height="44" rx="8" class="socket"/>
      <circle cx="592" cy="270" r="13" class="socket-face"/>
      <circle cx="586" cy="270" r="2.5" class="hole"/><circle cx="598" cy="270" r="2.5" class="hole"/>
      <text x="592" y="308" class="label" text-anchor="middle">${e("electrical")}</text>
      <text x="592" y="324" class="value" text-anchor="middle">${t.electrical}</text>`}

    <g class="water ${o(t.flow)}">
      <path class="pipe" d="M100 380 V312 H230 V236 H252"/><path class="flow cold" d="M100 380 V312 H230 V236 H252"/>
      <path class="pipe" d="M388 236 H410 V312 H540 V380"/><path class="flow warm" d="M388 236 H410 V312 H540 V380"/>
    </g>
    <polygon points="533,366 547,366 540,380" class="warm-arrow"/>
    ${S(242,300,t.waterIn===null?null:e("water_in"))}
    ${S(242,318,t.waterIn,"value")}
    ${S(398,300,t.waterOut===null?null:e("water_out"),"label","end")}
    ${S(398,318,t.waterOut,"value","end")}

    <g class="pump ${t.pump}" transform="translate(160 312)">
      <circle class="pump-body" r="20"/><polygon class="pump-tri" points="-11,-15 -11,15 17,0"/>
    </g>
    <text x="160" y="348" class="label" text-anchor="middle">${e("pump")} · ${e(t.pump)}</text>
    ${S(160,364,t.pumpText,"small","middle")}

    ${t.waterType==="pool"?Kn():Wn()}
    <text x="320" y="438" class="label" text-anchor="middle">${e("pond")}</text>
    ${S(320,422,t.pond,"pond-temp","middle")}
  </svg>`}var Kt=L`
  .illustration { width: 100%; height: auto; display: block; font-family: var(--ha-font-family-body, Roboto, sans-serif); }
  .label { font-size: 11px; fill: var(--secondary-text-color); }
  .tiny-label { font-size: 10px; fill: var(--secondary-text-color); }
  .value { font-size: 15px; font-weight: 600; fill: var(--primary-text-color); }
  .small { font-size: 13px; font-weight: 600; fill: var(--primary-text-color); }
  .tiny { font-size: 12px; font-weight: 600; }
  .hot { fill: #c62828; }
  .warmtext { fill: #e65100; }
  .pond-temp { font-size: 22px; font-weight: 700; fill: #0d47a1; }
  .housing { fill: var(--secondary-background-color, #eceff1); stroke: #90a4ae; stroke-width: 2; }
  .badge { fill: #9e9e9e; } .badge.low { fill: #1e88e5; } .badge.high { fill: #ef6c00; } .badge.boost_low { fill: #8e24aa; } .badge.boost { fill: #c62828; }
  .badge-text { font-size: 12px; font-weight: 700; fill: #fff; }
  .arrow { fill: #b0bec5; } .warm-arrow { fill: #ff8a65; }
  .air path { fill: none; stroke: #b0bec5; stroke-width: 2; stroke-dasharray: 6 6; }
  .pipe { fill: none; stroke: #90a4ae; stroke-width: 9; stroke-linecap: round; stroke-linejoin: round; }
  .flow { fill: none; stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 10 14; }
  .cold { stroke: #42a5f5; } .warm { stroke: #ff8a65; }
  .rpipe { fill: none; stroke: #cfd8dc; stroke-width: 6; stroke-linecap: round; stroke-linejoin: round; }
  .rflow { fill: none; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 6 8; }
  .hotgas, .hotgas-line { stroke: #e53935; } .liquid, .liquid-line { stroke: #fb8c00; } .suction, .suction-line { stroke: #7e57c2; }
  .legend line { stroke-width: 3; } .legend text { font-size: 10px; fill: var(--secondary-text-color); }
  .valve polygon { fill: #fb8c00; }
  .hx { fill: #fff3e0; stroke: #fb8c00; stroke-width: 2; }
  .coil { fill: none; stroke: #e53935; stroke-width: 3; stroke-linejoin: round; }
  .evaporator { fill: #ede7f6; stroke: #7e57c2; stroke-width: 2; } .fins { stroke: #b39ddb; stroke-width: 1.5; }
  .fan-ring { fill: var(--card-background-color, #fff); stroke: #90a4ae; stroke-width: 2; }
  .fan path { fill: #78909c; } .hub { fill: #546e7a; }
  .fan { transform-origin: 274px 132px; transform-box: view-box; }
  .comp-body { fill: var(--card-background-color, #fff); stroke: #90a4ae; stroke-width: 2; }
  .cylinder { fill: #ffe0b2; stroke: #fb8c00; stroke-width: 1.5; }
  .piston-head { fill: #fb8c00; } .piston-rod { fill: #ef6c00; }
  .cord { fill: none; stroke: var(--primary-text-color); stroke-width: 3; stroke-linecap: round; }
  .plug { fill: #616161; } .pin { fill: #9e9e9e; } .socket { fill: #fafafa; stroke: #9e9e9e; stroke-width: 2; }
  .socket-face { fill: #eee; stroke: #bdbdbd; stroke-width: 1.5; } .hole { fill: #616161; }
  .pump .pump-body { stroke-width: 2.5; }
  .pump.running .pump-body { fill: #e8f5e9; stroke: #43a047; } .pump.running .pump-tri { fill: #43a047; }
  .pump.fault .pump-body { fill: #ffebee; stroke: #e53935; } .pump.fault .pump-tri { fill: #e53935; }
  .pump.off .pump-body { fill: #f5f5f5; stroke: #9e9e9e; } .pump.off .pump-tri { fill: #9e9e9e; }
  .tub { fill: #e3f2fd; stroke: #64b5f6; stroke-width: 2; }
  .tiles { fill: none; stroke: #4dd0e1; stroke-width: 8; stroke-dasharray: 11 2; }
  .ladder path { fill: none; stroke: #b0bec5; stroke-width: 3; stroke-linecap: round; }
  .wave { fill: #90caf9; opacity: 0.8; } .wave2 { fill: #64b5f6; opacity: 0.25; }

  .air.on path, .water.on .flow, .refrigerant.on .rflow { animation: flow 1.2s linear infinite; }
  .refrigerant.on .rflow { animation-duration: 0.9s; }
  .fan.on { animation: spin 0.9s linear infinite; }
  .piston.on { animation: pump 0.6s ease-in-out infinite; }
  .wave { animation: wave 8s linear infinite reverse; }
  .wave2 { animation: wave 12s linear infinite; }
  .koi { opacity: 0.85; animation: koi 26s ease-in-out infinite; }
  .ring { animation: ring 3.2s ease-in-out infinite; }
  .ring-band { fill: none; stroke: #fff; stroke-width: 9; }
  .ring-stripes { fill: none; stroke: #e53935; stroke-width: 9; stroke-dasharray: 12 12; }
  .koi-body { fill: #f57c00; } .koi-patch { fill: #fff; } .koi-fin { fill: #e65100; }
  @keyframes flow { to { stroke-dashoffset: -48; } }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes pump { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-14px); } }
  @keyframes ring {
    0%, 100% { transform: translate(190px, 393px) rotate(-4deg); }
    50% { transform: translate(196px, 397px) rotate(4deg); }
  }
  @keyframes koi {
    0% { transform: translate(500px, 436px) scale(0.2); }
    23% { transform: translate(310px, 428px) scale(0.2); }
    46% { transform: translate(110px, 434px) scale(0.2); }
    50% { transform: translate(110px, 434px) scale(-0.2, 0.2); }
    73% { transform: translate(300px, 442px) scale(-0.2, 0.2); }
    96% { transform: translate(500px, 436px) scale(-0.2, 0.2); }
    100% { transform: translate(500px, 436px) scale(0.2); }
  }
  @keyframes wave { from { transform: translateX(0); } to { transform: translateX(80px); } }
  @media (prefers-reduced-motion: reduce) {
    .air path, .flow, .rflow, .fan, .piston, .wave, .wave2, .koi, .ring { animation: none !important; }
  }
`;function Gt(t){return t>=900?"wide":t>=560?"medium":"narrow"}function Qt(t){return t==="wide"?3:t==="medium"?2:1}var Gn={narrow:{heat_pump:1,thermostat:1,plan:1,side:1,model:1},medium:{heat_pump:1,thermostat:1,plan:2,side:1,model:1},wide:{heat_pump:1,thermostat:1,plan:3,side:1,model:3}};function Zt(t,e){return Gn[t][e]}function Xt(t){return t==="wide"?1200:t==="medium"?900:600}var Yt={columns:"full",min_columns:6,rows:"auto"};var Jt={pond:"pond",heat_pump:"HEAT PUMP",air_in:"air in",air_out:"air out",water_in:"water in",water_out:"water out",evaporator:"evaporator",compressor:"compressor",heat_exchanger:"heat exchanger",thermal:"thermal",electrical:"electrical",gas:"gas",liquid:"liquid",hot_gas:"hot gas",suction_gas:"suction gas",pump:"pump",running:"running",fault:"fault",off:"off",low:"low",high:"high",boost_low:"Boost low",boost:"boost",target:"target",band:"band",heating:"heating",idle:"idle",in_band:"in band",above_band:"above band",below_band:"below band",next_start:"next start",next_stop:"next stop",controlling:"controlling",dry_run:"dry run",planned_cost:"planned cost 24 h",planned_energy:"planned electricity 24 h",expensive_share:"in expensive quarters",cop:"COP",heat_loss:"heat loss",thermal_power:"thermal power",insulation_cover:"insulation cover",control:"control the heat pump",model:"Model",cooling_open:"Cooling without cover",cooling_cover:"Cooling with cover",estimate:"estimate",cover_saves:"Cover saves",heating_low:"heating rate low",heating_high:"heating rate high",heating_boost_low:"heating rate boost low",heating_boost:"heating rate boost",prediction_error:"prediction error",learned:"learned",cop_by_outdoor:"COP by outdoor temperature",cop_by_power:"COP by power state",plan:"Plan",price:"price",now:"now",known_prices:"known prices",legend_pond:"pond temperature (predicted)",legend_measured:"pond temperature (measured)",tip_measured:"measured",tip_predicted:"predicted",tip_mode:"mode",tip_forecast:"forecast",tip_expensive:"expensive quarter",tip_solar:"solar surplus",legend_expensive:"expensive quarters",legend_solar:"solar surplus",legend_forecast:"forecast prices from",no_plan_yet:"No plan yet",plan_title:"Plan:",history_24h:"pond temperature, last 24 hours",reason_no_pond_temperature:"waiting for the pond temperature",reason_no_plan:"the planner could not make a plan",reason_unavailable:"the planner is not available",reason_other:"waiting for the next planning cycle",no_device:"Choose a planner device in the card editor.",plan_summary:"Plan: {parts}.",device:"Planner device",hours:"Width of the plan chart (hours, ending at the last known price)",sections:"Sections",language:"Language",language_auto:"Follow the integration",language_en:"English",language_nl:"Nederlands"},Qn={pond:"vijver",heat_pump:"WARMTEPOMP",air_in:"lucht in",air_out:"lucht uit",water_in:"water in",water_out:"water uit",evaporator:"verdamper",compressor:"compressor",heat_exchanger:"warmtewisselaar",thermal:"thermisch",electrical:"elektrisch",gas:"gas",liquid:"vloeistof",hot_gas:"heet gas",suction_gas:"zuiggas",pump:"pomp",running:"in bedrijf",fault:"storing",off:"uit",low:"laag",high:"hoog",boost_low:"Boost laag",boost:"boost",target:"streefwaarde",band:"band",heating:"verwarmt",idle:"rust",in_band:"binnen band",above_band:"boven band",below_band:"onder band",next_start:"volgende start",next_stop:"volgende stop",controlling:"stuurt aan",dry_run:"alleen plannen",planned_cost:"geplande kosten 24 u",planned_energy:"gepland stroomverbruik 24 u",expensive_share:"in dure kwartieren",cop:"COP",heat_loss:"warmteverlies",thermal_power:"thermisch vermogen",insulation_cover:"isolatiekap",control:"warmtepomp aansturen",model:"Model",cooling_open:"Afkoeling zonder kap",cooling_cover:"Afkoeling met kap",estimate:"schatting",cover_saves:"Kap bespaart",heating_low:"opwarmsnelheid laag",heating_high:"opwarmsnelheid hoog",heating_boost_low:"opwarmsnelheid boost laag",heating_boost:"opwarmsnelheid boost",prediction_error:"voorspelfout",learned:"geleerd",cop_by_outdoor:"COP per buitentemperatuur",cop_by_power:"COP per vermogen",plan:"Plan",price:"prijs",now:"nu",known_prices:"bekende prijzen",legend_pond:"vijvertemperatuur (voorspeld)",legend_measured:"vijvertemperatuur (gemeten)",tip_measured:"gemeten",tip_predicted:"voorspeld",tip_mode:"stand",tip_forecast:"verwacht",tip_expensive:"duur kwartier",tip_solar:"zonne-overschot",legend_expensive:"dure kwartieren",legend_solar:"zonne-overschot",legend_forecast:"verwachte prijzen vanaf",no_plan_yet:"Nog geen plan",plan_title:"Plan:",history_24h:"vijvertemperatuur, afgelopen 24 uur",reason_no_pond_temperature:"wacht op de vijvertemperatuur",reason_no_plan:"de planner kon geen plan maken",reason_unavailable:"de planner is niet beschikbaar",reason_other:"wacht op de volgende planningsronde",no_device:"Kies een planner-apparaat in de kaarteditor.",plan_summary:"Plan: {parts}.",device:"Planner-apparaat",hours:"Breedte van de plangrafiek (uren, tot de laatste bekende prijs)",sections:"Blokken",language:"Taal",language_auto:"Volg de integratie",language_en:"English",language_nl:"Nederlands"},Zn={pond:"pool",legend_pond:"pool temperature (predicted)",legend_measured:"pool temperature (measured)",history_24h:"pool temperature, last 24 hours",reason_no_pond_temperature:"waiting for the pool temperature"},Xn={pond:"zwembad",legend_pond:"zwembadtemperatuur (voorspeld)",legend_measured:"zwembadtemperatuur (gemeten)",history_24h:"zwembadtemperatuur, afgelopen 24 uur",reason_no_pond_temperature:"wacht op de zwembadtemperatuur"};function tn(t){return t==="pool"?"pool":"pond"}function Pe(t,e="pond"){let o=(t??"en").toLowerCase().startsWith("nl"),n=o?Qn:Jt,r=e==="pool"?o?Xn:Zn:{};return(i,s)=>{let l=r[i]??n[i]??Jt[i]??i;for(let[a,h]of Object.entries(s??{}))l=l.replace(`{${a}}`,String(h));return l}}var en=["en","nl"];function He(t,e,o){return t.language&&en.includes(t.language)?t.language:typeof e=="string"&&en.includes(e)?e:o??"en"}var y=15*60*1e3,Yn=30*60*1e3;function Jn(t,e,o){let n=o*36e5,r=Math.ceil(e/y)*y,i=Math.floor(t/y)*y;return r-n>i?{start:i,end:i+n}:{start:r-n,end:r}}function eo(t,e){let o=t.history.filter(n=>n.t>=e&&n.t<=t.now);return t.pond!==null&&o.push({t:t.now,temp:t.pond}),o}function to(t,e){let o=t.quarters[0].t;return t.history.map(n=>({t:n.t-y,mode:n.mode??null,price:n.price??null})).filter(n=>n.t>=e&&n.t<o&&(n.mode!==null||n.price!==null))}function nn(t,e){if(!t.length)return 0;let o=(t.length-1)*e,n=Math.floor(o),r=Math.ceil(o);return t[n]+(t[r]-t[n])*(o-n)}function on(t,e,o=6){let n=new Date(t);n.setMinutes(0,0,0),n.getTime()<t&&n.setHours(n.getHours()+1);let r=[];for(;n.getTime()<e;n.setHours(n.getHours()+1))n.getHours()%o===0&&r.push({t:n.getTime(),midnight:n.getHours()===0});return r}function Re(t,e,o,n=28){let r=t.quarters,{start:i,end:s}=Jn(t.now,r[r.length-1].t+y,t.hours),l=eo(t,i),a=r.map(x=>x.temp).concat(l.map(x=>x.temp),[t.target-t.band,t.target+t.band]),h=Math.floor((Math.min(...a)-.1)*10)/10,g=Math.ceil((Math.max(...a)+.1)*10)/10,p=to(t,i),c=r.map(x=>x.price).concat(p.flatMap(x=>x.price===null?[]:[x.price])),d=Math.min(...c),A=Math.max(...c)===d?d+.01:Math.max(...c),$=r.map((x,u)=>{let E=r.slice(Math.floor(u/96)*96,Math.floor(u/96)*96+96).map(P=>P.price);return r[u].price>nn([...E].sort((P,j)=>P-j),.75)}),T=96*y,O=x=>Math.floor((x-r[0].t)/T),N=p.map(x=>{if(x.price===null)return!1;let u=p.filter(E=>E.price!==null&&O(E.t)===O(x.t)).map(E=>E.price);return x.price>nn(u.sort((E,P)=>E-P),.75)}),W=r.find(x=>!x.known),D=o-n*2;return{x:x=>n+(x-i)/(s-i)*(e-n*2),t:x=>i+(x-n)/(e-n*2)*(s-i),yTemp:x=>n+(1-(x-h)/(g-h))*D,yPrice:x=>n+(1-(x-d)/(A-d))*D,tempMin:h,tempMax:g,priceMin:d,priceMax:A,start:i,end:s,measured:l,expensive:$,past:p,pastExpensive:N,knownUntil:W?W.t:null}}function rn(t,e){let o=[...e.past,...t.quarters].filter(r=>r.t>=e.start&&r.t<e.end),n=null;return o.flatMap(r=>{if(r.price===null)return[];let i=n===null||r.t!==n+y?"M":"L";return n=r.t,[`${i}${e.x(r.t).toFixed(1)} ${e.yPrice(r.price).toFixed(1)} H${e.x(r.t+y).toFixed(1)}`]}).join(" ")}function sn(t){let e=null;return t.measured.map(o=>{let n=e===null||o.t-e>Yn?"M":"L";return e=o.t,`${n}${t.x(o.t).toFixed(1)} ${t.yTemp(o.temp).toFixed(1)}`}).join(" ")}function an(t,e){let o=t.quarters.filter(n=>n.t+y>t.now&&n.t>=e.start).map(n=>[e.x(n.t+y),e.yTemp(n.temp)]);return t.pond!==null&&t.now>=e.start&&o.unshift([e.x(t.now),e.yTemp(t.pond)]),o.map(([n,r],i)=>`${i?"L":"M"}${n.toFixed(1)} ${r.toFixed(1)}`).join(" ")}function ln(t,e){let o=Math.floor(t.t(e)/y)*y;return Math.min(Math.max(o,t.start),t.end-y)}function cn(t,e,o){let n={t:o,temp:null,measured:!1,mode:null,price:null,known:!0,expensive:!1,surplus:null},r=t.quarters.findIndex(i=>i.t===o);if(r>=0){let i=t.quarters[r];return{...n,temp:i.temp,mode:i.mode,price:i.price,known:i.known,expensive:e.expensive[r],surplus:i.surplus}}if(o<t.now){let i=e.past.findIndex(h=>h.t===o),s=i>=0?{mode:e.past[i].mode,price:e.past[i].price,expensive:e.pastExpensive[i]}:{},l=o+y,a=e.measured.filter(h=>Math.abs(h.t-l)<=y/2);if(a.length){let h=a.reduce((g,p)=>Math.abs(p.t-l)<Math.abs(g.t-l)?p:g,a[0]);return{...n,...s,temp:h.temp,measured:!0}}return{...n,...s}}return n}function no(t){let e=[];for(let o of t){let n=e[e.length-1];n&&n.mode===o.mode?n.to=o.t+y:e.push({mode:o.mode,from:o.t,to:o.t+y})}return e}function pn(t,e,o="en"){let n=no(t.quarters).map(r=>`${e(r.mode)} ${F(r.from,o)}\u2013${F(r.to,o)}`);return e("plan_summary",{parts:n.join(", ")})}var et=600,C=220,oo=70,un=(t,e)=>new Date(t).toLocaleDateString(e,{weekday:"short",day:"numeric",month:"short"});function ro(t,e,o){let n=[`${un(t.t,o)} ${F(t.t,o)}\u2013${F(t.t+y,o)}`];return t.temp!==null&&n.push(`${w(t.temp,2,o)} \xB0C ${e(t.measured?"tip_measured":"tip_predicted")}`),t.mode!==null&&n.push(`${e("tip_mode")}: ${e(t.mode)}`),t.price!==null&&n.push(`\u20AC ${w(t.price,3,o)}/kWh${t.known?"":` (${e("tip_forecast")})`}`),t.expensive&&n.push(e("tip_expensive")),t.surplus&&n.push(`${e("tip_solar")} ${w(t.surplus,1,o)} kW`),n}function io(t,e,o,n=et,r=null,i=Re(t,n,C)){let s=t.quarters,l=i.x(s[0].t+y)-i.x(s[0].t),a={off:0,low:.5,high:1,boost_low:.5,boost:1},h=s.map((u,E)=>{if(u.t<i.start||u.t>=i.end)return b``;let P=18*a[u.mode],j=i.expensive[E]?b`<rect x=${i.x(u.t)} y="28" width=${l} height=${C-56} class="expensive"/>`:b``,ye=u.surplus?b`<rect x=${i.x(u.t)} y=${C-26} width=${l} height="4" class="sun"/>`:b``;return b`${j}${ye}<rect x=${i.x(u.t)} y=${C-28-P} width=${l} height=${P} class="bar ${u.mode}"/>`}),g=i.past.map((u,E)=>{let P=i.pastExpensive[E]?b`<rect x=${i.x(u.t)} y="28" width=${l} height=${C-56} class="expensive"/>`:b``;if(u.mode===null)return P;let j=18*a[u.mode];return b`${P}<rect x=${i.x(u.t)} y=${C-28-j} width=${l} height=${j} class="bar past ${u.mode}"/>`}),p=rn(t,i),c=i.yTemp(t.target+t.band),d=i.yTemp(t.target-t.band),A=Math.min(Math.max(i.x(t.now),28),n-28),$=on(i.start,i.end),T=$.map(u=>b`<line x1=${i.x(u.t)} x2=${i.x(u.t)} y1="28" y2=${C-28} class=${u.midnight?"day":"grid"}/>`),O=$.map(u=>b`<text x=${i.x(u.t)} y=${C-8} class="axis" text-anchor="middle">${F(u.t,o)}</text>`),N=$.find(u=>u.midnight),D=[...N&&i.x(N.t)-28<oo?[]:[{t:i.start,x:28}],...$.filter(u=>u.midnight).map(u=>({t:u.t,x:i.x(u.t)}))].map(u=>b`<text x=${u.x+4} y="40" class="day-label">${un(u.t,o)}</text>`),x=b``;if(r){let u=i.x(r.t+y/2),E=r.temp===null?b``:b`<circle cx=${i.x(r.t+y)} cy=${i.yTemp(r.temp)} r="4" class="hover-dot"/>`;x=b`<line x1=${u} x2=${u} y1="28" y2=${C-28} class="hair"/>${E}`}return b`
    <svg viewBox="0 0 ${n} ${C}" class="chart" role="img" aria-label=${pn(t,e,o)}>
      ${T}
      <rect x="28" y=${c} width=${n-56} height=${d-c} class="band"/>
      ${g}
      ${h}
      <line x1="28" x2=${n-28} y1=${i.yTemp(t.target)} y2=${i.yTemp(t.target)} class="target"/>
      <path d=${p} class="price"/>
      <path d=${sn(i)} class="measured"/>
      <path d=${an(t,i)} class="temp"/>
      ${i.knownUntil===null?b``:b`<line x1=${i.x(i.knownUntil)} x2=${i.x(i.knownUntil)} y1="28" y2=${C-28} class="known"/>`}
      <line x1=${A} x2=${A} y1="20" y2=${C-28} class="now"/>
      <text x="4" y="20" class="axis">${w(i.tempMax,1,o)} °C</text>
      <text x="4" y=${C-30} class="axis">${w(i.tempMin,1,o)}</text>
      <text x=${n-4} y="20" class="axis" text-anchor="end">€ ${w(i.priceMax,2,o)}</text>
      <text x=${n-4} y=${C-30} class="axis" text-anchor="end">€ ${w(i.priceMin,2,o)}</text>
      ${O}
      ${D}
      ${x}
    </svg>`}var fe=class extends H{constructor(){super(...arguments);this.language="en";this.width=et;this._hover=null;this.onPointer=o=>{let n=o.currentTarget.getBoundingClientRect();n.width&&(this._hover=ln(this.scales,(o.clientX-n.left)/n.width*this.width))};this.onLeave=o=>{o.pointerType==="mouse"&&(this._hover=null)};this.onOutside=o=>{this._hover!==null&&!o.composedPath().includes(this)&&(this._hover=null)};this.onKey=o=>{let n=this.scales,r=this._hover??Math.floor(this.model.now/y)*y,i={ArrowLeft:r-y,ArrowRight:r+y,Home:n.start,End:n.end-y,Escape:null};if(!(o.key in i))return;o.preventDefault();let s=i[o.key];this._hover=s===null?null:Math.min(Math.max(s,n.start),n.end-y)}}createRenderRoot(){return this}get scales(){return Re(this.model,this.width,C)}connectedCallback(){super.connectedCallback(),window.addEventListener("pointerdown",this.onOutside)}disconnectedCallback(){super.disconnectedCallback(),window.removeEventListener("pointerdown",this.onOutside)}render(){if(!this.model)return m;let o=this.scales,n=this._hover===null?null:cn(this.model,o,this._hover),r=n?ro(n,this.t,this.language):[],i=m;if(n){let s=o.x(n.t+y/2)/this.width*100,l=s>50?`right:${(100-s).toFixed(1)}%`:`left:${s.toFixed(1)}%`;i=_`<div class="tooltip ${s>50?"to-left":"to-right"}" style=${l}>
        ${r.map((a,h)=>_`<div class=${h?"":"tip-time"}>${a}</div>`)}
      </div>`}return _`<div class="plot" tabindex="0" @pointermove=${this.onPointer} @pointerdown=${this.onPointer}
        @pointerleave=${this.onLeave} @keydown=${this.onKey}>
        ${io(this.model,this.t,this.language,this.width,n,o)}${i}
        <span class="sr-only" aria-live="polite">${r.join(", ")}</span>
      </div>`}};fe.properties={model:{attribute:!1},t:{attribute:!1},language:{},width:{type:Number},_hover:{state:!0}};function so(t){let e=Re(t,et,C),o=[...e.measured.length>1?[{key:"legend_measured",swatch:"line"}]:[],{key:"legend_pond",swatch:"predicted"},{key:"target",swatch:"dashed"},{key:"band",swatch:"area"},{key:"low",swatch:"low"},{key:"high",swatch:"high"},...t.quarters.some(n=>n.mode==="boost_low")||e.past.some(n=>n.mode==="boost_low")?[{key:"boost_low",swatch:"boost_low"}]:[],...t.quarters.some(n=>n.mode==="boost")||e.past.some(n=>n.mode==="boost")?[{key:"boost",swatch:"boost"}]:[],{key:"price",swatch:"step"}];return(e.expensive.some(Boolean)||e.pastExpensive.some(Boolean))&&o.push({key:"legend_expensive",swatch:"expensive"}),t.quarters.some(n=>n.surplus)&&o.push({key:"legend_solar",swatch:"solar"}),o.push({key:"now",swatch:"now"}),e.knownUntil!==null&&o.push({key:"legend_forecast",swatch:"dotted"}),o}function dn(t,e){return _`<ul class="chart-legend">
    ${so(t).map(o=>_`<li><span class="sw ${o.swatch}"></span>${e(o.key)}</li>`)}
  </ul>`}var hn=L`
  .chart-legend { list-style: none; display: flex; flex-wrap: wrap; gap: 4px 14px; margin: 6px 0 0; padding: 0; font-size: 11px; color: var(--secondary-text-color); }
  .chart-legend li { display: flex; align-items: center; gap: 5px; }
  .sw { display: inline-block; width: 18px; height: 10px; box-sizing: border-box; }
  .sw.line { border-top: 2.5px solid var(--phpc-pond-color, #1e88e5); height: 0; }
  .sw.predicted { border-top: 2.5px dashed var(--phpc-pond-color, #1e88e5); height: 0; }
  .sw.dashed { border-top: 1.5px dashed var(--primary-text-color); height: 0; opacity: 0.6; }
  .sw.area { background: var(--success-color, #66bb6a); opacity: 0.3; }
  .sw.low { background: #1e88e5; opacity: 0.55; } .sw.high { background: #ef6c00; opacity: 0.6; }
  .sw.boost_low { background: #8e24aa; opacity: 0.6; }
  .sw.boost { background: #c62828; opacity: 0.6; }
  .sw.step { border-top: 1.2px solid var(--secondary-text-color); height: 0; }
  .sw.expensive { background: var(--warning-color, #ff9800); opacity: 0.2; }
  .sw.solar { background: #fdd835; height: 4px; }
  .sw.now { border-left: 2px solid var(--error-color, #e53935); width: 2px; height: 12px; }
  .sw.dotted { border-left: 1.5px dotted var(--secondary-text-color); width: 2px; height: 12px; }
  .chart { width: 100%; height: auto; display: block; }
  .band { fill: var(--success-color, #66bb6a); opacity: 0.15; }
  .expensive { fill: var(--warning-color, #ff9800); opacity: 0.07; }
  .sun { fill: #fdd835; }
  .bar.low { fill: #1e88e5; opacity: 0.55; } .bar.high { fill: #ef6c00; opacity: 0.6; } .bar.off { fill: none; }
  .bar.boost_low { fill: #8e24aa; opacity: 0.6; }
  .bar.boost { fill: #c62828; opacity: 0.6; }
  .bar.past.low, .bar.past.boost_low { opacity: 0.3; } .bar.past.high, .bar.past.boost { opacity: 0.35; }
  .target { stroke: var(--primary-text-color); stroke-dasharray: 4 4; opacity: 0.6; }
  .temp { fill: none; stroke: var(--phpc-pond-color, #1e88e5); stroke-width: 2.5; stroke-dasharray: 7 4; }
  .measured { fill: none; stroke: var(--phpc-pond-color, #1e88e5); stroke-width: 2.5; }
  .plot { position: relative; touch-action: pan-y; outline: none; }
  .plot:focus-visible { box-shadow: 0 0 0 2px var(--primary-color, #1e88e5); border-radius: 4px; }
  .hair { stroke: var(--primary-text-color); stroke-width: 1; opacity: 0.7; }
  .hover-dot { fill: var(--phpc-pond-color, #1e88e5); stroke: var(--card-background-color, #fff); stroke-width: 2; }
  .tooltip { position: absolute; top: 8px; z-index: 1; pointer-events: none; white-space: nowrap; font-size: 12px; line-height: 1.45;
    padding: 6px 9px; border-radius: 6px; background: var(--card-background-color, #fff); color: var(--primary-text-color);
    border: 1px solid var(--divider-color, #e0e0e0); box-shadow: 0 2px 6px rgba(0, 0, 0, 0.18); }
  .tooltip.to-right { margin-left: 10px; } .tooltip.to-left { margin-right: 10px; }
  .tip-time { font-weight: 600; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .price { fill: none; stroke: var(--secondary-text-color); stroke-width: 1.2; }
  .known { stroke: var(--secondary-text-color); stroke-dasharray: 2 3; }
  .now { stroke: var(--error-color, #e53935); stroke-width: 1.5; }
  .axis { font-size: 10px; fill: var(--secondary-text-color); }
  .grid { stroke: var(--divider-color, #e0e0e0); stroke-width: 1; }
  .day { stroke: var(--secondary-text-color); stroke-width: 1; opacity: 0.6; }
  .day-label { font-size: 11px; font-weight: 600; fill: var(--primary-text-color); opacity: 0.75; }
`;function ne(t,e){return e===null?m:_`<div class="fig"><span class="v">${e}</span><span class="l">${t}</span></div>`}function mn(t,e,o){let n=[t.nextStop?`${e("next_stop")} ${ge(t.nextStop,o)}`:null,t.nextStart?`${e("next_start")} ${ge(t.nextStart,o)}`:null,t.control===null?null:e(t.control?"controlling":"dry_run")].filter(Boolean);return _`<div class="next">${n.join(" \xB7 ")}</div>`}function gn(t,e){return _`<div class="figures">
    ${ne(e("planned_cost"),t.cost)} ${ne(e("planned_energy"),t.energy)}
    ${ne(e("expensive_share"),t.expensive)}
    ${ne(t.copMethod?`${e("cop")} (${t.copMethod})`:e("cop"),t.cop)}
    ${ne(e("heat_loss"),t.heatLoss)} ${ne(e("thermal_power"),t.thermal)}
  </div>`}function fn(t,e,o){let n=(r,i)=>r===null?m:_`<label class="switch"><input type="checkbox" .checked=${r.on} @change=${s=>o(r.entity,s.target.checked)}/>${e(i)}</label>`;return _`<div class="switches">${n(t.cover,"insulation_cover")} ${n(t.control,"control")}</div>`}function bn(t,e){let o=t.coolingCover===null?null:t.coverEstimate?`${t.coolingCover} ${e("estimate")}`:t.coolingCover,n=[[e("cooling_open"),t.coolingOpen,!t.coverOn],[e("cooling_cover"),o,t.coverOn],[e("cover_saves"),t.coverSaving],[e("heating_low"),t.heatingLow],[e("heating_high"),t.heatingHigh],[e("heating_boost_low"),t.heatingBoostLow],[e("heating_boost"),t.heatingBoost],[e("prediction_error"),t.predictionError],[e("learned"),t.learned]];return _`<details class="model"><summary>${e("model")}</summary>
    <table>${n.filter(([,r])=>r!==null).map(([r,i,s])=>_`<tr class=${s?"current":""}><td>${r}</td><td>${i}</td></tr>`)}</table>
    ${t.copByOutdoor.length?_`<div class="l">${e("cop_by_outdoor")}</div>
          <table>${t.copByOutdoor.map(([r,i])=>_`<tr><td>${r} °C</td><td>${i??"\u2013"}</td></tr>`)}</table>`:m}
    ${t.copByPower.length?_`<div class="l">${e("cop_by_power")}</div>
          <table>${t.copByPower.map(r=>_`<tr><td>${e(r.mode)}</td><td>${r.cop}${r.hours?` (${r.hours})`:""}</td></tr>`)}</table>`:m}
  </details>`}var xn=L`
  .next { text-align: center; font-size: 13px; color: var(--secondary-text-color); margin: 4px 0 8px; }
  .figures { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 8px; }
  .fig { display: flex; flex-direction: column; }
  .fig .v { font-size: 16px; font-weight: 600; color: var(--primary-text-color); }
  .fig .l, .l { font-size: 11px; color: var(--secondary-text-color); }
  .switches { display: flex; flex-wrap: wrap; gap: 16px; }
  .switch { display: flex; align-items: center; gap: 6px; color: var(--primary-text-color); }
  .model summary { cursor: pointer; color: var(--primary-text-color); }
  .model table { border-collapse: collapse; font-size: 13px; color: var(--primary-text-color); margin: 4px 0; }
  .model tr.current { font-weight: 600; }
  .model td { padding: 2px 12px 2px 0; }
`;var Oe=["off","low","high","boost_low","boost"],ao=["low","high","boost_low","boost"];function lo(t){return Array.isArray(t)?t.map(e=>({t:Date.parse(e?.time),temp:Number(e?.temp),mode:Oe.includes(e?.mode)?e.mode:null,price:e?.price===void 0||e?.price===null||!Number.isFinite(Number(e.price))?null:Number(e.price)})).filter(e=>Number.isFinite(e.t)&&Number.isFinite(e.temp)).sort((e,o)=>e.t-o.t):[]}function M(t,e){return e?t.states[e]:void 0}function R(t){return!!t&&t.state!=="unavailable"&&t.state!=="unknown"}function v(t,e){let o=M(t,e);return R(o)?k(o.state):null}function be(t,e){return M(t,e)?.state==="on"}function co(t,e,o){let n=M(t,o.model_status)?.attributes.links??{},r={water_in:n.inlet_temperature,water_out:n.outlet_temperature,air_in:n.air_inlet_temperature,power:n.power,flow:n.circulation},i={};for(let[s,l]of Object.entries({...r,...e.heat_pump??{}}))l&&(i[s]=l);return i}function _n(t,e,o=Date.now()){let n=Ee(t,e.device_id),r=(e.sections?.length?e.sections:[...he]).filter(f=>he.includes(f)),i=co(t,e,n),l=[...Object.values(n),...Object.values(i)].map(f=>`${f}:${M(t,f)?.last_updated??"-"}`).join("|"),a=He(e,M(t,n.mode)?.attributes.language,t.locale?.language??t.language),h=tn(M(t,n.mode)?.attributes.water_type),g={sections:r,illustration:null,gauge:null,plan:null,planMissing:null,figures:null,switches:null,model:null,missingDevice:!e.device_id||Object.keys(n).length===0,language:a,waterType:h,signature:l};if(g.missingDevice)return g;let p=M(t,n.thermostat),c=M(t,n.mode),d=R(c)&&Oe.includes(c.state)?c.state:null,A=R(p)?k(p.attributes.current_temperature):null,$=R(p)?k(p.attributes.temperature)??15:15,T=v(t,n.band)??.25,O=v(t,n.thermal_power),N=M(t,i.pump_speed),W=v(t,i.pump_power),D=be(t,i.pump_fault),x=Oe.includes(c?.attributes.measured_mode)&&c?.attributes.measured_mode!=="off",u=f=>f?be(t,f):x,E=u(i.flow),P=[B(v(t,i.pump_speed),N?.attributes.unit_of_measurement,0,a),me(W,a)].filter(Boolean),j={waterType:h,pond:ee(A,a),waterIn:ee(v(t,i.water_in),a),waterOut:ee(v(t,i.water_out),a),airIn:ee(v(t,i.air_in),a),airOut:ee(v(t,i.air_out),a),electrical:me(v(t,i.power),a),thermal:me(O,a),liquid:J(v(t,i.liquid),0,a)&&`${J(v(t,i.liquid),0,a)} \xB0C`,gas:J(v(t,i.gas),0,a)&&`${J(v(t,i.gas),0,a)} \xB0C`,mode:d,fan:u(i.fan),flow:E,compressor:u(i.compressor),pump:D?"fault":E?"running":"off",pumpText:P.length?P.join(" \xB7 "):null},ye=R(p)?p.attributes.hvac_action:null,nt=lo(c?.attributes.pond_history),$n=n.thermostat?{pond:A,target:$,band:T,min:k(p?.attributes.min_temp)??5,max:k(p?.attributes.max_temp)??28,step:k(p?.attributes.target_temp_step)??.1,heating:ye==="heating"?!0:ye==="idle"?!1:null,mode:d,position:A===null?null:A>$+T?"above_band":A<$-T?"below_band":"in_band",thermostat:n.thermostat,bandEntity:n.band??null,nextStart:R(M(t,n.next_start))?M(t,n.next_start).state:null,nextStop:R(M(t,n.next_stop))?M(t,n.next_stop).state:null,control:n.control?be(t,n.control):null,history:nt.filter(f=>f.t>=o-24*36e5)}:null,vn=c?.attributes.plan??[],ot=e.hours??36,rt=vn.map(f=>({t:Date.parse(f.start),mode:Oe.includes(f.mode)?f.mode:"off",temp:Number(f.temp),price:Number(f.price),known:f.known!==!1,surplus:f.surplus===void 0?null:Number(f.surplus)})).filter(f=>Number.isFinite(f.t)&&Number.isFinite(f.temp)).slice(0,ot*4),it=rt.length?{quarters:rt,target:$,band:T,now:o,hours:ot,history:nt,pond:A}:null,re=M(t,n.planned_cost),st=M(t,n.cop),at=R(re)?k(re.attributes.expensive_share):null,lt=v(t,n.heat_loss),kn={cost:R(re)&&k(re.state)!==null?`\u20AC ${w(k(re.state),2,a)}`:null,energy:B(v(t,n.planned_energy),"kWh",1,a),expensive:at===null?null:`${Math.round(at*100)} %`,cop:J(v(t,n.cop),1,a),copMethod:R(st)?st.attributes.method??null:null,heatLoss:lt===null?null:`${Math.round(lt)} W/K`,thermal:me(O,a)},ct=f=>n[f]?{entity:n[f],on:be(t,n[f])}:null,Mn=M(t,n.cop)?.attributes.by_outdoor??{},pt=M(t,n.cop)?.attributes.by_power??{},ut=M(t,n.cop)?.attributes.hours_by_power??{},dt=M(t,n.cooling_coefficient),U=R(dt)?dt.attributes:{},ze=n.insulation_cover?be(t,n.insulation_cover):!1,ht=v(t,n.cooling_coefficient),An=k(U.k_open)??(ze?null:ht),En=k(U.k_cover_used)??k(U.k_cover)??(ze?ht:null),mt=a==="nl"?"K/dag":"K/day",gt=(f,we)=>{let Ue=B(f,"/h",4,a),$e=k(we);return Ue===null?$e===null?null:`${w($e,1,a)} ${mt}`:$e===null?Ue:`${w($e,1,a)} ${mt} (${Ue})`},ft=k(U.cover_saving),Sn={coolingOpen:gt(An,U.cooling_open_k_day),coolingCover:gt(En,U.cooling_cover_k_day),coverEstimate:U.k_cover_learned===!1,coverSaving:ft===null||k(U.cooling_open_k_day)===null||k(U.cooling_cover_k_day)===null?null:`${Math.round(ft*100)} %`,coverOn:ze,heatingLow:B(v(t,n.heating_rate_low),"K/h",3,a),heatingHigh:B(v(t,n.heating_rate_high),"K/h",3,a),heatingBoostLow:B(v(t,n.heating_rate_boost_low),"K/h",3,a),heatingBoost:B(v(t,n.heating_rate_boost),"K/h",3,a),predictionError:B(v(t,n.prediction_error),"K",2,a),learned:R(M(t,n.model_status))?ge(M(t,n.model_status).state,a):null,copByOutdoor:Object.entries(Mn).map(([f,we])=>[f,we===null?null:w(Number(we),1,a)]),copByPower:ao.filter(f=>k(pt[f])!==null).map(f=>({mode:f,cop:w(k(pt[f]),1,a),hours:k(ut[f])===null?null:`${w(k(ut[f]),1,a)} h`}))},Cn=it?null:R(c)?String(c.attributes.reason??"no_plan"):"unavailable";return{...g,illustration:j,gauge:$n,plan:it,planMissing:Cn,figures:kn,switches:{cover:ct("insulation_cover"),control:ct("control")},model:Sn}}var xe="pond-heatpump-planner-card",tt="pond-heatpump-planner-card-editor",yn="phpc-gauge",wn="phpc-plan-chart",oe=class extends H{constructor(){super(...arguments);this._layout="narrow"}static getConfigElement(){return document.createElement(tt)}static getStubConfig(o){return{type:`custom:${xe}`,device_id:zt(o)[0]}}setConfig(o){if(!o)throw new Error("Invalid configuration");this._config={hours:36,...o},this.rebuild(!0)}set hass(o){this._hass=o,this.rebuild(!1)}get hass(){return this._hass}rebuild(o){if(!this._hass||!this._config)return;let n=_n(this._hass,this._config);(o||!this._vm||n.signature!==this._vm.signature)&&(this._vm=n)}getCardSize(){return 12}getGridOptions(){return{...Yt}}connectedCallback(){super.connectedCallback(),typeof ResizeObserver<"u"&&(this._observer=new ResizeObserver(o=>this.resized(o[0]?.contentRect.width??0)),this._observer.observe(this))}disconnectedCallback(){super.disconnectedCallback(),this._observer?.disconnect()}resized(o){let n=Gt(o);n!==this._layout&&(this._layout=n)}get language(){return this._vm?.language??this._hass?.locale?.language??this._hass?.language??"en"}get t(){return Pe(this.language,this._vm?.waterType)}call(o,n,r){this._hass?.callService(o,n,r).catch(i=>{console.error(`${o}.${n} failed`,i)})}content(o,n){let r=this.t,i=this.language;switch(o){case"heat_pump":return n.illustration?qt(n.illustration,r):m;case"thermostat":return n.gauge?_`<phpc-gauge .model=${n.gauge} .t=${r} .language=${i}
                @set-target=${s=>this.call("climate","set_temperature",{entity_id:n.gauge.thermostat,temperature:s.detail.value})}
                @set-band=${s=>n.gauge.bandEntity&&this.call("number","set_value",{entity_id:n.gauge.bandEntity,value:s.detail.value})}
              ></phpc-gauge>
              ${mn(n.gauge,r,i)}`:m;case"plan":return n.plan?_`<div class="title">${r("plan_title")}</div>
            <phpc-plan-chart .model=${n.plan} .t=${r} .language=${i} .width=${Xt(this._layout)}></phpc-plan-chart>
            ${dn(n.plan,r)}`:n.planMissing===null?m:_`<div class="no-plan"><strong>${r("no_plan_yet")}</strong> · ${this.reasonText(n.planMissing)}</div>`;case"figures":return n.figures?gn(n.figures,r):m;case"switches":return n.switches&&(n.switches.cover||n.switches.control)?fn(n.switches,r,(s,l)=>this.call("switch",l?"turn_on":"turn_off",{entity_id:s})):m;case"model":return n.model?bn(n.model,r):m}}reasonText(o){let n=`reason_${o}`,r=this.t(n);return r===n?this.t("reason_other"):r}blocks(o){let n=[];for(let r of o.sections){let i=this.content(r,o);if(i===m)continue;let s=r==="figures"||r==="switches"?"side":r,l=s==="side"?n.find(a=>a.block==="side"):void 0;l?l.parts.push(i):n.push({block:s,parts:[i]})}return n}render(){let o=this._vm;if(!o)return m;if(o.missingDevice)return _`<ha-card><div class="section warning">${this.t("no_device")}</div></ha-card>`;let n=this._layout;return _`<ha-card class=${n} style="--phpc-columns:${Qt(n)}">
      ${this.blocks(o).map(r=>_`<div class="section ${r.block}" style="grid-column: span ${Zt(n,r.block)}">
          ${r.parts.map(i=>_`<div class="part">${i}</div>`)}
        </div>`)}
    </ha-card>`}};oe.properties={_vm:{state:!0},_layout:{state:!0}},oe.styles=[Kt,hn,xn,L`
      :host { display: block; } /* an inline host has no width, so the layout would never change */
      ha-card { padding: 8px 0; overflow: hidden; display: grid; grid-template-columns: repeat(var(--phpc-columns, 1), minmax(0, 1fr)); grid-auto-flow: row dense; }
      .section { padding: 8px 16px; min-width: 0; border-top: 1px solid var(--divider-color, #e0e0e0); }
      ha-card.narrow .section:first-child { border-top: none; }
      ha-card.medium .section, ha-card.wide .section { border-top: none; padding: 12px 16px; }
      ha-card.medium .section.plan, ha-card.wide .section.plan, ha-card.wide .section.model { border-top: 1px solid var(--divider-color, #e0e0e0); }
      .section.side .part + .part { margin-top: 12px; }
      ha-card.medium .section.side, ha-card.wide .section.side { display: flex; flex-direction: column; justify-content: center; }
      .warning { color: var(--warning-color, #ef6c00); }
      .title { font-size: 14px; font-weight: 600; color: var(--primary-text-color); margin-bottom: 4px; }
      .no-plan { color: var(--secondary-text-color); font-size: 14px; padding: 12px 0; text-align: center; }
    `];var po=["water_in","water_out","air_in","air_out","power","liquid","gas","pump_speed","pump_power"],uo=["flow"];function ho(t){return po.includes(t)?"sensor":uo.includes(t)?["binary_sensor","switch"]:"binary_sensor"}function mo(t){return[{name:"device_id",selector:{device:{integration:de}}},{name:"hours",selector:{select:{options:["24","36","48"],mode:"dropdown"}}},{name:"sections",selector:{select:{options:[...he],multiple:!0,reorder:!0}}},{name:"language",selector:{select:{options:Nt.map(e=>({value:e,label:t(`language_${e}`)})),mode:"dropdown"}}},{name:"heat_pump",type:"expandable",title:"Heat pump",schema:Lt.map(e=>({name:e,selector:{entity:{domain:ho(e)}}}))}]}var _e=class extends H{setConfig(e){this._config=e}changed(e){let o={...e.detail.value};o.hours&&(o.hours=Number(o.hours)),o.language==="auto"&&delete o.language,this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:o},bubbles:!0,composed:!0}))}render(){if(!this.hass||!this._config)return _``;let e=Ee(this.hass,this._config.device_id),o=Pe(He(this._config,this.hass.states[e.mode??""]?.attributes.language,this.hass.locale?.language)),n={...this._config,hours:String(this._config.hours??36),language:this._config.language??"auto"};return _`<ha-form
      .hass=${this.hass}
      .data=${n}
      .schema=${mo(o)}
      .computeLabel=${r=>o(r.name)}
      @value-changed=${this.changed}
    ></ha-form>`}};_e.properties={hass:{attribute:!1},_config:{state:!0}};function Ne(t,e){customElements.get(t)||customElements.define(t,e)}Ne(yn,Z);Ne(wn,fe);Ne(tt,_e);Ne(xe,oe);var Le=window;Le.customCards=Le.customCards??[];Le.customCards.some(t=>t.type===xe)||Le.customCards.push({type:xe,name:"Pond Heat Pump Planner",description:"Heat pump illustration, thermostat with band, plan and key figures of the pond heat pump planner.",preview:!0,documentationURL:"https://github.com/abroeders/pond-heatpump-price-planner/blob/main/docs/card.md"});
/*! Bundled license information:

@lit/reactive-element/css-tag.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

@lit/reactive-element/reactive-element.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/lit-html.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-element/lit-element.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/is-server.js:
  (**
   * @license
   * Copyright 2022 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)
*/
