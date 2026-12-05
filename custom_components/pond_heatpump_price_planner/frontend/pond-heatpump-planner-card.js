var Mt=globalThis,At=Mt.ShadowRoot&&(Mt.ShadyCSS===void 0||Mt.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,Bt=Symbol(),fe=new WeakMap,at=class{constructor(t,o,n){if(this._$cssResult$=!0,n!==Bt)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=t,this.t=o}get styleSheet(){let t=this.o,o=this.t;if(At&&t===void 0){let n=o!==void 0&&o.length===1;n&&(t=fe.get(o)),t===void 0&&((this.o=t=new CSSStyleSheet).replaceSync(this.cssText),n&&fe.set(o,t))}return t}toString(){return this.cssText}},be=e=>new at(typeof e=="string"?e:e+"",void 0,Bt),N=(e,...t)=>{let o=e.length===1?e[0]:t.reduce((n,r,i)=>n+(s=>{if(s._$cssResult$===!0)return s.cssText;if(typeof s=="number")return s;throw Error("Value passed to 'css' function must be a 'css' function result: "+s+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(r)+e[i+1],e[0]);return new at(o,e,Bt)},xe=(e,t)=>{if(At)e.adoptedStyleSheets=t.map(o=>o instanceof CSSStyleSheet?o:o.styleSheet);else for(let o of t){let n=document.createElement("style"),r=Mt.litNonce;r!==void 0&&n.setAttribute("nonce",r),n.textContent=o.cssText,e.appendChild(n)}},jt=At?e=>e:e=>e instanceof CSSStyleSheet?(t=>{let o="";for(let n of t.cssRules)o+=n.cssText;return be(o)})(e):e;var{is:Tn,defineProperty:Pn,getOwnPropertyDescriptor:Hn,getOwnPropertyNames:Rn,getOwnPropertySymbols:Ln,getPrototypeOf:On}=Object,Ct=globalThis,_e=Ct.trustedTypes,Nn=_e?_e.emptyScript:"",zn=Ct.reactiveElementPolyfillSupport,lt=(e,t)=>e,Ft={toAttribute(e,t){switch(t){case Boolean:e=e?Nn:null;break;case Object:case Array:e=e==null?e:JSON.stringify(e)}return e},fromAttribute(e,t){let o=e;switch(t){case Boolean:o=e!==null;break;case Number:o=e===null?null:Number(e);break;case Object:case Array:try{o=JSON.parse(e)}catch{o=null}}return o}},we=(e,t)=>!Tn(e,t),ye={attribute:!0,type:String,converter:Ft,reflect:!1,useDefault:!1,hasChanged:we};Symbol.metadata??=Symbol("metadata"),Ct.litPropertyMetadata??=new WeakMap;var U=class extends HTMLElement{static addInitializer(t){this._$Ei(),(this.l??=[]).push(t)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(t,o=ye){if(o.state&&(o.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(t)&&((o=Object.create(o)).wrapped=!0),this.elementProperties.set(t,o),!o.noAccessor){let n=Symbol(),r=this.getPropertyDescriptor(t,n,o);r!==void 0&&Pn(this.prototype,t,r)}}static getPropertyDescriptor(t,o,n){let{get:r,set:i}=Hn(this.prototype,t)??{get(){return this[o]},set(s){this[o]=s}};return{get:r,set(s){let c=r?.call(this);i?.call(this,s),this.requestUpdate(t,c,n)},configurable:!0,enumerable:!0}}static getPropertyOptions(t){return this.elementProperties.get(t)??ye}static _$Ei(){if(this.hasOwnProperty(lt("elementProperties")))return;let t=On(this);t.finalize(),t.l!==void 0&&(this.l=[...t.l]),this.elementProperties=new Map(t.elementProperties)}static finalize(){if(this.hasOwnProperty(lt("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(lt("properties"))){let o=this.properties,n=[...Rn(o),...Ln(o)];for(let r of n)this.createProperty(r,o[r])}let t=this[Symbol.metadata];if(t!==null){let o=litPropertyMetadata.get(t);if(o!==void 0)for(let[n,r]of o)this.elementProperties.set(n,r)}this._$Eh=new Map;for(let[o,n]of this.elementProperties){let r=this._$Eu(o,n);r!==void 0&&this._$Eh.set(r,o)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(t){let o=[];if(Array.isArray(t)){let n=new Set(t.flat(1/0).reverse());for(let r of n)o.unshift(jt(r))}else t!==void 0&&o.push(jt(t));return o}static _$Eu(t,o){let n=o.attribute;return n===!1?void 0:typeof n=="string"?n:typeof t=="string"?t.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(t=>this.enableUpdating=t),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(t=>t(this))}addController(t){(this._$EO??=new Set).add(t),this.renderRoot!==void 0&&this.isConnected&&t.hostConnected?.()}removeController(t){this._$EO?.delete(t)}_$E_(){let t=new Map,o=this.constructor.elementProperties;for(let n of o.keys())this.hasOwnProperty(n)&&(t.set(n,this[n]),delete this[n]);t.size>0&&(this._$Ep=t)}createRenderRoot(){let t=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return xe(t,this.constructor.elementStyles),t}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(t=>t.hostConnected?.())}enableUpdating(t){}disconnectedCallback(){this._$EO?.forEach(t=>t.hostDisconnected?.())}attributeChangedCallback(t,o,n){this._$AK(t,n)}_$ET(t,o){let n=this.constructor.elementProperties.get(t),r=this.constructor._$Eu(t,n);if(r!==void 0&&n.reflect===!0){let i=(n.converter?.toAttribute!==void 0?n.converter:Ft).toAttribute(o,n.type);this._$Em=t,i==null?this.removeAttribute(r):this.setAttribute(r,i),this._$Em=null}}_$AK(t,o){let n=this.constructor,r=n._$Eh.get(t);if(r!==void 0&&this._$Em!==r){let i=n.getPropertyOptions(r),s=typeof i.converter=="function"?{fromAttribute:i.converter}:i.converter?.fromAttribute!==void 0?i.converter:Ft;this._$Em=r;let c=s.fromAttribute(o,i.type);this[r]=c??this._$Ej?.get(r)??c,this._$Em=null}}requestUpdate(t,o,n,r=!1,i){if(t!==void 0){let s=this.constructor;if(r===!1&&(i=this[t]),n??=s.getPropertyOptions(t),!((n.hasChanged??we)(i,o)||n.useDefault&&n.reflect&&i===this._$Ej?.get(t)&&!this.hasAttribute(s._$Eu(t,n))))return;this.C(t,o,n)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(t,o,{useDefault:n,reflect:r,wrapped:i},s){n&&!(this._$Ej??=new Map).has(t)&&(this._$Ej.set(t,s??o??this[t]),i!==!0||s!==void 0)||(this._$AL.has(t)||(this.hasUpdated||n||(o=void 0),this._$AL.set(t,o)),r===!0&&this._$Em!==t&&(this._$Eq??=new Set).add(t))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(o){Promise.reject(o)}let t=this.scheduleUpdate();return t!=null&&await t,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[r,i]of this._$Ep)this[r]=i;this._$Ep=void 0}let n=this.constructor.elementProperties;if(n.size>0)for(let[r,i]of n){let{wrapped:s}=i,c=this[r];s!==!0||this._$AL.has(r)||c===void 0||this.C(r,void 0,i,c)}}let t=!1,o=this._$AL;try{t=this.shouldUpdate(o),t?(this.willUpdate(o),this._$EO?.forEach(n=>n.hostUpdate?.()),this.update(o)):this._$EM()}catch(n){throw t=!1,this._$EM(),n}t&&this._$AE(o)}willUpdate(t){}_$AE(t){this._$EO?.forEach(o=>o.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(t)),this.updated(t)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(t){return!0}update(t){this._$Eq&&=this._$Eq.forEach(o=>this._$ET(o,this[o])),this._$EM()}updated(t){}firstUpdated(t){}};U.elementStyles=[],U.shadowRootOptions={mode:"open"},U[lt("elementProperties")]=new Map,U[lt("finalized")]=new Map,zn?.({ReactiveElement:U}),(Ct.reactiveElementVersions??=[]).push("2.1.2");var Zt=globalThis,$e=e=>e,Et=Zt.trustedTypes,ve=Et?Et.createPolicy("lit-html",{createHTML:e=>e}):void 0,Se="$lit$",F=`lit$${Math.random().toFixed(9).slice(2)}$`,Te="?"+F,In=`<${Te}>`,G=document,pt=()=>G.createComment(""),ut=e=>e===null||typeof e!="object"&&typeof e!="function",Xt=Array.isArray,Un=e=>Xt(e)||typeof e?.[Symbol.iterator]=="function",Vt=`[ 	
\f\r]`,ct=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,ke=/-->/g,Me=/>/g,W=RegExp(`>|${Vt}(?:([^\\s"'>=/]+)(${Vt}*=${Vt}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),Ae=/'/g,Ce=/"/g,Pe=/^(?:script|style|textarea|title)$/i,Yt=e=>(t,...o)=>({_$litType$:e,strings:t,values:o}),f=Yt(1),b=Yt(2),Mo=Yt(3),Q=Symbol.for("lit-noChange"),m=Symbol.for("lit-nothing"),Ee=new WeakMap,q=G.createTreeWalker(G,129);function He(e,t){if(!Xt(e)||!e.hasOwnProperty("raw"))throw Error("invalid template strings array");return ve!==void 0?ve.createHTML(t):t}var Dn=(e,t)=>{let o=e.length-1,n=[],r,i=t===2?"<svg>":t===3?"<math>":"",s=ct;for(let c=0;c<o;c++){let a=e[c],p,g,u=-1,l=0;for(;l<a.length&&(s.lastIndex=l,g=s.exec(a),g!==null);)l=s.lastIndex,s===ct?g[1]==="!--"?s=ke:g[1]!==void 0?s=Me:g[2]!==void 0?(Pe.test(g[2])&&(r=RegExp("</"+g[2],"g")),s=W):g[3]!==void 0&&(s=W):s===W?g[0]===">"?(s=r??ct,u=-1):g[1]===void 0?u=-2:(u=s.lastIndex-g[2].length,p=g[1],s=g[3]===void 0?W:g[3]==='"'?Ce:Ae):s===Ce||s===Ae?s=W:s===ke||s===Me?s=ct:(s=W,r=void 0);let d=s===W&&e[c+1].startsWith("/>")?" ":"";i+=s===ct?a+In:u>=0?(n.push(p),a.slice(0,u)+Se+a.slice(u)+F+d):a+F+(u===-2?c:d)}return[He(e,i+(e[o]||"<?>")+(t===2?"</svg>":t===3?"</math>":"")),n]},dt=class e{constructor({strings:t,_$litType$:o},n){let r;this.parts=[];let i=0,s=0,c=t.length-1,a=this.parts,[p,g]=Dn(t,o);if(this.el=e.createElement(p,n),q.currentNode=this.el.content,o===2||o===3){let u=this.el.content.firstChild;u.replaceWith(...u.childNodes)}for(;(r=q.nextNode())!==null&&a.length<c;){if(r.nodeType===1){if(r.hasAttributes())for(let u of r.getAttributeNames())if(u.endsWith(Se)){let l=g[s++],d=r.getAttribute(u).split(F),k=/([.?@])?(.*)/.exec(l);a.push({type:1,index:i,name:k[2],strings:d,ctor:k[1]==="."?Wt:k[1]==="?"?qt:k[1]==="@"?Gt:tt}),r.removeAttribute(u)}else u.startsWith(F)&&(a.push({type:6,index:i}),r.removeAttribute(u));if(Pe.test(r.tagName)){let u=r.textContent.split(F),l=u.length-1;if(l>0){r.textContent=Et?Et.emptyScript:"";for(let d=0;d<l;d++)r.append(u[d],pt()),q.nextNode(),a.push({type:2,index:++i});r.append(u[l],pt())}}}else if(r.nodeType===8)if(r.data===Te)a.push({type:2,index:i});else{let u=-1;for(;(u=r.data.indexOf(F,u+1))!==-1;)a.push({type:7,index:i}),u+=F.length-1}i++}}static createElement(t,o){let n=G.createElement("template");return n.innerHTML=t,n}};function J(e,t,o=e,n){if(t===Q)return t;let r=n!==void 0?o._$Co?.[n]:o._$Cl,i=ut(t)?void 0:t._$litDirective$;return r?.constructor!==i&&(r?._$AO?.(!1),i===void 0?r=void 0:(r=new i(e),r._$AT(e,o,n)),n!==void 0?(o._$Co??=[])[n]=r:o._$Cl=r),r!==void 0&&(t=J(e,r._$AS(e,t.values),r,n)),t}var Kt=class{constructor(t,o){this._$AV=[],this._$AN=void 0,this._$AD=t,this._$AM=o}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(t){let{el:{content:o},parts:n}=this._$AD,r=(t?.creationScope??G).importNode(o,!0);q.currentNode=r;let i=q.nextNode(),s=0,c=0,a=n[0];for(;a!==void 0;){if(s===a.index){let p;a.type===2?p=new ht(i,i.nextSibling,this,t):a.type===1?p=new a.ctor(i,a.name,a.strings,this,t):a.type===6&&(p=new Qt(i,this,t)),this._$AV.push(p),a=n[++c]}s!==a?.index&&(i=q.nextNode(),s++)}return q.currentNode=G,r}p(t){let o=0;for(let n of this._$AV)n!==void 0&&(n.strings!==void 0?(n._$AI(t,n,o),o+=n.strings.length-2):n._$AI(t[o])),o++}},ht=class e{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(t,o,n,r){this.type=2,this._$AH=m,this._$AN=void 0,this._$AA=t,this._$AB=o,this._$AM=n,this.options=r,this._$Cv=r?.isConnected??!0}get parentNode(){let t=this._$AA.parentNode,o=this._$AM;return o!==void 0&&t?.nodeType===11&&(t=o.parentNode),t}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(t,o=this){t=J(this,t,o),ut(t)?t===m||t==null||t===""?(this._$AH!==m&&this._$AR(),this._$AH=m):t!==this._$AH&&t!==Q&&this._(t):t._$litType$!==void 0?this.$(t):t.nodeType!==void 0?this.T(t):Un(t)?this.k(t):this._(t)}O(t){return this._$AA.parentNode.insertBefore(t,this._$AB)}T(t){this._$AH!==t&&(this._$AR(),this._$AH=this.O(t))}_(t){this._$AH!==m&&ut(this._$AH)?this._$AA.nextSibling.data=t:this.T(G.createTextNode(t)),this._$AH=t}$(t){let{values:o,_$litType$:n}=t,r=typeof n=="number"?this._$AC(t):(n.el===void 0&&(n.el=dt.createElement(He(n.h,n.h[0]),this.options)),n);if(this._$AH?._$AD===r)this._$AH.p(o);else{let i=new Kt(r,this),s=i.u(this.options);i.p(o),this.T(s),this._$AH=i}}_$AC(t){let o=Ee.get(t.strings);return o===void 0&&Ee.set(t.strings,o=new dt(t)),o}k(t){Xt(this._$AH)||(this._$AH=[],this._$AR());let o=this._$AH,n,r=0;for(let i of t)r===o.length?o.push(n=new e(this.O(pt()),this.O(pt()),this,this.options)):n=o[r],n._$AI(i),r++;r<o.length&&(this._$AR(n&&n._$AB.nextSibling,r),o.length=r)}_$AR(t=this._$AA.nextSibling,o){for(this._$AP?.(!1,!0,o);t!==this._$AB;){let n=$e(t).nextSibling;$e(t).remove(),t=n}}setConnected(t){this._$AM===void 0&&(this._$Cv=t,this._$AP?.(t))}},tt=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(t,o,n,r,i){this.type=1,this._$AH=m,this._$AN=void 0,this.element=t,this.name=o,this._$AM=r,this.options=i,n.length>2||n[0]!==""||n[1]!==""?(this._$AH=Array(n.length-1).fill(new String),this.strings=n):this._$AH=m}_$AI(t,o=this,n,r){let i=this.strings,s=!1;if(i===void 0)t=J(this,t,o,0),s=!ut(t)||t!==this._$AH&&t!==Q,s&&(this._$AH=t);else{let c=t,a,p;for(t=i[0],a=0;a<i.length-1;a++)p=J(this,c[n+a],o,a),p===Q&&(p=this._$AH[a]),s||=!ut(p)||p!==this._$AH[a],p===m?t=m:t!==m&&(t+=(p??"")+i[a+1]),this._$AH[a]=p}s&&!r&&this.j(t)}j(t){t===m?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,t??"")}},Wt=class extends tt{constructor(){super(...arguments),this.type=3}j(t){this.element[this.name]=t===m?void 0:t}},qt=class extends tt{constructor(){super(...arguments),this.type=4}j(t){this.element.toggleAttribute(this.name,!!t&&t!==m)}},Gt=class extends tt{constructor(t,o,n,r,i){super(t,o,n,r,i),this.type=5}_$AI(t,o=this){if((t=J(this,t,o,0)??m)===Q)return;let n=this._$AH,r=t===m&&n!==m||t.capture!==n.capture||t.once!==n.once||t.passive!==n.passive,i=t!==m&&(n===m||r);r&&this.element.removeEventListener(this.name,this,n),i&&this.element.addEventListener(this.name,this,t),this._$AH=t}handleEvent(t){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,t):this._$AH.handleEvent(t)}},Qt=class{constructor(t,o,n){this.element=t,this.type=6,this._$AN=void 0,this._$AM=o,this.options=n}get _$AU(){return this._$AM._$AU}_$AI(t){J(this,t)}};var Bn=Zt.litHtmlPolyfillSupport;Bn?.(dt,ht),(Zt.litHtmlVersions??=[]).push("3.3.3");var Re=(e,t,o)=>{let n=o?.renderBefore??t,r=n._$litPart$;if(r===void 0){let i=o?.renderBefore??null;n._$litPart$=r=new ht(t.insertBefore(pt(),i),i,void 0,o??{})}return r._$AI(e),r};var Jt=globalThis,R=class extends U{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let t=super.createRenderRoot();return this.renderOptions.renderBefore??=t.firstChild,t}update(t){let o=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(t),this._$Do=Re(o,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return Q}};R._$litElement$=!0,R.finalized=!0,Jt.litElementHydrateSupport?.({LitElement:R});var jn=Jt.litElementPolyfillSupport;jn?.({LitElement:R});(Jt.litElementVersions??=[]).push("4.2.2");var mt="pond_heatpump_price_planner",gt=["heat_pump","thermostat","plan","figures","switches","model"],Le=["water_in","water_out","air_in","air_out","power","liquid","gas","fan","flow","compressor","pump_speed","pump_power","pump_fault"],Oe=["auto","en","nl"];function Ne(e){let t=new Set;for(let o of Object.values(e.entities??{}))o.platform===mt&&o.device_id&&t.add(o.device_id);return[...t].sort((o,n)=>o.localeCompare(n))}function St(e,t){let o={};if(!t)return o;for(let n of Object.values(e.entities??{}))n.platform===mt&&n.device_id===t&&n.translation_key&&(o[n.translation_key]=n.entity_id);return o}function y(e){let t=typeof e=="number"?e:Number.parseFloat(String(e));return Number.isFinite(t)?t:null}function v(e,t,o){return new Intl.NumberFormat(o,{minimumFractionDigits:t,maximumFractionDigits:t,useGrouping:!1}).format(e)}function et(e,t,o="en"){return e===null?null:v(e,t,o)}function ft(e,t="en"){return e===null?null:Math.abs(e)>=1e3?`${v(e/1e3,2,t)} kW`:`${Math.round(e)} W`}function nt(e,t="en"){return e===null?null:`${v(e,1,t)} \xB0C`}function D(e,t,o=0,n="en"){return e===null?null:t?`${v(e,o,n)} ${t}`:v(e,o,n)}function V(e,t){return new Date(e).toLocaleTimeString(t,{hour:"2-digit",minute:"2-digit",hourCycle:"h23"})}function bt(e,t="en"){if(!e)return null;let o=new Date(e);return Number.isNaN(o.getTime())?null:V(o.getTime(),t)}function te(e,t=180,o=180,n=118){return{cx:t,cy:o,r:n,lo:e-3,hi:e+3}}function ot(e,t){return 135+270*Math.min(Math.max((t-e.lo)/(e.hi-e.lo),0),1)}function I(e,t,o=e.r){let n=t*Math.PI/180;return[e.cx+o*Math.cos(n),e.cy+o*Math.sin(n)]}function Tt(e,t,o,n=e.r){let[r,i]=I(e,t,n),[s,c]=I(e,o,n),a=o-t>180?1:0;return`M${r.toFixed(1)} ${i.toFixed(1)} A${n} ${n} 0 ${a} 1 ${s.toFixed(1)} ${c.toFixed(1)}`}function ze(e,t,o,n){if(e.length<2)return null;let r=e.map(l=>l.temp),i=Math.min(...r,t-o),s=Math.max(...r,t+o);if(s-i<.5){let l=(s+i)/2;i=l-.25,s=l+.25}let c=e[0].t,a=e[e.length-1].t,p=l=>n.x+(l-c)/(a-c)*n.w,g=l=>n.y+(s-l)/(s-i)*n.h;return{line:e.map((l,d)=>`${d?"L":"M"}${p(l.t).toFixed(1)} ${g(l.temp).toFixed(1)}`).join(" "),bandTop:g(t+o),bandBottom:g(t-o),target:g(t),lo:i,hi:s}}function Ie(e,t,o,n,r,i){let s=Math.atan2(o-e.cy,t-e.cx)*180/Math.PI;s<90&&(s+=360);let c=Math.min(Math.max((s-135)/270,0),1),a=e.lo+c*(e.hi-e.lo);return Pt(a,n,r,i)}function Pt(e,t,o,n){let r=Math.round(e/t)*t;return Number(Math.min(Math.max(r,o),n).toFixed(2))}var Vn=1e3,De=.1,Be=1,ee=.05,je={x:116,y:212,w:128,h:38},Z=class extends R{constructor(){super(...arguments);this.language="en";this._target=null;this._band=null;this._timers={};this._dragging=!1;this.onDown=o=>{this._dragging=!0,o.currentTarget.setPointerCapture?.(o.pointerId),this.setTarget(this.pointerTemp(o))};this.onMove=o=>{this._dragging&&this.setTarget(this.pointerTemp(o))};this.onUp=()=>{this._dragging=!1}}get target(){return this._target??this.model.target}get band(){return this._band??this.model.band}emit(o,n){clearTimeout(this._timers[o]),this._timers[o]=setTimeout(()=>{this.dispatchEvent(new CustomEvent(o,{detail:{value:n},bubbles:!0,composed:!0})),o==="set-target"?this._target=null:this._band=null},Vn)}setTarget(o){let n=this.model;this._target=Pt(o,n.step,n.min,n.max),this.emit("set-target",this._target)}setBand(o){this._band=Pt(o,ee,De,Be),this.emit("set-band",this._band)}pointerTemp(o){let r=o.currentTarget.closest("svg").getBoundingClientRect(),i=(o.clientX-r.left)/r.width*360,s=(o.clientY-r.top)/r.height*360;return Ie(te(this.model.target),i,s,this.model.step,this.model.min,this.model.max)}onKey(o,n){let r=o.key==="ArrowUp"||o.key==="ArrowRight"?1:o.key==="ArrowDown"||o.key==="ArrowLeft"?-1:0;r&&(o.preventDefault(),n==="target"?this.setTarget(this.target+r*this.model.step):this.setBand(this.band+r*ee))}onSlider(o){this.setBand(Number(o.target.value))}disconnectedCallback(){super.disconnectedCallback(),Object.values(this._timers).forEach(o=>clearTimeout(o))}render(){let o=this.model,n=this.t,r=this.target,i=this.band,s=te(o.target),c=[];for(let w=Math.ceil(s.lo);w<=Math.floor(s.hi);w++){let C=ot(s,w),[P,L]=I(s,C,s.r+11),[K,B]=I(s,C,s.r+17),[x,h]=I(s,C,s.r+30);c.push(b`<line x1=${P} y1=${L} x2=${K} y2=${B} class="tick"/>
        <text x=${x} y=${h+4} class="tick-label" text-anchor="middle">${w}</text>`)}let[a,p]=I(s,ot(s,r)),g=b``;if(o.pond!==null){let w=ot(s,o.pond),C=I(s,w,s.r-12),P=I(s,w-4,s.r-26),L=I(s,w+4,s.r-26);g=b`<polygon class="pond-marker" points="${C.join(",")} ${P.join(",")} ${L.join(",")}"/>`}let u=[o.heating===null?null:n(o.heating?"heating":"idle"),o.mode?n(o.mode):null,o.position?n(o.position):null].filter(Boolean),l=ze(o.history,r,i,je),d=je,k=l?b`<g class="spark" role="img" aria-label=${n("history_24h")}>
          <rect x=${d.x} y=${Math.max(l.bandTop,d.y)} width=${d.w}
            height=${Math.max(Math.min(l.bandBottom,d.y+d.h)-Math.max(l.bandTop,d.y),0)} class="spark-band"/>
          <line x1=${d.x} x2=${d.x+d.w} y1=${l.target} y2=${l.target} class="spark-target"/>
          <path d=${l.line} class="spark-line"/>
          <text x=${d.x} y=${d.y+d.h+11} class="spark-label">−24 h</text>
          <text x=${d.x+d.w} y=${d.y+d.h+11} class="spark-label" text-anchor="end">${n("now")}</text>
          <text x=${d.x-4} y=${d.y+4} class="spark-label" text-anchor="end">${v(l.hi,1,this.language)}</text>
          <text x=${d.x-4} y=${d.y+d.h} class="spark-label" text-anchor="end">${v(l.lo,1,this.language)}</text>
        </g>`:b``;return f`
      <div class="wrap">
        <svg viewBox="0 0 360 330" class="gauge">
          <path d=${Tt(s,135,405)} class="ring"/>
          <path d=${Tt(s,ot(s,r-i),ot(s,r+i))} class="band"/>
          ${c}
          ${g}
          <circle cx=${a} cy=${p} r="12" class="handle" tabindex="0" role="slider"
            aria-label=${n("target")} aria-valuemin=${o.min} aria-valuemax=${o.max} aria-valuenow=${r}
            @pointerdown=${this.onDown} @pointermove=${this.onMove} @pointerup=${this.onUp}
            @keydown=${w=>this.onKey(w,"target")}/>
          <path d=${Tt(s,135,405)} class="hit"
            @pointerdown=${this.onDown} @pointermove=${this.onMove} @pointerup=${this.onUp}/>
          <text x="180" y="140" class="caption" text-anchor="middle">${n("pond")}</text>
          <text x="180" y="178" class="pond" text-anchor="middle">${o.pond===null?"\u2013":`${v(o.pond,1,this.language)} \xB0C`}</text>
          <text x="180" y="200" class="status ${o.position??""}" text-anchor="middle">${u.join(" \xB7 ")}</text>
          ${k}
        </svg>
        <div class="stepper" style="--window:${3}">
          <span class="caption">${n("target")}</span>
          <button @click=${()=>this.setTarget(r-o.step)} aria-label="−">−</button>
          <span class="number">${v(r,1,this.language)} °C</span>
          <button @click=${()=>this.setTarget(r+o.step)} aria-label="+">+</button>
        </div>
        ${o.bandEntity===null?m:f`
          <div class="band-slider">
            <span class="caption">${n("band")}</span>
            <span class="number">± ${v(i,2,this.language)} °C</span>
            <input type="range" min=${De} max=${Be} step=${ee} .value=${String(i)}
              aria-label=${n("band")} @input=${this.onSlider} @keydown=${w=>this.onKey(w,"band")}/>
          </div>`}
      </div>`}};Z.properties={model:{attribute:!1},t:{attribute:!1},language:{},_target:{state:!0},_band:{state:!0}},Z.styles=N`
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
  `;var Fe=`M-98 394 q20 -7 40 0 ${"t40 0 ".repeat(19)}V458 H-98 Z`,Ve=`M-98 400 q20 5 40 0 ${"t40 0 ".repeat(19)}V458 H-98 Z`;function S(e,t,o,n="label",r="start",i=""){return o===null?m:b`<text x=${e} y=${t} class=${n} text-anchor=${r} style=${i}>${o}</text>`}function Kn(){return b`
    <path d="M60 380 H580 V450 Q580 460 570 460 H70 Q60 460 60 450 Z" class="tub"/>
    <clipPath id="phpc-tub"><path d="M61 381 H579 V450 Q579 459 570 459 H70 Q61 459 61 450 Z"/></clipPath>
    <g clip-path="url(#phpc-tub)">
      <path class="wave" d=${Fe}/><path class="wave2" d=${Ve}/>
      ${Wn()}
    </g>`}function Wn(){return b`
    <g class="koi" transform="translate(150 436) scale(0.2)">
      <path class="koi-body" d="M0 0 C 14 -52 110 -66 200 -26 L 262 -52 L 246 0 L 262 52 L 200 26 C 110 66 14 52 0 0 Z"/>
      <path class="koi-patch" d="M70 -46 C 100 -52 140 -44 160 -30 C 140 -10 100 -10 76 -22 Z"/>
      <path class="koi-patch" d="M150 24 C 170 20 190 22 200 26 C 186 40 164 42 150 24 Z"/>
      <path class="koi-fin" d="M96 -54 C 120 -78 160 -74 180 -36 C 150 -46 124 -52 96 -54 Z"/>
      <circle cx="38" cy="-14" r="7" fill="#111"/>
    </g>`}function qn(){return b`
    <rect x="60" y="380" width="520" height="80" class="tub"/>
    <clipPath id="phpc-tub"><rect x="61" y="381" width="518" height="78"/></clipPath>
    <g clip-path="url(#phpc-tub)">
      <path class="wave" d=${Fe}/><path class="wave2" d=${Ve}/>
    </g>
    <g class="ring" transform="translate(190 394)">
      <ellipse rx="20" ry="8" class="ring-band"/><ellipse rx="20" ry="8" class="ring-stripes"/>
    </g>
    <path d="M52 376 H588" class="tiles"/>
    <g class="ladder">
      <path d="M490 440 V372 Q490 362 500 362"/><path d="M504 440 V372 Q504 362 514 362"/>
      <path d="M490 392 H504 M490 408 H504 M490 424 H504"/>
    </g>`}function Ke(e,t){let o=n=>n?"on":"";return b`
  <svg viewBox="0 0 640 480" role="img" aria-label=${t("heat_pump")} class="illustration">
    <g class="air ${o(e.fan)}">
      <path d="M40 122 H160"/><path d="M40 142 H160"/><path d="M472 122 H600"/><path d="M472 142 H600"/>
    </g>
    <polygon points="160,116 172,132 160,148" class="arrow"/>
    <polygon points="600,116 612,132 600,148" class="arrow"/>
    ${S(40,104,e.airIn===null?null:t("air_in"))}
    ${S(40,170,e.airIn,"value")}
    ${S(520,104,e.airOut===null?null:t("air_out"))}
    ${S(520,170,e.airOut,"value")}

    <g class="legend" transform="translate(40 210)">
      <line x1="0" y1="0" x2="18" y2="0" class="hotgas-line"/><text x="24" y="4">${t("hot_gas")}</text>
      <line x1="0" y1="16" x2="18" y2="16" class="liquid-line"/><text x="24" y="20">${t("liquid")}</text>
      <line x1="0" y1="32" x2="18" y2="32" class="suction-line"/><text x="24" y="36">${t("suction_gas")}</text>
    </g>

    <rect class="housing" x="176" y="40" width="288" height="240" rx="14"/>
    <text x="192" y="58" class="label">${t("heat_pump")}</text>
    ${e.mode===null?m:b`
      <rect class="badge ${e.mode}" x=${e.mode==="boost_low"?386:398} y="48" width=${e.mode==="boost_low"?78:54} height="22" rx="11"/>
      <text x="425" y="64" class="badge-text" text-anchor="middle">${t(e.mode).toUpperCase()}</text>`}

    <rect class="hx" x="252" y="196" width="136" height="48" rx="8"/>
    <polyline class="coil" points="366,206 350,230 334,206 318,230 302,206 286,230 274,206"/>
    <text x="320" y="190" class="label" text-anchor="middle">${t("heat_exchanger")}</text>
    ${S(320,258,e.thermal===null?null:t("thermal"),"label","middle")}
    ${S(320,274,e.thermal,"small","middle")}

    <g class="refrigerant ${o(e.compressor)}">
      <path class="rpipe" d="M196 86 V74 H378 V86"/><path class="rflow suction" d="M196 86 V74 H378 V86"/>
      <path class="rpipe" d="M404 122 H420 V206 H366"/><path class="rflow hotgas" d="M404 122 H420 V206 H366"/>
      <path class="rpipe" d="M274 206 H262 V188 H196 V178"/><path class="rflow liquid" d="M274 206 H262 V188 H196 V178"/>
    </g>
    <g transform="translate(228 188)" class="valve">
      <polygon points="-9,-7 -9,7 0,0"/><polygon points="9,-7 9,7 0,0"/>
    </g>
    ${S(424,150,e.gas===null?null:t("gas"),"label hot")}
    ${S(424,166,e.gas,"tiny hot")}
    ${S(246,208,e.liquid===null?null:t("liquid"),"label warmtext","end")}
    ${S(246,223,e.liquid,"small warmtext","end")}

    <rect class="evaporator" x="188" y="86" width="16" height="92" rx="3"/>
    <path class="fins" d="M188 98 H204 M188 110 H204 M188 122 H204 M188 134 H204 M188 146 H204 M188 158 H204 M188 170 H204"/>
    <text transform="translate(214 132) rotate(-90)" class="tiny-label" text-anchor="middle">${t("evaporator")}</text>

    <circle class="fan-ring" cx="274" cy="132" r="48"/>
    <g class="fan ${o(e.fan)}">
      <path d="M274 132 C274 104 291 89 304 95 C298 112 285 123 274 132 Z"/>
      <path d="M274 132 C302 132 317 149 311 162 C294 156 283 143 274 132 Z"/>
      <path d="M274 132 C274 160 257 175 244 169 C250 152 263 141 274 132 Z"/>
      <path d="M274 132 C246 132 231 115 237 102 C254 108 265 121 274 132 Z"/>
      <circle cx="274" cy="132" r="7" class="hub"/>
    </g>

    <rect class="comp-body" x="352" y="86" width="52" height="72" rx="10"/>
    <rect class="cylinder" x="363" y="98" width="30" height="48" rx="3"/>
    <g class="piston ${o(e.compressor)}">
      <rect x="365" y="126" width="26" height="10" rx="2" class="piston-head"/>
      <rect x="375" y="136" width="6" height="12" class="piston-rod"/>
    </g>
    <text x="378" y="172" class="label" text-anchor="middle">${t("compressor")}</text>

    ${e.electrical===null?m:b`
      <path class="cord" d="M464 250 C496 250 512 272 548 270"/>
      <rect x="546" y="262" width="16" height="16" rx="3" class="plug"/>
      <rect x="562" y="266" width="6" height="2.5" class="pin"/><rect x="562" y="271.5" width="6" height="2.5" class="pin"/>
      <rect x="570" y="248" width="44" height="44" rx="8" class="socket"/>
      <circle cx="592" cy="270" r="13" class="socket-face"/>
      <circle cx="586" cy="270" r="2.5" class="hole"/><circle cx="598" cy="270" r="2.5" class="hole"/>
      <text x="592" y="308" class="label" text-anchor="middle">${t("electrical")}</text>
      <text x="592" y="324" class="value" text-anchor="middle">${e.electrical}</text>`}

    <g class="water ${o(e.flow)}">
      <path class="pipe" d="M100 380 V312 H230 V236 H252"/><path class="flow cold" d="M100 380 V312 H230 V236 H252"/>
      <path class="pipe" d="M388 236 H410 V312 H540 V380"/><path class="flow warm" d="M388 236 H410 V312 H540 V380"/>
    </g>
    <polygon points="533,366 547,366 540,380" class="warm-arrow"/>
    ${S(242,300,e.waterIn===null?null:t("water_in"))}
    ${S(242,318,e.waterIn,"value")}
    ${S(398,300,e.waterOut===null?null:t("water_out"),"label","end")}
    ${S(398,318,e.waterOut,"value","end")}

    <g class="pump ${e.pump}" transform="translate(160 312)">
      <circle class="pump-body" r="20"/><polygon class="pump-tri" points="-11,-15 -11,15 17,0"/>
    </g>
    <text x="160" y="348" class="label" text-anchor="middle">${t("pump")} · ${t(e.pump)}</text>
    ${S(160,364,e.pumpText,"small","middle")}

    ${e.waterType==="pool"?qn():Kn()}
    <text x="320" y="438" class="label" text-anchor="middle">${t("pond")}</text>
    ${S(320,422,e.pond,"pond-temp","middle")}
  </svg>`}var We=N`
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
`;function qe(e){return e>=900?"wide":e>=560?"medium":"narrow"}function Ge(e){return e==="wide"?3:e==="medium"?2:1}var Gn={narrow:{heat_pump:1,thermostat:1,plan:1,side:1,model:1},medium:{heat_pump:1,thermostat:1,plan:2,side:1,model:1},wide:{heat_pump:1,thermostat:1,plan:3,side:1,model:3}};function Qe(e,t){return Gn[e][t]}function Ze(e){return e==="wide"?1200:e==="medium"?900:600}var Xe={columns:"full",min_columns:6,rows:"auto"};var Ye={pond:"pond",heat_pump:"HEAT PUMP",air_in:"air in",air_out:"air out",water_in:"water in",water_out:"water out",evaporator:"evaporator",compressor:"compressor",heat_exchanger:"heat exchanger",thermal:"thermal",electrical:"electrical",gas:"gas",liquid:"liquid",hot_gas:"hot gas",suction_gas:"suction gas",pump:"pump",running:"running",fault:"fault",off:"off",low:"low",high:"high",boost_low:"Boost low",boost:"boost",target:"target",band:"band",heating:"heating",idle:"idle",in_band:"in band",above_band:"above band",below_band:"below band",next_start:"next start",next_stop:"next stop",controlling:"controlling",dry_run:"dry run",planned_cost:"planned cost 24 h",planned_energy:"planned electricity 24 h",expensive_share:"in expensive quarters",cop:"COP",heat_loss:"heat loss",thermal_power:"thermal power",insulation_cover:"insulation cover",control:"control the heat pump",model:"Model",cooling_open:"Cooling without cover",cooling_cover:"Cooling with cover",estimate:"estimate",cover_saves:"Cover saves",heating_low:"heating rate low",heating_high:"heating rate high",heating_boost_low:"heating rate boost low",heating_boost:"heating rate boost",prediction_error:"prediction error",learned:"learned",efficiency:"Efficiency",cop_by_lift:"COP by power state and \u0394T",cooling_by_lift:"Cooling by \u0394T (K/day)",cop_total:"total",hour_unit:"h",lift_explanation:"\u0394T = water temperature \u2212 outdoor temperature: how far the heat pump has to lift the heat. The smaller \u0394T, the higher the COP.",cop_cell_tip:"{hours} {unit} \xB7 mean \u0394T {lift} K",cop_too_few:"too few hours for the fit",plan:"Plan",price:"price",now:"now",known_prices:"known prices",legend_pond:"pond temperature (predicted)",legend_measured:"pond temperature (measured)",tip_measured:"measured",tip_predicted:"predicted",tip_mode:"mode",tip_forecast:"forecast",tip_expensive:"expensive quarter",tip_solar:"solar surplus",legend_expensive:"expensive quarters",legend_solar:"solar surplus",legend_forecast:"forecast prices from",no_plan_yet:"No plan yet",plan_title:"Plan:",history_24h:"pond temperature, last 24 hours",reason_no_pond_temperature:"waiting for the pond temperature",reason_no_plan:"the planner could not make a plan",reason_unavailable:"the planner is not available",reason_other:"waiting for the next planning cycle",no_device:"Choose a planner device in the card editor.",plan_summary:"Plan: {parts}.",device:"Planner device",hours:"Width of the plan chart (hours, ending at the last known price)",sections:"Sections",language:"Language",language_auto:"Follow the integration",language_en:"English",language_nl:"Nederlands"},Qn={pond:"vijver",heat_pump:"WARMTEPOMP",air_in:"lucht in",air_out:"lucht uit",water_in:"water in",water_out:"water uit",evaporator:"verdamper",compressor:"compressor",heat_exchanger:"warmtewisselaar",thermal:"thermisch",electrical:"elektrisch",gas:"gas",liquid:"vloeistof",hot_gas:"heet gas",suction_gas:"zuiggas",pump:"pomp",running:"in bedrijf",fault:"storing",off:"uit",low:"laag",high:"hoog",boost_low:"Boost laag",boost:"boost",target:"streefwaarde",band:"band",heating:"verwarmt",idle:"rust",in_band:"binnen band",above_band:"boven band",below_band:"onder band",next_start:"volgende start",next_stop:"volgende stop",controlling:"stuurt aan",dry_run:"alleen plannen",planned_cost:"geplande kosten 24 u",planned_energy:"gepland stroomverbruik 24 u",expensive_share:"in dure kwartieren",cop:"COP",heat_loss:"warmteverlies",thermal_power:"thermisch vermogen",insulation_cover:"isolatiekap",control:"warmtepomp aansturen",model:"Model",cooling_open:"Afkoeling zonder kap",cooling_cover:"Afkoeling met kap",estimate:"schatting",cover_saves:"Kap bespaart",heating_low:"opwarmsnelheid laag",heating_high:"opwarmsnelheid hoog",heating_boost_low:"opwarmsnelheid boost laag",heating_boost:"opwarmsnelheid boost",prediction_error:"voorspelfout",learned:"geleerd",efficiency:"Rendement",cop_by_lift:"COP per vermogen en \u0394T",cooling_by_lift:"Afkoeling per \u0394T (K/dag)",cop_total:"totaal",hour_unit:"u",lift_explanation:"\u0394T = watertemperatuur \u2212 buitentemperatuur: hoe ver de warmtepomp de warmte omhoog moet pompen. Hoe kleiner \u0394T, hoe hoger de COP.",cop_cell_tip:"{hours} {unit} \xB7 gemiddelde \u0394T {lift} K",cop_too_few:"te weinig uren voor de fit",plan:"Plan",price:"prijs",now:"nu",known_prices:"bekende prijzen",legend_pond:"vijvertemperatuur (voorspeld)",legend_measured:"vijvertemperatuur (gemeten)",tip_measured:"gemeten",tip_predicted:"voorspeld",tip_mode:"stand",tip_forecast:"verwacht",tip_expensive:"duur kwartier",tip_solar:"zonne-overschot",legend_expensive:"dure kwartieren",legend_solar:"zonne-overschot",legend_forecast:"verwachte prijzen vanaf",no_plan_yet:"Nog geen plan",plan_title:"Plan:",history_24h:"vijvertemperatuur, afgelopen 24 uur",reason_no_pond_temperature:"wacht op de vijvertemperatuur",reason_no_plan:"de planner kon geen plan maken",reason_unavailable:"de planner is niet beschikbaar",reason_other:"wacht op de volgende planningsronde",no_device:"Kies een planner-apparaat in de kaarteditor.",plan_summary:"Plan: {parts}.",device:"Planner-apparaat",hours:"Breedte van de plangrafiek (uren, tot de laatste bekende prijs)",sections:"Blokken",language:"Taal",language_auto:"Volg de integratie",language_en:"English",language_nl:"Nederlands"},Zn={pond:"pool",legend_pond:"pool temperature (predicted)",legend_measured:"pool temperature (measured)",history_24h:"pool temperature, last 24 hours",reason_no_pond_temperature:"waiting for the pool temperature"},Xn={pond:"zwembad",legend_pond:"zwembadtemperatuur (voorspeld)",legend_measured:"zwembadtemperatuur (gemeten)",history_24h:"zwembadtemperatuur, afgelopen 24 uur",reason_no_pond_temperature:"wacht op de zwembadtemperatuur"};function tn(e){return e==="pool"?"pool":"pond"}function Rt(e,t="pond"){let o=(e??"en").toLowerCase().startsWith("nl"),n=o?Qn:Ye,r=t==="pool"?o?Xn:Zn:{};return(i,s)=>{let c=r[i]??n[i]??Ye[i]??i;for(let[a,p]of Object.entries(s??{}))c=c.replace(`{${a}}`,String(p));return c}}var Je=["en","nl"];function Lt(e,t,o){return e.language&&Je.includes(e.language)?e.language:typeof t=="string"&&Je.includes(t)?t:o??"en"}var _=900*1e3,Yn=1800*1e3;function Jn(e,t,o){let n=o*36e5,r=Math.ceil(t/_)*_,i=Math.floor(e/_)*_;return r-n>i?{start:i,end:i+n}:{start:r-n,end:r}}function to(e,t){let o=e.history.filter(n=>n.t>=t&&n.t<=e.now);return e.pond!==null&&o.push({t:e.now,temp:e.pond}),o}function eo(e,t){let o=e.quarters[0].t;return e.history.map(n=>({t:n.t-_,mode:n.mode??null,price:n.price??null})).filter(n=>n.t>=t&&n.t<o&&(n.mode!==null||n.price!==null))}function en(e,t){if(!e.length)return 0;let o=(e.length-1)*t,n=Math.floor(o),r=Math.ceil(o);return e[n]+(e[r]-e[n])*(o-n)}function nn(e,t,o=6){let n=new Date(e);n.setMinutes(0,0,0),n.getTime()<e&&n.setHours(n.getHours()+1);let r=[];for(;n.getTime()<t;n.setHours(n.getHours()+1))n.getHours()%o===0&&r.push({t:n.getTime(),midnight:n.getHours()===0});return r}function Ot(e,t,o,n=28){let r=e.quarters,{start:i,end:s}=Jn(e.now,r[r.length-1].t+_,e.hours),c=to(e,i),a=r.map(x=>x.temp).concat(c.map(x=>x.temp),[e.target-e.band,e.target+e.band]),p=Math.floor((Math.min(...a)-.1)*10)/10,g=Math.ceil((Math.max(...a)+.1)*10)/10,u=eo(e,i),l=r.map(x=>x.price).concat(u.flatMap(x=>x.price===null?[]:[x.price])),d=Math.min(...l),k=Math.max(...l)===d?d+.01:Math.max(...l),w=r.map((x,h)=>{let E=r.slice(Math.floor(h/96)*96,Math.floor(h/96)*96+96).map(H=>H.price);return r[h].price>en([...E].sort((H,j)=>H-j),.75)}),C=96*_,P=x=>Math.floor((x-r[0].t)/C),L=u.map(x=>{if(x.price===null)return!1;let h=u.filter(E=>E.price!==null&&P(E.t)===P(x.t)).map(E=>E.price);return x.price>en(h.sort((E,H)=>E-H),.75)}),K=r.find(x=>!x.known),B=o-n*2;return{x:x=>n+(x-i)/(s-i)*(t-n*2),t:x=>i+(x-n)/(t-n*2)*(s-i),yTemp:x=>n+(1-(x-p)/(g-p))*B,yPrice:x=>n+(1-(x-d)/(k-d))*B,tempMin:p,tempMax:g,priceMin:d,priceMax:k,start:i,end:s,measured:c,expensive:w,past:u,pastExpensive:L,knownUntil:K?K.t:null}}function on(e,t){let o=[...t.past,...e.quarters].filter(r=>r.t>=t.start&&r.t<t.end),n=null;return o.flatMap(r=>{if(r.price===null)return[];let i=n===null||r.t!==n+_?"M":"L";return n=r.t,[`${i}${t.x(r.t).toFixed(1)} ${t.yPrice(r.price).toFixed(1)} H${t.x(r.t+_).toFixed(1)}`]}).join(" ")}function rn(e){let t=null;return e.measured.map(o=>{let n=t===null||o.t-t>Yn?"M":"L";return t=o.t,`${n}${e.x(o.t).toFixed(1)} ${e.yTemp(o.temp).toFixed(1)}`}).join(" ")}function sn(e,t){let o=e.quarters.filter(n=>n.t+_>e.now&&n.t>=t.start).map(n=>[t.x(n.t+_),t.yTemp(n.temp)]);return e.pond!==null&&e.now>=t.start&&o.unshift([t.x(e.now),t.yTemp(e.pond)]),o.map(([n,r],i)=>`${i?"L":"M"}${n.toFixed(1)} ${r.toFixed(1)}`).join(" ")}function an(e,t){let o=Math.floor(e.t(t)/_)*_;return Math.min(Math.max(o,e.start),e.end-_)}function ln(e,t,o){let n={t:o,temp:null,measured:!1,mode:null,price:null,known:!0,expensive:!1,surplus:null},r=e.quarters.findIndex(i=>i.t===o);if(r>=0){let i=e.quarters[r];return{...n,temp:i.temp,mode:i.mode,price:i.price,known:i.known,expensive:t.expensive[r],surplus:i.surplus}}if(o<e.now){let i=t.past.findIndex(p=>p.t===o),s=i>=0?{mode:t.past[i].mode,price:t.past[i].price,expensive:t.pastExpensive[i]}:{},c=o+_,a=t.measured.filter(p=>Math.abs(p.t-c)<=_/2);if(a.length){let p=a.reduce((g,u)=>Math.abs(u.t-c)<Math.abs(g.t-c)?u:g,a[0]);return{...n,...s,temp:p.temp,measured:!0}}return{...n,...s}}return n}function no(e){let t=[];for(let o of e){let n=t[t.length-1];n&&n.mode===o.mode?n.to=o.t+_:t.push({mode:o.mode,from:o.t,to:o.t+_})}return t}function cn(e,t,o="en"){let n=no(e.quarters).map(r=>`${t(r.mode)} ${V(r.from,o)}\u2013${V(r.to,o)}`);return t("plan_summary",{parts:n.join(", ")})}var ne=600,T=220,oo=70,pn=(e,t)=>new Date(e).toLocaleDateString(t,{weekday:"short",day:"numeric",month:"short"});function ro(e,t,o){let n=[`${pn(e.t,o)} ${V(e.t,o)}\u2013${V(e.t+_,o)}`];return e.temp!==null&&n.push(`${v(e.temp,2,o)} \xB0C ${t(e.measured?"tip_measured":"tip_predicted")}`),e.mode!==null&&n.push(`${t("tip_mode")}: ${t(e.mode)}`),e.price!==null&&n.push(`\u20AC ${v(e.price,3,o)}/kWh${e.known?"":` (${t("tip_forecast")})`}`),e.expensive&&n.push(t("tip_expensive")),e.surplus&&n.push(`${t("tip_solar")} ${v(e.surplus,1,o)} kW`),n}function io(e,t,o,n=ne,r=null,i=Ot(e,n,T)){let s=e.quarters,c=i.x(s[0].t+_)-i.x(s[0].t),a={off:0,low:.5,high:1,boost_low:.5,boost:1},p=s.map((h,E)=>{if(h.t<i.start||h.t>=i.end)return b``;let H=18*a[h.mode],j=i.expensive[E]?b`<rect x=${i.x(h.t)} y="28" width=${c} height=${T-56} class="expensive"/>`:b``,$t=h.surplus?b`<rect x=${i.x(h.t)} y=${T-26} width=${c} height="4" class="sun"/>`:b``;return b`${j}${$t}<rect x=${i.x(h.t)} y=${T-28-H} width=${c} height=${H} class="bar ${h.mode}"/>`}),g=i.past.map((h,E)=>{let H=i.pastExpensive[E]?b`<rect x=${i.x(h.t)} y="28" width=${c} height=${T-56} class="expensive"/>`:b``;if(h.mode===null)return H;let j=18*a[h.mode];return b`${H}<rect x=${i.x(h.t)} y=${T-28-j} width=${c} height=${j} class="bar past ${h.mode}"/>`}),u=on(e,i),l=i.yTemp(e.target+e.band),d=i.yTemp(e.target-e.band),k=Math.min(Math.max(i.x(e.now),28),n-28),w=nn(i.start,i.end),C=w.map(h=>b`<line x1=${i.x(h.t)} x2=${i.x(h.t)} y1="28" y2=${T-28} class=${h.midnight?"day":"grid"}/>`),P=w.map(h=>b`<text x=${i.x(h.t)} y=${T-8} class="axis" text-anchor="middle">${V(h.t,o)}</text>`),L=w.find(h=>h.midnight),B=[...L&&i.x(L.t)-28<oo?[]:[{t:i.start,x:28}],...w.filter(h=>h.midnight).map(h=>({t:h.t,x:i.x(h.t)}))].map(h=>b`<text x=${h.x+4} y="40" class="day-label">${pn(h.t,o)}</text>`),x=b``;if(r){let h=i.x(r.t+_/2),E=r.temp===null?b``:b`<circle cx=${i.x(r.t+_)} cy=${i.yTemp(r.temp)} r="4" class="hover-dot"/>`;x=b`<line x1=${h} x2=${h} y1="28" y2=${T-28} class="hair"/>${E}`}return b`
    <svg viewBox="0 0 ${n} ${T}" class="chart" role="img" aria-label=${cn(e,t,o)}>
      ${C}
      <rect x="28" y=${l} width=${n-56} height=${d-l} class="band"/>
      ${g}
      ${p}
      <line x1="28" x2=${n-28} y1=${i.yTemp(e.target)} y2=${i.yTemp(e.target)} class="target"/>
      <path d=${u} class="price"/>
      <path d=${rn(i)} class="measured"/>
      <path d=${sn(e,i)} class="temp"/>
      ${i.knownUntil===null?b``:b`<line x1=${i.x(i.knownUntil)} x2=${i.x(i.knownUntil)} y1="28" y2=${T-28} class="known"/>`}
      <line x1=${k} x2=${k} y1="20" y2=${T-28} class="now"/>
      <text x="4" y="20" class="axis">${v(i.tempMax,1,o)} °C</text>
      <text x="4" y=${T-30} class="axis">${v(i.tempMin,1,o)}</text>
      <text x=${n-4} y="20" class="axis" text-anchor="end">€ ${v(i.priceMax,2,o)}</text>
      <text x=${n-4} y=${T-30} class="axis" text-anchor="end">€ ${v(i.priceMin,2,o)}</text>
      ${P}
      ${B}
      ${x}
    </svg>`}var xt=class extends R{constructor(){super(...arguments);this.language="en";this.width=ne;this._hover=null;this.onPointer=o=>{let n=o.currentTarget.getBoundingClientRect();n.width&&(this._hover=an(this.scales,(o.clientX-n.left)/n.width*this.width))};this.onLeave=o=>{o.pointerType==="mouse"&&(this._hover=null)};this.onOutside=o=>{this._hover!==null&&!o.composedPath().includes(this)&&(this._hover=null)};this.onKey=o=>{let n=this.scales,r=this._hover??Math.floor(this.model.now/_)*_,i={ArrowLeft:r-_,ArrowRight:r+_,Home:n.start,End:n.end-_,Escape:null};if(!(o.key in i))return;o.preventDefault();let s=i[o.key];this._hover=s===null?null:Math.min(Math.max(s,n.start),n.end-_)}}createRenderRoot(){return this}get scales(){return Ot(this.model,this.width,T)}connectedCallback(){super.connectedCallback(),window.addEventListener("pointerdown",this.onOutside)}disconnectedCallback(){super.disconnectedCallback(),window.removeEventListener("pointerdown",this.onOutside)}render(){if(!this.model)return m;let o=this.scales,n=this._hover===null?null:ln(this.model,o,this._hover),r=n?ro(n,this.t,this.language):[],i=m;if(n){let s=o.x(n.t+_/2)/this.width*100,c=s>50?`right:${(100-s).toFixed(1)}%`:`left:${s.toFixed(1)}%`;i=f`<div class="tooltip ${s>50?"to-left":"to-right"}" style=${c}>
        ${r.map((a,p)=>f`<div class=${p?"":"tip-time"}>${a}</div>`)}
      </div>`}return f`<div class="plot" tabindex="0" @pointermove=${this.onPointer} @pointerdown=${this.onPointer}
        @pointerleave=${this.onLeave} @keydown=${this.onKey}>
        ${io(this.model,this.t,this.language,this.width,n,o)}${i}
        <span class="sr-only" aria-live="polite">${r.join(", ")}</span>
      </div>`}};xt.properties={model:{attribute:!1},t:{attribute:!1},language:{},width:{type:Number},_hover:{state:!0}};function so(e){let t=Ot(e,ne,T),o=[...t.measured.length>1?[{key:"legend_measured",swatch:"line"}]:[],{key:"legend_pond",swatch:"predicted"},{key:"target",swatch:"dashed"},{key:"band",swatch:"area"},{key:"low",swatch:"low"},{key:"high",swatch:"high"},...e.quarters.some(n=>n.mode==="boost_low")||t.past.some(n=>n.mode==="boost_low")?[{key:"boost_low",swatch:"boost_low"}]:[],...e.quarters.some(n=>n.mode==="boost")||t.past.some(n=>n.mode==="boost")?[{key:"boost",swatch:"boost"}]:[],{key:"price",swatch:"step"}];return(t.expensive.some(Boolean)||t.pastExpensive.some(Boolean))&&o.push({key:"legend_expensive",swatch:"expensive"}),e.quarters.some(n=>n.surplus)&&o.push({key:"legend_solar",swatch:"solar"}),o.push({key:"now",swatch:"now"}),t.knownUntil!==null&&o.push({key:"legend_forecast",swatch:"dotted"}),o}function un(e,t){return f`<ul class="chart-legend">
    ${so(e).map(o=>f`<li><span class="sw ${o.swatch}"></span>${t(o.key)}</li>`)}
  </ul>`}var dn=N`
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
`;function rt(e,t){return t===null?m:f`<div class="fig"><span class="v">${t}</span><span class="l">${e}</span></div>`}function hn(e,t,o){let n=[e.nextStop?`${t("next_stop")} ${bt(e.nextStop,o)}`:null,e.nextStart?`${t("next_start")} ${bt(e.nextStart,o)}`:null,e.control===null?null:t(e.control?"controlling":"dry_run")].filter(Boolean);return f`<div class="next">${n.join(" \xB7 ")}</div>`}function mn(e,t){return f`<div class="figures">
    ${rt(t("planned_cost"),e.cost)} ${rt(t("planned_energy"),e.energy)}
    ${rt(t("expensive_share"),e.expensive)}
    ${rt(e.copMethod?`${t("cop")} (${e.copMethod})`:t("cop"),e.cop)}
    ${rt(t("heat_loss"),e.heatLoss)} ${rt(t("thermal_power"),e.thermal)}
  </div>`}function gn(e,t,o){let n=(r,i)=>r===null?m:f`<label class="switch"><input type="checkbox" .checked=${r.on} @change=${s=>o(r.entity,s.target.checked)}/>${t(i)}</label>`;return f`<div class="switches">${n(e.cover,"insulation_cover")} ${n(e.control,"control")}</div>`}function ao(e,t){if(e.state==="empty")return f`<td class="empty">–</td>`;let o=[t("cop_cell_tip",{hours:e.hours??"\u2013",lift:e.lift??"\u2013",unit:t("hour_unit")})];return e.state==="dimmed"&&o.push(t("cop_too_few")),f`<td class=${e.state} title=${o.join(" \xB7 ")}>${e.cop}</td>`}function lo(e,t){let o=(n,r)=>n===null&&r===null?f`<td class="total empty">–</td>`:f`<td class="total" title=${r===null?"":`${r} ${t("hour_unit")}`}>${n??"\u2013"}</td>`;return f`<div class="cop">
    <div class="l">${t("cop_by_lift")}</div>
    <div class="cop-scroll"><table>
      <thead><tr><th></th>${e.bins.map(n=>f`<th>${n} K</th>`)}<th>${t("cop_total")}</th></tr></thead>
      <tbody>
        ${e.rows.map(n=>f`<tr><th>${t(n.mode)}</th>${n.cells.map(r=>ao(r,t))}${o(n.cop,n.hours)}</tr>`)}
        <tr class="totals"><th>${t("cop_total")}</th>${e.totals.map(n=>o(n.cop,n.hours))}<td></td></tr>
      </tbody>
    </table></div>
    <div class="l">${t("lift_explanation")}${e.liftNow===null?m:f` <b>${t("now")} ${e.liftNow} K</b>`}</div>
  </div>`}function co(e,t){let o=(r,i,s="")=>f`<tr class=${s}><th>${r}</th>${i.map((c,a)=>f`<td class=${a===e.current?"now":""}>${c??"\u2013"}</td>`)}</tr>`,n=e.coverEstimate?`${t("cooling_cover")} (${t("estimate")})`:t("cooling_cover");return f`<div class="cop cooling">
    <div class="l">${t("cooling_by_lift")}</div>
    <div class="cop-scroll"><table>
      <thead><tr><th></th>${e.bins.map((r,i)=>f`<th class=${i===e.current?"now":""}>${r} K</th>`)}</tr></thead>
      <tbody>
        ${o(t("cooling_open"),e.open)}
        ${o(n,e.cover)}
        ${o(t("cover_saves"),e.saving,"totals")}
      </tbody>
    </table></div>
  </div>`}function fn(e,t){let o=e.coolingCover===null?null:e.coverEstimate?`${e.coolingCover} ${t("estimate")}`:e.coolingCover,n=[[t("cooling_open"),e.coolingOpen,!e.coverOn],[t("cooling_cover"),o,e.coverOn],[t("cover_saves"),e.coverSaving],[t("heating_low"),e.heatingLow],[t("heating_high"),e.heatingHigh],[t("heating_boost_low"),e.heatingBoostLow],[t("heating_boost"),e.heatingBoost],[t("efficiency"),e.efficiency],[t("prediction_error"),e.predictionError],[t("learned"),e.learned]];return f`<details class="model"><summary>${t("model")}</summary>
    <table>${n.filter(([,r])=>r!==null).map(([r,i,s])=>f`<tr class=${s?"current":""}><td>${r}</td><td>${i}</td></tr>`)}</table>
    ${e.coolingTable?co(e.coolingTable,t):m}
    ${e.copTable?lo(e.copTable,t):m}
  </details>`}var bn=N`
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
  .cop { margin-top: 8px; }
  .cop-scroll { overflow-x: auto; max-width: 100%; }
  .cop table { min-width: max-content; }
  .cop th { font-weight: 500; text-align: left; padding: 2px 12px 2px 0; white-space: nowrap; }
  .cop thead th { font-size: 11px; color: var(--secondary-text-color); }
  .cop td.dimmed { opacity: 0.45; }
  .cop .now { font-weight: 700; color: var(--primary-text-color); }
  .cop td.empty { color: var(--secondary-text-color); }
  .cop td.total, .cop tr.totals th { font-weight: 600; }
  .cop tr.totals { border-top: 1px solid var(--divider-color, #e0e0e0); }
`;var X=["<5","5-10","10-15",">=15"],Nt=["off","low","high","boost_low","boost"],po=["low","high","boost_low","boost"];function uo(e){return Array.isArray(e)?e.map(t=>({t:Date.parse(t?.time),temp:Number(t?.temp),mode:Nt.includes(t?.mode)?t.mode:null,price:t?.price===void 0||t?.price===null||!Number.isFinite(Number(t.price))?null:Number(t.price)})).filter(t=>Number.isFinite(t.t)&&Number.isFinite(t.temp)).sort((t,o)=>t.t-o.t):[]}function A(e,t){return t?e.states[t]:void 0}function O(e){return!!e&&e.state!=="unavailable"&&e.state!=="unknown"}function M(e,t){let o=A(e,t);return O(o)?y(o.state):null}function _t(e,t){return A(e,t)?.state==="on"}function ho(e,t,o){let n=A(e,o.model_status)?.attributes.links??{},r={water_in:n.inlet_temperature,water_out:n.outlet_temperature,air_in:n.air_inlet_temperature,power:n.power,flow:n.circulation},i={};for(let[s,c]of Object.entries({...r,...t.heat_pump??{}}))c&&(i[s]=c);return i}var mo=[5,10,15];function go(e,t,o){let n=e.cooling_by_lift;if(!n||typeof n!="object")return null;let r=(s,c,a,p=1)=>{let g=y(n[s]?.[c]);return g===null?null:v(g*p,a,o)},i=X.map(s=>r(s,"open",1));return i.every(s=>s===null)?null:{bins:X,open:i,cover:X.map(s=>r(s,"cover",1)),saving:X.map(s=>{let c=r(s,"saving",0,100);return c===null?null:`${c} %`}),current:t===null?null:mo.filter(s=>t>=s).length,coverEstimate:e.k_cover_learned===!1}}function fo(e,t,o){let n=l=>l&&typeof l=="object"?l:{},r=n(e.by_power),i=n(e.hours_by_power),s=n(e.by_lift),c=n(e.hours_by_lift),a=n(e.lift_cells),p=l=>y(l)===null?null:v(y(l),1,o),g=(l,d)=>{let k=n(n(a[l])[d]),w=y(k.hours),C=y(k.cop),P=y(k.raw_cop),L={hours:p(w),lift:p(k.lift)};return k.enough===!0&&C!==null?{state:"full",cop:p(C),...L}:P!==null&&(w??0)>0?{state:"dimmed",cop:p(P),...L}:{state:"empty",cop:null,hours:null,lift:null}},u=po.map(l=>({mode:l,cop:p(r[l]),hours:(y(i[l])??0)>0?p(i[l]):null,cells:X.map(d=>g(d,l))})).filter(l=>l.hours!==null||l.cop!==null||l.cells.some(d=>d.state!=="empty"));return u.length?{bins:X,rows:u,totals:X.map(l=>({cop:p(s[l]),hours:(y(c[l])??0)>0?p(c[l]):null})),liftNow:t===null?null:v(t,1,o)}:null}function xn(e,t,o=Date.now()){let n=St(e,t.device_id),r=(t.sections?.length?t.sections:[...gt]).filter($=>gt.includes($)),i=ho(e,t,n),c=[...Object.values(n),...Object.values(i)].map($=>`${$}:${A(e,$)?.last_updated??"-"}`).join("|"),a=Lt(t,A(e,n.mode)?.attributes.language,e.locale?.language??e.language),p=tn(A(e,n.mode)?.attributes.water_type),g={sections:r,illustration:null,gauge:null,plan:null,planMissing:null,figures:null,switches:null,model:null,missingDevice:!t.device_id||Object.keys(n).length===0,language:a,waterType:p,signature:c};if(g.missingDevice)return g;let u=A(e,n.thermostat),l=A(e,n.mode),d=O(l)&&Nt.includes(l.state)?l.state:null,k=O(u)?y(u.attributes.current_temperature):null,w=O(u)?y(u.attributes.temperature)??15:15,C=M(e,n.band)??.25,P=M(e,n.thermal_power),L=A(e,i.pump_speed),K=M(e,i.pump_power),B=_t(e,i.pump_fault),x=Nt.includes(l?.attributes.measured_mode)&&l?.attributes.measured_mode!=="off",h=$=>$?_t(e,$):x,E=h(i.flow),H=[D(M(e,i.pump_speed),L?.attributes.unit_of_measurement,0,a),ft(K,a)].filter(Boolean),j={waterType:p,pond:nt(k,a),waterIn:nt(M(e,i.water_in),a),waterOut:nt(M(e,i.water_out),a),airIn:nt(M(e,i.air_in),a),airOut:nt(M(e,i.air_out),a),electrical:ft(M(e,i.power),a),thermal:ft(P,a),liquid:et(M(e,i.liquid),0,a)&&`${et(M(e,i.liquid),0,a)} \xB0C`,gas:et(M(e,i.gas),0,a)&&`${et(M(e,i.gas),0,a)} \xB0C`,mode:d,fan:h(i.fan),flow:E,compressor:h(i.compressor),pump:B?"fault":E?"running":"off",pumpText:H.length?H.join(" \xB7 "):null},$t=O(u)?u.attributes.hvac_action:null,re=uo(l?.attributes.pond_history),wn=n.thermostat?{pond:k,target:w,band:C,min:y(u?.attributes.min_temp)??5,max:y(u?.attributes.max_temp)??28,step:y(u?.attributes.target_temp_step)??.1,heating:$t==="heating"?!0:$t==="idle"?!1:null,mode:d,position:k===null?null:k>w+C?"above_band":k<w-C?"below_band":"in_band",thermostat:n.thermostat,bandEntity:n.band??null,nextStart:O(A(e,n.next_start))?A(e,n.next_start).state:null,nextStop:O(A(e,n.next_stop))?A(e,n.next_stop).state:null,control:n.control?_t(e,n.control):null,history:re.filter($=>$.t>=o-24*36e5)}:null,$n=l?.attributes.plan??[],ie=t.hours??36,se=$n.map($=>({t:Date.parse($.start),mode:Nt.includes($.mode)?$.mode:"off",temp:Number($.temp),price:Number($.price),known:$.known!==!1,surplus:$.surplus===void 0?null:Number($.surplus)})).filter($=>Number.isFinite($.t)&&Number.isFinite($.temp)).slice(0,ie*4),ae=se.length?{quarters:se,target:w,band:C,now:o,hours:ie,history:re,pond:k}:null,st=A(e,n.planned_cost),Y=A(e,n.cop),le=O(st)?y(st.attributes.expensive_share):null,ce=M(e,n.heat_loss),vn={cost:O(st)&&y(st.state)!==null?`\u20AC ${v(y(st.state),2,a)}`:null,energy:D(M(e,n.planned_energy),"kWh",1,a),expensive:le===null?null:`${Math.round(le*100)} %`,cop:et(M(e,n.cop),1,a),copMethod:O(Y)?Y.attributes.method??null:null,heatLoss:ce===null?null:`${Math.round(ce)} W/K`,thermal:ft(P,a)},pe=$=>n[$]?{entity:n[$],on:_t(e,n[$])}:null,kn=fo(Y?.attributes??{},y(Y?.attributes.lift_now),a),vt=y(Y?.attributes.lift_slope),ue=A(e,n.cooling_coefficient),z=O(ue)?ue.attributes:{},Ut=n.insulation_cover?_t(e,n.insulation_cover):!1,de=M(e,n.cooling_coefficient),Mn=y(z.k_open)??(Ut?null:de),An=y(z.k_cover_used)??y(z.k_cover)??(Ut?de:null),he=a==="nl"?"K/dag":"K/day",me=($,Sn)=>{let Dt=D($,"/h",4,a),kt=y(Sn);return Dt===null?kt===null?null:`${v(kt,1,a)} ${he}`:kt===null?Dt:`${v(kt,1,a)} ${he} (${Dt})`},ge=y(z.cover_saving),Cn={coolingOpen:me(Mn,z.cooling_open_k_day),coolingCover:me(An,z.cooling_cover_k_day),coverEstimate:z.k_cover_learned===!1,coverSaving:ge===null||y(z.cooling_open_k_day)===null||y(z.cooling_cover_k_day)===null?null:`${Math.round(ge*100)} %`,coverOn:Ut,heatingLow:D(M(e,n.heating_rate_low),"K/h",3,a),heatingHigh:D(M(e,n.heating_rate_high),"K/h",3,a),heatingBoostLow:D(M(e,n.heating_rate_boost_low),"K/h",3,a),heatingBoost:D(M(e,n.heating_rate_boost),"K/h",3,a),predictionError:D(M(e,n.prediction_error),"K",2,a),learned:O(A(e,n.model_status))?bt(A(e,n.model_status).state,a):null,efficiency:vt===null?null:`${vt<0?"\u2212":vt>0?"+":""}${v(Math.abs(vt),1,a)} %/K \u0394T`,copTable:kn,coolingTable:go(z,y(Y?.attributes.lift_now),a)},En=ae?null:O(l)?String(l.attributes.reason??"no_plan"):"unavailable";return{...g,illustration:j,gauge:wn,plan:ae,planMissing:En,figures:vn,switches:{cover:pe("insulation_cover"),control:pe("control")},model:Cn}}var yt="pond-heatpump-planner-card",oe="pond-heatpump-planner-card-editor",_n="phpc-gauge",yn="phpc-plan-chart",it=class extends R{constructor(){super(...arguments);this._layout="narrow"}static getConfigElement(){return document.createElement(oe)}static getStubConfig(o){return{type:`custom:${yt}`,device_id:Ne(o)[0]}}setConfig(o){if(!o)throw new Error("Invalid configuration");this._config={hours:36,...o},this.rebuild(!0)}set hass(o){this._hass=o,this.rebuild(!1)}get hass(){return this._hass}rebuild(o){if(!this._hass||!this._config)return;let n=xn(this._hass,this._config);(o||!this._vm||n.signature!==this._vm.signature)&&(this._vm=n)}getCardSize(){return 12}getGridOptions(){return{...Xe}}connectedCallback(){super.connectedCallback(),typeof ResizeObserver<"u"&&(this._observer=new ResizeObserver(o=>this.resized(o[0]?.contentRect.width??0)),this._observer.observe(this))}disconnectedCallback(){super.disconnectedCallback(),this._observer?.disconnect()}resized(o){let n=qe(o);n!==this._layout&&(this._layout=n)}get language(){return this._vm?.language??this._hass?.locale?.language??this._hass?.language??"en"}get t(){return Rt(this.language,this._vm?.waterType)}call(o,n,r){this._hass?.callService(o,n,r).catch(i=>{console.error(`${o}.${n} failed`,i)})}content(o,n){let r=this.t,i=this.language;switch(o){case"heat_pump":return n.illustration?Ke(n.illustration,r):m;case"thermostat":return n.gauge?f`<phpc-gauge .model=${n.gauge} .t=${r} .language=${i}
                @set-target=${s=>this.call("climate","set_temperature",{entity_id:n.gauge.thermostat,temperature:s.detail.value})}
                @set-band=${s=>n.gauge.bandEntity&&this.call("number","set_value",{entity_id:n.gauge.bandEntity,value:s.detail.value})}
              ></phpc-gauge>
              ${hn(n.gauge,r,i)}`:m;case"plan":return n.plan?f`<div class="title">${r("plan_title")}</div>
            <phpc-plan-chart .model=${n.plan} .t=${r} .language=${i} .width=${Ze(this._layout)}></phpc-plan-chart>
            ${un(n.plan,r)}`:n.planMissing===null?m:f`<div class="no-plan"><strong>${r("no_plan_yet")}</strong> · ${this.reasonText(n.planMissing)}</div>`;case"figures":return n.figures?mn(n.figures,r):m;case"switches":return n.switches&&(n.switches.cover||n.switches.control)?gn(n.switches,r,(s,c)=>this.call("switch",c?"turn_on":"turn_off",{entity_id:s})):m;case"model":return n.model?fn(n.model,r):m}}reasonText(o){let n=`reason_${o}`,r=this.t(n);return r===n?this.t("reason_other"):r}blocks(o){let n=[];for(let r of o.sections){let i=this.content(r,o);if(i===m)continue;let s=r==="figures"||r==="switches"?"side":r,c=s==="side"?n.find(a=>a.block==="side"):void 0;c?c.parts.push(i):n.push({block:s,parts:[i]})}return n}render(){let o=this._vm;if(!o)return m;if(o.missingDevice)return f`<ha-card><div class="section warning">${this.t("no_device")}</div></ha-card>`;let n=this._layout;return f`<ha-card class=${n} style="--phpc-columns:${Ge(n)}">
      ${this.blocks(o).map(r=>f`<div class="section ${r.block}" style="grid-column: span ${Qe(n,r.block)}">
          ${r.parts.map(i=>f`<div class="part">${i}</div>`)}
        </div>`)}
    </ha-card>`}};it.properties={_vm:{state:!0},_layout:{state:!0}},it.styles=[We,dn,bn,N`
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
    `];var bo=["water_in","water_out","air_in","air_out","power","liquid","gas","pump_speed","pump_power"],xo=["flow"];function _o(e){return bo.includes(e)?"sensor":xo.includes(e)?["binary_sensor","switch"]:"binary_sensor"}function yo(e){return[{name:"device_id",selector:{device:{integration:mt}}},{name:"hours",selector:{select:{options:["24","36","48"],mode:"dropdown"}}},{name:"sections",selector:{select:{options:[...gt],multiple:!0,reorder:!0}}},{name:"language",selector:{select:{options:Oe.map(t=>({value:t,label:e(`language_${t}`)})),mode:"dropdown"}}},{name:"heat_pump",type:"expandable",title:"Heat pump",schema:Le.map(t=>({name:t,selector:{entity:{domain:_o(t)}}}))}]}var wt=class extends R{setConfig(t){this._config=t}changed(t){let o={...t.detail.value};o.hours&&(o.hours=Number(o.hours)),o.language==="auto"&&delete o.language,this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:o},bubbles:!0,composed:!0}))}render(){if(!this.hass||!this._config)return f``;let t=St(this.hass,this._config.device_id),o=Rt(Lt(this._config,this.hass.states[t.mode??""]?.attributes.language,this.hass.locale?.language)),n={...this._config,hours:String(this._config.hours??36),language:this._config.language??"auto"};return f`<ha-form
      .hass=${this.hass}
      .data=${n}
      .schema=${yo(o)}
      .computeLabel=${r=>o(r.name)}
      @value-changed=${this.changed}
    ></ha-form>`}};wt.properties={hass:{attribute:!1},_config:{state:!0}};function It(e,t){customElements.get(e)||customElements.define(e,t)}It(_n,Z);It(yn,xt);It(oe,wt);It(yt,it);var zt=window;zt.customCards=zt.customCards??[];zt.customCards.some(e=>e.type===yt)||zt.customCards.push({type:yt,name:"Pond Heat Pump Planner",description:"Heat pump illustration, thermostat with band, plan and key figures of the pond heat pump planner.",preview:!0,documentationURL:"https://github.com/abroeders/pond-heatpump-price-planner/blob/main/docs/card.md"});
/*! Bundled license information:

@lit/reactive-element/css-tag.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

@lit/reactive-element/reactive-element.js:
lit-html/lit-html.js:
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
