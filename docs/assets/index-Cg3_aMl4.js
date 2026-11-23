function mp(o,u){for(var s=0;s<u.length;s++){const d=u[s];if(typeof d!="string"&&!Array.isArray(d)){for(const f in d)if(f!=="default"&&!(f in o)){const p=Object.getOwnPropertyDescriptor(d,f);p&&Object.defineProperty(o,f,p.get?p:{enumerable:!0,get:()=>d[f]})}}}return Object.freeze(Object.defineProperty(o,Symbol.toStringTag,{value:"Module"}))}(function(){const u=document.createElement("link").relList;if(u&&u.supports&&u.supports("modulepreload"))return;for(const f of document.querySelectorAll('link[rel="modulepreload"]'))d(f);new MutationObserver(f=>{for(const p of f)if(p.type==="childList")for(const m of p.addedNodes)m.tagName==="LINK"&&m.rel==="modulepreload"&&d(m)}).observe(document,{childList:!0,subtree:!0});function s(f){const p={};return f.integrity&&(p.integrity=f.integrity),f.referrerPolicy&&(p.referrerPolicy=f.referrerPolicy),f.crossOrigin==="use-credentials"?p.credentials="include":f.crossOrigin==="anonymous"?p.credentials="omit":p.credentials="same-origin",p}function d(f){if(f.ep)return;f.ep=!0;const p=s(f);fetch(f.href,p)}})();function hp(o){return o&&o.__esModule&&Object.prototype.hasOwnProperty.call(o,"default")?o.default:o}var jo={exports:{}},hi={},Co={exports:{}},ge={};/**
 * @license React
 * react.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var jc;function gp(){if(jc)return ge;jc=1;var o=Symbol.for("react.element"),u=Symbol.for("react.portal"),s=Symbol.for("react.fragment"),d=Symbol.for("react.strict_mode"),f=Symbol.for("react.profiler"),p=Symbol.for("react.provider"),m=Symbol.for("react.context"),y=Symbol.for("react.forward_ref"),w=Symbol.for("react.suspense"),E=Symbol.for("react.memo"),g=Symbol.for("react.lazy"),b=Symbol.iterator;function N(S){return S===null||typeof S!="object"?null:(S=b&&S[b]||S["@@iterator"],typeof S=="function"?S:null)}var M={isMounted:function(){return!1},enqueueForceUpdate:function(){},enqueueReplaceState:function(){},enqueueSetState:function(){}},D=Object.assign,C={};function z(S,A,ce){this.props=S,this.context=A,this.refs=C,this.updater=ce||M}z.prototype.isReactComponent={},z.prototype.setState=function(S,A){if(typeof S!="object"&&typeof S!="function"&&S!=null)throw Error("setState(...): takes an object of state variables to update or a function which returns an object of state variables.");this.updater.enqueueSetState(this,S,A,"setState")},z.prototype.forceUpdate=function(S){this.updater.enqueueForceUpdate(this,S,"forceUpdate")};function B(){}B.prototype=z.prototype;function H(S,A,ce){this.props=S,this.context=A,this.refs=C,this.updater=ce||M}var R=H.prototype=new B;R.constructor=H,D(R,z.prototype),R.isPureReactComponent=!0;var T=Array.isArray,q=Object.prototype.hasOwnProperty,Y={current:null},ne={key:!0,ref:!0,__self:!0,__source:!0};function ue(S,A,ce){var fe,ye={},be=null,xe=null;if(A!=null)for(fe in A.ref!==void 0&&(xe=A.ref),A.key!==void 0&&(be=""+A.key),A)q.call(A,fe)&&!ne.hasOwnProperty(fe)&&(ye[fe]=A[fe]);var Se=arguments.length-2;if(Se===1)ye.children=ce;else if(1<Se){for(var Fe=Array(Se),nt=0;nt<Se;nt++)Fe[nt]=arguments[nt+2];ye.children=Fe}if(S&&S.defaultProps)for(fe in Se=S.defaultProps,Se)ye[fe]===void 0&&(ye[fe]=Se[fe]);return{$$typeof:o,type:S,key:be,ref:xe,props:ye,_owner:Y.current}}function Ee(S,A){return{$$typeof:o,type:S.type,key:A,ref:S.ref,props:S.props,_owner:S._owner}}function de(S){return typeof S=="object"&&S!==null&&S.$$typeof===o}function Ve(S){var A={"=":"=0",":":"=2"};return"$"+S.replace(/[=:]/g,function(ce){return A[ce]})}var re=/\/+/g;function me(S,A){return typeof S=="object"&&S!==null&&S.key!=null?Ve(""+S.key):A.toString(36)}function _(S,A,ce,fe,ye){var be=typeof S;(be==="undefined"||be==="boolean")&&(S=null);var xe=!1;if(S===null)xe=!0;else switch(be){case"string":case"number":xe=!0;break;case"object":switch(S.$$typeof){case o:case u:xe=!0}}if(xe)return xe=S,ye=ye(xe),S=fe===""?"."+me(xe,0):fe,T(ye)?(ce="",S!=null&&(ce=S.replace(re,"$&/")+"/"),_(ye,A,ce,"",function(nt){return nt})):ye!=null&&(de(ye)&&(ye=Ee(ye,ce+(!ye.key||xe&&xe.key===ye.key?"":(""+ye.key).replace(re,"$&/")+"/")+S)),A.push(ye)),1;if(xe=0,fe=fe===""?".":fe+":",T(S))for(var Se=0;Se<S.length;Se++){be=S[Se];var Fe=fe+me(be,Se);xe+=_(be,A,ce,Fe,ye)}else if(Fe=N(S),typeof Fe=="function")for(S=Fe.call(S),Se=0;!(be=S.next()).done;)be=be.value,Fe=fe+me(be,Se++),xe+=_(be,A,ce,Fe,ye);else if(be==="object")throw A=String(S),Error("Objects are not valid as a React child (found: "+(A==="[object Object]"?"object with keys {"+Object.keys(S).join(", ")+"}":A)+"). If you meant to render a collection of children, use an array instead.");return xe}function V(S,A,ce){if(S==null)return S;var fe=[],ye=0;return _(S,fe,"","",function(be){return A.call(ce,be,ye++)}),fe}function G(S){if(S._status===-1){var A=S._result;A=A(),A.then(function(ce){(S._status===0||S._status===-1)&&(S._status=1,S._result=ce)},function(ce){(S._status===0||S._status===-1)&&(S._status=2,S._result=ce)}),S._status===-1&&(S._status=0,S._result=A)}if(S._status===1)return S._result.default;throw S._result}var se={current:null},U={transition:null},J={ReactCurrentDispatcher:se,ReactCurrentBatchConfig:U,ReactCurrentOwner:Y};function Q(){throw Error("act(...) is not supported in production builds of React.")}return ge.Children={map:V,forEach:function(S,A,ce){V(S,function(){A.apply(this,arguments)},ce)},count:function(S){var A=0;return V(S,function(){A++}),A},toArray:function(S){return V(S,function(A){return A})||[]},only:function(S){if(!de(S))throw Error("React.Children.only expected to receive a single React element child.");return S}},ge.Component=z,ge.Fragment=s,ge.Profiler=f,ge.PureComponent=H,ge.StrictMode=d,ge.Suspense=w,ge.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED=J,ge.act=Q,ge.cloneElement=function(S,A,ce){if(S==null)throw Error("React.cloneElement(...): The argument must be a React element, but you passed "+S+".");var fe=D({},S.props),ye=S.key,be=S.ref,xe=S._owner;if(A!=null){if(A.ref!==void 0&&(be=A.ref,xe=Y.current),A.key!==void 0&&(ye=""+A.key),S.type&&S.type.defaultProps)var Se=S.type.defaultProps;for(Fe in A)q.call(A,Fe)&&!ne.hasOwnProperty(Fe)&&(fe[Fe]=A[Fe]===void 0&&Se!==void 0?Se[Fe]:A[Fe])}var Fe=arguments.length-2;if(Fe===1)fe.children=ce;else if(1<Fe){Se=Array(Fe);for(var nt=0;nt<Fe;nt++)Se[nt]=arguments[nt+2];fe.children=Se}return{$$typeof:o,type:S.type,key:ye,ref:be,props:fe,_owner:xe}},ge.createContext=function(S){return S={$$typeof:m,_currentValue:S,_currentValue2:S,_threadCount:0,Provider:null,Consumer:null,_defaultValue:null,_globalName:null},S.Provider={$$typeof:p,_context:S},S.Consumer=S},ge.createElement=ue,ge.createFactory=function(S){var A=ue.bind(null,S);return A.type=S,A},ge.createRef=function(){return{current:null}},ge.forwardRef=function(S){return{$$typeof:y,render:S}},ge.isValidElement=de,ge.lazy=function(S){return{$$typeof:g,_payload:{_status:-1,_result:S},_init:G}},ge.memo=function(S,A){return{$$typeof:E,type:S,compare:A===void 0?null:A}},ge.startTransition=function(S){var A=U.transition;U.transition={};try{S()}finally{U.transition=A}},ge.unstable_act=Q,ge.useCallback=function(S,A){return se.current.useCallback(S,A)},ge.useContext=function(S){return se.current.useContext(S)},ge.useDebugValue=function(){},ge.useDeferredValue=function(S){return se.current.useDeferredValue(S)},ge.useEffect=function(S,A){return se.current.useEffect(S,A)},ge.useId=function(){return se.current.useId()},ge.useImperativeHandle=function(S,A,ce){return se.current.useImperativeHandle(S,A,ce)},ge.useInsertionEffect=function(S,A){return se.current.useInsertionEffect(S,A)},ge.useLayoutEffect=function(S,A){return se.current.useLayoutEffect(S,A)},ge.useMemo=function(S,A){return se.current.useMemo(S,A)},ge.useReducer=function(S,A,ce){return se.current.useReducer(S,A,ce)},ge.useRef=function(S){return se.current.useRef(S)},ge.useState=function(S){return se.current.useState(S)},ge.useSyncExternalStore=function(S,A,ce){return se.current.useSyncExternalStore(S,A,ce)},ge.useTransition=function(){return se.current.useTransition()},ge.version="18.3.1",ge}var Cc;function Oo(){return Cc||(Cc=1,Co.exports=gp()),Co.exports}/**
 * @license React
 * react-jsx-runtime.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var Nc;function xp(){if(Nc)return hi;Nc=1;var o=Oo(),u=Symbol.for("react.element"),s=Symbol.for("react.fragment"),d=Object.prototype.hasOwnProperty,f=o.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentOwner,p={key:!0,ref:!0,__self:!0,__source:!0};function m(y,w,E){var g,b={},N=null,M=null;E!==void 0&&(N=""+E),w.key!==void 0&&(N=""+w.key),w.ref!==void 0&&(M=w.ref);for(g in w)d.call(w,g)&&!p.hasOwnProperty(g)&&(b[g]=w[g]);if(y&&y.defaultProps)for(g in w=y.defaultProps,w)b[g]===void 0&&(b[g]=w[g]);return{$$typeof:u,type:y,key:N,ref:M,props:b,_owner:f.current}}return hi.Fragment=s,hi.jsx=m,hi.jsxs=m,hi}var Ec;function vp(){return Ec||(Ec=1,jo.exports=xp()),jo.exports}var l=vp(),x=Oo();const td=hp(x),yp=mp({__proto__:null,default:td},[x]);var Pl={},No={exports:{}},xt={},Eo={exports:{}},Fo={};/**
 * @license React
 * scheduler.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var Fc;function bp(){return Fc||(Fc=1,(function(o){function u(U,J){var Q=U.length;U.push(J);e:for(;0<Q;){var S=Q-1>>>1,A=U[S];if(0<f(A,J))U[S]=J,U[Q]=A,Q=S;else break e}}function s(U){return U.length===0?null:U[0]}function d(U){if(U.length===0)return null;var J=U[0],Q=U.pop();if(Q!==J){U[0]=Q;e:for(var S=0,A=U.length,ce=A>>>1;S<ce;){var fe=2*(S+1)-1,ye=U[fe],be=fe+1,xe=U[be];if(0>f(ye,Q))be<A&&0>f(xe,ye)?(U[S]=xe,U[be]=Q,S=be):(U[S]=ye,U[fe]=Q,S=fe);else if(be<A&&0>f(xe,Q))U[S]=xe,U[be]=Q,S=be;else break e}}return J}function f(U,J){var Q=U.sortIndex-J.sortIndex;return Q!==0?Q:U.id-J.id}if(typeof performance=="object"&&typeof performance.now=="function"){var p=performance;o.unstable_now=function(){return p.now()}}else{var m=Date,y=m.now();o.unstable_now=function(){return m.now()-y}}var w=[],E=[],g=1,b=null,N=3,M=!1,D=!1,C=!1,z=typeof setTimeout=="function"?setTimeout:null,B=typeof clearTimeout=="function"?clearTimeout:null,H=typeof setImmediate<"u"?setImmediate:null;typeof navigator<"u"&&navigator.scheduling!==void 0&&navigator.scheduling.isInputPending!==void 0&&navigator.scheduling.isInputPending.bind(navigator.scheduling);function R(U){for(var J=s(E);J!==null;){if(J.callback===null)d(E);else if(J.startTime<=U)d(E),J.sortIndex=J.expirationTime,u(w,J);else break;J=s(E)}}function T(U){if(C=!1,R(U),!D)if(s(w)!==null)D=!0,G(q);else{var J=s(E);J!==null&&se(T,J.startTime-U)}}function q(U,J){D=!1,C&&(C=!1,B(ue),ue=-1),M=!0;var Q=N;try{for(R(J),b=s(w);b!==null&&(!(b.expirationTime>J)||U&&!Ve());){var S=b.callback;if(typeof S=="function"){b.callback=null,N=b.priorityLevel;var A=S(b.expirationTime<=J);J=o.unstable_now(),typeof A=="function"?b.callback=A:b===s(w)&&d(w),R(J)}else d(w);b=s(w)}if(b!==null)var ce=!0;else{var fe=s(E);fe!==null&&se(T,fe.startTime-J),ce=!1}return ce}finally{b=null,N=Q,M=!1}}var Y=!1,ne=null,ue=-1,Ee=5,de=-1;function Ve(){return!(o.unstable_now()-de<Ee)}function re(){if(ne!==null){var U=o.unstable_now();de=U;var J=!0;try{J=ne(!0,U)}finally{J?me():(Y=!1,ne=null)}}else Y=!1}var me;if(typeof H=="function")me=function(){H(re)};else if(typeof MessageChannel<"u"){var _=new MessageChannel,V=_.port2;_.port1.onmessage=re,me=function(){V.postMessage(null)}}else me=function(){z(re,0)};function G(U){ne=U,Y||(Y=!0,me())}function se(U,J){ue=z(function(){U(o.unstable_now())},J)}o.unstable_IdlePriority=5,o.unstable_ImmediatePriority=1,o.unstable_LowPriority=4,o.unstable_NormalPriority=3,o.unstable_Profiling=null,o.unstable_UserBlockingPriority=2,o.unstable_cancelCallback=function(U){U.callback=null},o.unstable_continueExecution=function(){D||M||(D=!0,G(q))},o.unstable_forceFrameRate=function(U){0>U||125<U?console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported"):Ee=0<U?Math.floor(1e3/U):5},o.unstable_getCurrentPriorityLevel=function(){return N},o.unstable_getFirstCallbackNode=function(){return s(w)},o.unstable_next=function(U){switch(N){case 1:case 2:case 3:var J=3;break;default:J=N}var Q=N;N=J;try{return U()}finally{N=Q}},o.unstable_pauseExecution=function(){},o.unstable_requestPaint=function(){},o.unstable_runWithPriority=function(U,J){switch(U){case 1:case 2:case 3:case 4:case 5:break;default:U=3}var Q=N;N=U;try{return J()}finally{N=Q}},o.unstable_scheduleCallback=function(U,J,Q){var S=o.unstable_now();switch(typeof Q=="object"&&Q!==null?(Q=Q.delay,Q=typeof Q=="number"&&0<Q?S+Q:S):Q=S,U){case 1:var A=-1;break;case 2:A=250;break;case 5:A=1073741823;break;case 4:A=1e4;break;default:A=5e3}return A=Q+A,U={id:g++,callback:J,priorityLevel:U,startTime:Q,expirationTime:A,sortIndex:-1},Q>S?(U.sortIndex=Q,u(E,U),s(w)===null&&U===s(E)&&(C?(B(ue),ue=-1):C=!0,se(T,Q-S))):(U.sortIndex=A,u(w,U),D||M||(D=!0,G(q))),U},o.unstable_shouldYield=Ve,o.unstable_wrapCallback=function(U){var J=N;return function(){var Q=N;N=J;try{return U.apply(this,arguments)}finally{N=Q}}}})(Fo)),Fo}var Pc;function wp(){return Pc||(Pc=1,Eo.exports=bp()),Eo.exports}/**
 * @license React
 * react-dom.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var Rc;function kp(){if(Rc)return xt;Rc=1;var o=Oo(),u=wp();function s(e){for(var t="https://reactjs.org/docs/error-decoder.html?invariant="+e,n=1;n<arguments.length;n++)t+="&args[]="+encodeURIComponent(arguments[n]);return"Minified React error #"+e+"; visit "+t+" for the full message or use the non-minified dev environment for full errors and additional helpful warnings."}var d=new Set,f={};function p(e,t){m(e,t),m(e+"Capture",t)}function m(e,t){for(f[e]=t,e=0;e<t.length;e++)d.add(t[e])}var y=!(typeof window>"u"||typeof window.document>"u"||typeof window.document.createElement>"u"),w=Object.prototype.hasOwnProperty,E=/^[:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD][:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\-.0-9\u00B7\u0300-\u036F\u203F-\u2040]*$/,g={},b={};function N(e){return w.call(b,e)?!0:w.call(g,e)?!1:E.test(e)?b[e]=!0:(g[e]=!0,!1)}function M(e,t,n,r){if(n!==null&&n.type===0)return!1;switch(typeof t){case"function":case"symbol":return!0;case"boolean":return r?!1:n!==null?!n.acceptsBooleans:(e=e.toLowerCase().slice(0,5),e!=="data-"&&e!=="aria-");default:return!1}}function D(e,t,n,r){if(t===null||typeof t>"u"||M(e,t,n,r))return!0;if(r)return!1;if(n!==null)switch(n.type){case 3:return!t;case 4:return t===!1;case 5:return isNaN(t);case 6:return isNaN(t)||1>t}return!1}function C(e,t,n,r,i,a,c){this.acceptsBooleans=t===2||t===3||t===4,this.attributeName=r,this.attributeNamespace=i,this.mustUseProperty=n,this.propertyName=e,this.type=t,this.sanitizeURL=a,this.removeEmptyString=c}var z={};"children dangerouslySetInnerHTML defaultValue defaultChecked innerHTML suppressContentEditableWarning suppressHydrationWarning style".split(" ").forEach(function(e){z[e]=new C(e,0,!1,e,null,!1,!1)}),[["acceptCharset","accept-charset"],["className","class"],["htmlFor","for"],["httpEquiv","http-equiv"]].forEach(function(e){var t=e[0];z[t]=new C(t,1,!1,e[1],null,!1,!1)}),["contentEditable","draggable","spellCheck","value"].forEach(function(e){z[e]=new C(e,2,!1,e.toLowerCase(),null,!1,!1)}),["autoReverse","externalResourcesRequired","focusable","preserveAlpha"].forEach(function(e){z[e]=new C(e,2,!1,e,null,!1,!1)}),"allowFullScreen async autoFocus autoPlay controls default defer disabled disablePictureInPicture disableRemotePlayback formNoValidate hidden loop noModule noValidate open playsInline readOnly required reversed scoped seamless itemScope".split(" ").forEach(function(e){z[e]=new C(e,3,!1,e.toLowerCase(),null,!1,!1)}),["checked","multiple","muted","selected"].forEach(function(e){z[e]=new C(e,3,!0,e,null,!1,!1)}),["capture","download"].forEach(function(e){z[e]=new C(e,4,!1,e,null,!1,!1)}),["cols","rows","size","span"].forEach(function(e){z[e]=new C(e,6,!1,e,null,!1,!1)}),["rowSpan","start"].forEach(function(e){z[e]=new C(e,5,!1,e.toLowerCase(),null,!1,!1)});var B=/[\-:]([a-z])/g;function H(e){return e[1].toUpperCase()}"accent-height alignment-baseline arabic-form baseline-shift cap-height clip-path clip-rule color-interpolation color-interpolation-filters color-profile color-rendering dominant-baseline enable-background fill-opacity fill-rule flood-color flood-opacity font-family font-size font-size-adjust font-stretch font-style font-variant font-weight glyph-name glyph-orientation-horizontal glyph-orientation-vertical horiz-adv-x horiz-origin-x image-rendering letter-spacing lighting-color marker-end marker-mid marker-start overline-position overline-thickness paint-order panose-1 pointer-events rendering-intent shape-rendering stop-color stop-opacity strikethrough-position strikethrough-thickness stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit stroke-opacity stroke-width text-anchor text-decoration text-rendering underline-position underline-thickness unicode-bidi unicode-range units-per-em v-alphabetic v-hanging v-ideographic v-mathematical vector-effect vert-adv-y vert-origin-x vert-origin-y word-spacing writing-mode xmlns:xlink x-height".split(" ").forEach(function(e){var t=e.replace(B,H);z[t]=new C(t,1,!1,e,null,!1,!1)}),"xlink:actuate xlink:arcrole xlink:role xlink:show xlink:title xlink:type".split(" ").forEach(function(e){var t=e.replace(B,H);z[t]=new C(t,1,!1,e,"http://www.w3.org/1999/xlink",!1,!1)}),["xml:base","xml:lang","xml:space"].forEach(function(e){var t=e.replace(B,H);z[t]=new C(t,1,!1,e,"http://www.w3.org/XML/1998/namespace",!1,!1)}),["tabIndex","crossOrigin"].forEach(function(e){z[e]=new C(e,1,!1,e.toLowerCase(),null,!1,!1)}),z.xlinkHref=new C("xlinkHref",1,!1,"xlink:href","http://www.w3.org/1999/xlink",!0,!1),["src","href","action","formAction"].forEach(function(e){z[e]=new C(e,1,!1,e.toLowerCase(),null,!0,!0)});function R(e,t,n,r){var i=z.hasOwnProperty(t)?z[t]:null;(i!==null?i.type!==0:r||!(2<t.length)||t[0]!=="o"&&t[0]!=="O"||t[1]!=="n"&&t[1]!=="N")&&(D(t,n,i,r)&&(n=null),r||i===null?N(t)&&(n===null?e.removeAttribute(t):e.setAttribute(t,""+n)):i.mustUseProperty?e[i.propertyName]=n===null?i.type===3?!1:"":n:(t=i.attributeName,r=i.attributeNamespace,n===null?e.removeAttribute(t):(i=i.type,n=i===3||i===4&&n===!0?"":""+n,r?e.setAttributeNS(r,t,n):e.setAttribute(t,n))))}var T=o.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED,q=Symbol.for("react.element"),Y=Symbol.for("react.portal"),ne=Symbol.for("react.fragment"),ue=Symbol.for("react.strict_mode"),Ee=Symbol.for("react.profiler"),de=Symbol.for("react.provider"),Ve=Symbol.for("react.context"),re=Symbol.for("react.forward_ref"),me=Symbol.for("react.suspense"),_=Symbol.for("react.suspense_list"),V=Symbol.for("react.memo"),G=Symbol.for("react.lazy"),se=Symbol.for("react.offscreen"),U=Symbol.iterator;function J(e){return e===null||typeof e!="object"?null:(e=U&&e[U]||e["@@iterator"],typeof e=="function"?e:null)}var Q=Object.assign,S;function A(e){if(S===void 0)try{throw Error()}catch(n){var t=n.stack.trim().match(/\n( *(at )?)/);S=t&&t[1]||""}return`
`+S+e}var ce=!1;function fe(e,t){if(!e||ce)return"";ce=!0;var n=Error.prepareStackTrace;Error.prepareStackTrace=void 0;try{if(t)if(t=function(){throw Error()},Object.defineProperty(t.prototype,"props",{set:function(){throw Error()}}),typeof Reflect=="object"&&Reflect.construct){try{Reflect.construct(t,[])}catch(P){var r=P}Reflect.construct(e,[],t)}else{try{t.call()}catch(P){r=P}e.call(t.prototype)}else{try{throw Error()}catch(P){r=P}e()}}catch(P){if(P&&r&&typeof P.stack=="string"){for(var i=P.stack.split(`
`),a=r.stack.split(`
`),c=i.length-1,h=a.length-1;1<=c&&0<=h&&i[c]!==a[h];)h--;for(;1<=c&&0<=h;c--,h--)if(i[c]!==a[h]){if(c!==1||h!==1)do if(c--,h--,0>h||i[c]!==a[h]){var v=`
`+i[c].replace(" at new "," at ");return e.displayName&&v.includes("<anonymous>")&&(v=v.replace("<anonymous>",e.displayName)),v}while(1<=c&&0<=h);break}}}finally{ce=!1,Error.prepareStackTrace=n}return(e=e?e.displayName||e.name:"")?A(e):""}function ye(e){switch(e.tag){case 5:return A(e.type);case 16:return A("Lazy");case 13:return A("Suspense");case 19:return A("SuspenseList");case 0:case 2:case 15:return e=fe(e.type,!1),e;case 11:return e=fe(e.type.render,!1),e;case 1:return e=fe(e.type,!0),e;default:return""}}function be(e){if(e==null)return null;if(typeof e=="function")return e.displayName||e.name||null;if(typeof e=="string")return e;switch(e){case ne:return"Fragment";case Y:return"Portal";case Ee:return"Profiler";case ue:return"StrictMode";case me:return"Suspense";case _:return"SuspenseList"}if(typeof e=="object")switch(e.$$typeof){case Ve:return(e.displayName||"Context")+".Consumer";case de:return(e._context.displayName||"Context")+".Provider";case re:var t=e.render;return e=e.displayName,e||(e=t.displayName||t.name||"",e=e!==""?"ForwardRef("+e+")":"ForwardRef"),e;case V:return t=e.displayName||null,t!==null?t:be(e.type)||"Memo";case G:t=e._payload,e=e._init;try{return be(e(t))}catch{}}return null}function xe(e){var t=e.type;switch(e.tag){case 24:return"Cache";case 9:return(t.displayName||"Context")+".Consumer";case 10:return(t._context.displayName||"Context")+".Provider";case 18:return"DehydratedFragment";case 11:return e=t.render,e=e.displayName||e.name||"",t.displayName||(e!==""?"ForwardRef("+e+")":"ForwardRef");case 7:return"Fragment";case 5:return t;case 4:return"Portal";case 3:return"Root";case 6:return"Text";case 16:return be(t);case 8:return t===ue?"StrictMode":"Mode";case 22:return"Offscreen";case 12:return"Profiler";case 21:return"Scope";case 13:return"Suspense";case 19:return"SuspenseList";case 25:return"TracingMarker";case 1:case 0:case 17:case 2:case 14:case 15:if(typeof t=="function")return t.displayName||t.name||null;if(typeof t=="string")return t}return null}function Se(e){switch(typeof e){case"boolean":case"number":case"string":case"undefined":return e;case"object":return e;default:return""}}function Fe(e){var t=e.type;return(e=e.nodeName)&&e.toLowerCase()==="input"&&(t==="checkbox"||t==="radio")}function nt(e){var t=Fe(e)?"checked":"value",n=Object.getOwnPropertyDescriptor(e.constructor.prototype,t),r=""+e[t];if(!e.hasOwnProperty(t)&&typeof n<"u"&&typeof n.get=="function"&&typeof n.set=="function"){var i=n.get,a=n.set;return Object.defineProperty(e,t,{configurable:!0,get:function(){return i.call(this)},set:function(c){r=""+c,a.call(this,c)}}),Object.defineProperty(e,t,{enumerable:n.enumerable}),{getValue:function(){return r},setValue:function(c){r=""+c},stopTracking:function(){e._valueTracker=null,delete e[t]}}}}function In(e){e._valueTracker||(e._valueTracker=nt(e))}function Lr(e){if(!e)return!1;var t=e._valueTracker;if(!t)return!0;var n=t.getValue(),r="";return e&&(r=Fe(e)?e.checked?"true":"false":e.value),e=r,e!==n?(t.setValue(e),!0):!1}function $n(e){if(e=e||(typeof document<"u"?document:void 0),typeof e>"u")return null;try{return e.activeElement||e.body}catch{return e.body}}function ir(e,t){var n=t.checked;return Q({},t,{defaultChecked:void 0,defaultValue:void 0,value:void 0,checked:n??e._wrapperState.initialChecked})}function Mr(e,t){var n=t.defaultValue==null?"":t.defaultValue,r=t.checked!=null?t.checked:t.defaultChecked;n=Se(t.value!=null?t.value:n),e._wrapperState={initialChecked:r,initialValue:n,controlled:t.type==="checkbox"||t.type==="radio"?t.checked!=null:t.value!=null}}function pe(e,t){t=t.checked,t!=null&&R(e,"checked",t,!1)}function oe(e,t){pe(e,t);var n=Se(t.value),r=t.type;if(n!=null)r==="number"?(n===0&&e.value===""||e.value!=n)&&(e.value=""+n):e.value!==""+n&&(e.value=""+n);else if(r==="submit"||r==="reset"){e.removeAttribute("value");return}t.hasOwnProperty("value")?Ie(e,t.type,n):t.hasOwnProperty("defaultValue")&&Ie(e,t.type,Se(t.defaultValue)),t.checked==null&&t.defaultChecked!=null&&(e.defaultChecked=!!t.defaultChecked)}function ve(e,t,n){if(t.hasOwnProperty("value")||t.hasOwnProperty("defaultValue")){var r=t.type;if(!(r!=="submit"&&r!=="reset"||t.value!==void 0&&t.value!==null))return;t=""+e._wrapperState.initialValue,n||t===e.value||(e.value=t),e.defaultValue=t}n=e.name,n!==""&&(e.name=""),e.defaultChecked=!!e._wrapperState.initialChecked,n!==""&&(e.name=n)}function Ie(e,t,n){(t!=="number"||$n(e.ownerDocument)!==e)&&(n==null?e.defaultValue=""+e._wrapperState.initialValue:e.defaultValue!==""+n&&(e.defaultValue=""+n))}var we=Array.isArray;function De(e,t,n,r){if(e=e.options,t){t={};for(var i=0;i<n.length;i++)t["$"+n[i]]=!0;for(n=0;n<e.length;n++)i=t.hasOwnProperty("$"+e[n].value),e[n].selected!==i&&(e[n].selected=i),i&&r&&(e[n].defaultSelected=!0)}else{for(n=""+Se(n),t=null,i=0;i<e.length;i++){if(e[i].value===n){e[i].selected=!0,r&&(e[i].defaultSelected=!0);return}t!==null||e[i].disabled||(t=e[i])}t!==null&&(t.selected=!0)}}function Ye(e,t){if(t.dangerouslySetInnerHTML!=null)throw Error(s(91));return Q({},t,{value:void 0,defaultValue:void 0,children:""+e._wrapperState.initialValue})}function qt(e,t){var n=t.value;if(n==null){if(n=t.children,t=t.defaultValue,n!=null){if(t!=null)throw Error(s(92));if(we(n)){if(1<n.length)throw Error(s(93));n=n[0]}t=n}t==null&&(t=""),n=t}e._wrapperState={initialValue:Se(n)}}function sn(e,t){var n=Se(t.value),r=Se(t.defaultValue);n!=null&&(n=""+n,n!==e.value&&(e.value=n),t.defaultValue==null&&e.defaultValue!==n&&(e.defaultValue=n)),r!=null&&(e.defaultValue=""+r)}function Dn(e){var t=e.textContent;t===e._wrapperState.initialValue&&t!==""&&t!==null&&(e.value=t)}function lr(e){switch(e){case"svg":return"http://www.w3.org/2000/svg";case"math":return"http://www.w3.org/1998/Math/MathML";default:return"http://www.w3.org/1999/xhtml"}}function On(e,t){return e==null||e==="http://www.w3.org/1999/xhtml"?lr(t):e==="http://www.w3.org/2000/svg"&&t==="foreignObject"?"http://www.w3.org/1999/xhtml":e}var Bn,Tr=(function(e){return typeof MSApp<"u"&&MSApp.execUnsafeLocalFunction?function(t,n,r,i){MSApp.execUnsafeLocalFunction(function(){return e(t,n,r,i)})}:e})(function(e,t){if(e.namespaceURI!=="http://www.w3.org/2000/svg"||"innerHTML"in e)e.innerHTML=t;else{for(Bn=Bn||document.createElement("div"),Bn.innerHTML="<svg>"+t.valueOf().toString()+"</svg>",t=Bn.firstChild;e.firstChild;)e.removeChild(e.firstChild);for(;t.firstChild;)e.appendChild(t.firstChild)}});function un(e,t){if(t){var n=e.firstChild;if(n&&n===e.lastChild&&n.nodeType===3){n.nodeValue=t;return}}e.textContent=t}var Xt={animationIterationCount:!0,aspectRatio:!0,borderImageOutset:!0,borderImageSlice:!0,borderImageWidth:!0,boxFlex:!0,boxFlexGroup:!0,boxOrdinalGroup:!0,columnCount:!0,columns:!0,flex:!0,flexGrow:!0,flexPositive:!0,flexShrink:!0,flexNegative:!0,flexOrder:!0,gridArea:!0,gridRow:!0,gridRowEnd:!0,gridRowSpan:!0,gridRowStart:!0,gridColumn:!0,gridColumnEnd:!0,gridColumnSpan:!0,gridColumnStart:!0,fontWeight:!0,lineClamp:!0,lineHeight:!0,opacity:!0,order:!0,orphans:!0,tabSize:!0,widows:!0,zIndex:!0,zoom:!0,fillOpacity:!0,floodOpacity:!0,stopOpacity:!0,strokeDasharray:!0,strokeDashoffset:!0,strokeMiterlimit:!0,strokeOpacity:!0,strokeWidth:!0},Qo=["Webkit","ms","Moz","O"];Object.keys(Xt).forEach(function(e){Qo.forEach(function(t){t=t+e.charAt(0).toUpperCase()+e.substring(1),Xt[t]=Xt[e]})});function he(e,t,n){return t==null||typeof t=="boolean"||t===""?"":n||typeof t!="number"||t===0||Xt.hasOwnProperty(e)&&Xt[e]?(""+t).trim():t+"px"}function L(e,t){e=e.style;for(var n in t)if(t.hasOwnProperty(n)){var r=n.indexOf("--")===0,i=he(n,t[n],r);n==="float"&&(n="cssFloat"),r?e.setProperty(n,i):e[n]=i}}var Ce=Q({menuitem:!0},{area:!0,base:!0,br:!0,col:!0,embed:!0,hr:!0,img:!0,input:!0,keygen:!0,link:!0,meta:!0,param:!0,source:!0,track:!0,wbr:!0});function Pe(e,t){if(t){if(Ce[e]&&(t.children!=null||t.dangerouslySetInnerHTML!=null))throw Error(s(137,e));if(t.dangerouslySetInnerHTML!=null){if(t.children!=null)throw Error(s(60));if(typeof t.dangerouslySetInnerHTML!="object"||!("__html"in t.dangerouslySetInnerHTML))throw Error(s(61))}if(t.style!=null&&typeof t.style!="object")throw Error(s(62))}}function st(e,t){if(e.indexOf("-")===-1)return typeof t.is=="string";switch(e){case"annotation-xml":case"color-profile":case"font-face":case"font-face-src":case"font-face-uri":case"font-face-format":case"font-face-name":case"missing-glyph":return!1;default:return!0}}var dt=null;function $t(e){return e=e.target||e.srcElement||window,e.correspondingUseElement&&(e=e.correspondingUseElement),e.nodeType===3?e.parentNode:e}var He=null,rt=null,Yt=null;function St(e){if(e=ei(e)){if(typeof He!="function")throw Error(s(280));var t=e.stateNode;t&&(t=Vi(t),He(e.stateNode,e.type,t))}}function jt(e){rt?Yt?Yt.push(e):Yt=[e]:rt=e}function cn(){if(rt){var e=rt,t=Yt;if(Yt=rt=null,St(e),t)for(e=0;e<t.length;e++)St(t[e])}}function Oe(e,t){return e(t)}function Ke(){}var Dt=!1;function Ot(e,t,n){if(Dt)return e(t,n);Dt=!0;try{return Oe(e,t,n)}finally{Dt=!1,(rt!==null||Yt!==null)&&(Ke(),cn())}}function vt(e,t){var n=e.stateNode;if(n===null)return null;var r=Vi(n);if(r===null)return null;n=r[t];e:switch(t){case"onClick":case"onClickCapture":case"onDoubleClick":case"onDoubleClickCapture":case"onMouseDown":case"onMouseDownCapture":case"onMouseMove":case"onMouseMoveCapture":case"onMouseUp":case"onMouseUpCapture":case"onMouseEnter":(r=!r.disabled)||(e=e.type,r=!(e==="button"||e==="input"||e==="select"||e==="textarea")),e=!r;break e;default:e=!1}if(e)return null;if(n&&typeof n!="function")throw Error(s(231,t,typeof n));return n}var Kt=!1;if(y)try{var dn={};Object.defineProperty(dn,"passive",{get:function(){Kt=!0}}),window.addEventListener("test",dn,dn),window.removeEventListener("test",dn,dn)}catch{Kt=!1}function wi(e,t,n,r,i,a,c,h,v){var P=Array.prototype.slice.call(arguments,3);try{t.apply(n,P)}catch($){this.onError($)}}var _r=!1,ki=null,Si=!1,Ul=null,bd={onError:function(e){_r=!0,ki=e}};function wd(e,t,n,r,i,a,c,h,v){_r=!1,ki=null,wi.apply(bd,arguments)}function kd(e,t,n,r,i,a,c,h,v){if(wd.apply(this,arguments),_r){if(_r){var P=ki;_r=!1,ki=null}else throw Error(s(198));Si||(Si=!0,Ul=P)}}function Un(e){var t=e,n=e;if(e.alternate)for(;t.return;)t=t.return;else{e=t;do t=e,(t.flags&4098)!==0&&(n=t.return),e=t.return;while(e)}return t.tag===3?n:null}function qo(e){if(e.tag===13){var t=e.memoizedState;if(t===null&&(e=e.alternate,e!==null&&(t=e.memoizedState)),t!==null)return t.dehydrated}return null}function Xo(e){if(Un(e)!==e)throw Error(s(188))}function Sd(e){var t=e.alternate;if(!t){if(t=Un(e),t===null)throw Error(s(188));return t!==e?null:e}for(var n=e,r=t;;){var i=n.return;if(i===null)break;var a=i.alternate;if(a===null){if(r=i.return,r!==null){n=r;continue}break}if(i.child===a.child){for(a=i.child;a;){if(a===n)return Xo(i),e;if(a===r)return Xo(i),t;a=a.sibling}throw Error(s(188))}if(n.return!==r.return)n=i,r=a;else{for(var c=!1,h=i.child;h;){if(h===n){c=!0,n=i,r=a;break}if(h===r){c=!0,r=i,n=a;break}h=h.sibling}if(!c){for(h=a.child;h;){if(h===n){c=!0,n=a,r=i;break}if(h===r){c=!0,r=a,n=i;break}h=h.sibling}if(!c)throw Error(s(189))}}if(n.alternate!==r)throw Error(s(190))}if(n.tag!==3)throw Error(s(188));return n.stateNode.current===n?e:t}function Yo(e){return e=Sd(e),e!==null?Ko(e):null}function Ko(e){if(e.tag===5||e.tag===6)return e;for(e=e.child;e!==null;){var t=Ko(e);if(t!==null)return t;e=e.sibling}return null}var Go=u.unstable_scheduleCallback,Jo=u.unstable_cancelCallback,jd=u.unstable_shouldYield,Cd=u.unstable_requestPaint,Be=u.unstable_now,Nd=u.unstable_getCurrentPriorityLevel,Wl=u.unstable_ImmediatePriority,Zo=u.unstable_UserBlockingPriority,ji=u.unstable_NormalPriority,Ed=u.unstable_LowPriority,es=u.unstable_IdlePriority,Ci=null,Bt=null;function Fd(e){if(Bt&&typeof Bt.onCommitFiberRoot=="function")try{Bt.onCommitFiberRoot(Ci,e,void 0,(e.current.flags&128)===128)}catch{}}var zt=Math.clz32?Math.clz32:zd,Pd=Math.log,Rd=Math.LN2;function zd(e){return e>>>=0,e===0?32:31-(Pd(e)/Rd|0)|0}var Ni=64,Ei=4194304;function Ar(e){switch(e&-e){case 1:return 1;case 2:return 2;case 4:return 4;case 8:return 8;case 16:return 16;case 32:return 32;case 64:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:return e&4194240;case 4194304:case 8388608:case 16777216:case 33554432:case 67108864:return e&130023424;case 134217728:return 134217728;case 268435456:return 268435456;case 536870912:return 536870912;case 1073741824:return 1073741824;default:return e}}function Fi(e,t){var n=e.pendingLanes;if(n===0)return 0;var r=0,i=e.suspendedLanes,a=e.pingedLanes,c=n&268435455;if(c!==0){var h=c&~i;h!==0?r=Ar(h):(a&=c,a!==0&&(r=Ar(a)))}else c=n&~i,c!==0?r=Ar(c):a!==0&&(r=Ar(a));if(r===0)return 0;if(t!==0&&t!==r&&(t&i)===0&&(i=r&-r,a=t&-t,i>=a||i===16&&(a&4194240)!==0))return t;if((r&4)!==0&&(r|=n&16),t=e.entangledLanes,t!==0)for(e=e.entanglements,t&=r;0<t;)n=31-zt(t),i=1<<n,r|=e[n],t&=~i;return r}function Ld(e,t){switch(e){case 1:case 2:case 4:return t+250;case 8:case 16:case 32:case 64:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:return t+5e3;case 4194304:case 8388608:case 16777216:case 33554432:case 67108864:return-1;case 134217728:case 268435456:case 536870912:case 1073741824:return-1;default:return-1}}function Md(e,t){for(var n=e.suspendedLanes,r=e.pingedLanes,i=e.expirationTimes,a=e.pendingLanes;0<a;){var c=31-zt(a),h=1<<c,v=i[c];v===-1?((h&n)===0||(h&r)!==0)&&(i[c]=Ld(h,t)):v<=t&&(e.expiredLanes|=h),a&=~h}}function Vl(e){return e=e.pendingLanes&-1073741825,e!==0?e:e&1073741824?1073741824:0}function ts(){var e=Ni;return Ni<<=1,(Ni&4194240)===0&&(Ni=64),e}function Hl(e){for(var t=[],n=0;31>n;n++)t.push(e);return t}function Ir(e,t,n){e.pendingLanes|=t,t!==536870912&&(e.suspendedLanes=0,e.pingedLanes=0),e=e.eventTimes,t=31-zt(t),e[t]=n}function Td(e,t){var n=e.pendingLanes&~t;e.pendingLanes=t,e.suspendedLanes=0,e.pingedLanes=0,e.expiredLanes&=t,e.mutableReadLanes&=t,e.entangledLanes&=t,t=e.entanglements;var r=e.eventTimes;for(e=e.expirationTimes;0<n;){var i=31-zt(n),a=1<<i;t[i]=0,r[i]=-1,e[i]=-1,n&=~a}}function Ql(e,t){var n=e.entangledLanes|=t;for(e=e.entanglements;n;){var r=31-zt(n),i=1<<r;i&t|e[r]&t&&(e[r]|=t),n&=~i}}var Ne=0;function ns(e){return e&=-e,1<e?4<e?(e&268435455)!==0?16:536870912:4:1}var rs,ql,is,ls,as,Xl=!1,Pi=[],fn=null,pn=null,mn=null,$r=new Map,Dr=new Map,hn=[],_d="mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset submit".split(" ");function os(e,t){switch(e){case"focusin":case"focusout":fn=null;break;case"dragenter":case"dragleave":pn=null;break;case"mouseover":case"mouseout":mn=null;break;case"pointerover":case"pointerout":$r.delete(t.pointerId);break;case"gotpointercapture":case"lostpointercapture":Dr.delete(t.pointerId)}}function Or(e,t,n,r,i,a){return e===null||e.nativeEvent!==a?(e={blockedOn:t,domEventName:n,eventSystemFlags:r,nativeEvent:a,targetContainers:[i]},t!==null&&(t=ei(t),t!==null&&ql(t)),e):(e.eventSystemFlags|=r,t=e.targetContainers,i!==null&&t.indexOf(i)===-1&&t.push(i),e)}function Ad(e,t,n,r,i){switch(t){case"focusin":return fn=Or(fn,e,t,n,r,i),!0;case"dragenter":return pn=Or(pn,e,t,n,r,i),!0;case"mouseover":return mn=Or(mn,e,t,n,r,i),!0;case"pointerover":var a=i.pointerId;return $r.set(a,Or($r.get(a)||null,e,t,n,r,i)),!0;case"gotpointercapture":return a=i.pointerId,Dr.set(a,Or(Dr.get(a)||null,e,t,n,r,i)),!0}return!1}function ss(e){var t=Wn(e.target);if(t!==null){var n=Un(t);if(n!==null){if(t=n.tag,t===13){if(t=qo(n),t!==null){e.blockedOn=t,as(e.priority,function(){is(n)});return}}else if(t===3&&n.stateNode.current.memoizedState.isDehydrated){e.blockedOn=n.tag===3?n.stateNode.containerInfo:null;return}}}e.blockedOn=null}function Ri(e){if(e.blockedOn!==null)return!1;for(var t=e.targetContainers;0<t.length;){var n=Kl(e.domEventName,e.eventSystemFlags,t[0],e.nativeEvent);if(n===null){n=e.nativeEvent;var r=new n.constructor(n.type,n);dt=r,n.target.dispatchEvent(r),dt=null}else return t=ei(n),t!==null&&ql(t),e.blockedOn=n,!1;t.shift()}return!0}function us(e,t,n){Ri(e)&&n.delete(t)}function Id(){Xl=!1,fn!==null&&Ri(fn)&&(fn=null),pn!==null&&Ri(pn)&&(pn=null),mn!==null&&Ri(mn)&&(mn=null),$r.forEach(us),Dr.forEach(us)}function Br(e,t){e.blockedOn===t&&(e.blockedOn=null,Xl||(Xl=!0,u.unstable_scheduleCallback(u.unstable_NormalPriority,Id)))}function Ur(e){function t(i){return Br(i,e)}if(0<Pi.length){Br(Pi[0],e);for(var n=1;n<Pi.length;n++){var r=Pi[n];r.blockedOn===e&&(r.blockedOn=null)}}for(fn!==null&&Br(fn,e),pn!==null&&Br(pn,e),mn!==null&&Br(mn,e),$r.forEach(t),Dr.forEach(t),n=0;n<hn.length;n++)r=hn[n],r.blockedOn===e&&(r.blockedOn=null);for(;0<hn.length&&(n=hn[0],n.blockedOn===null);)ss(n),n.blockedOn===null&&hn.shift()}var ar=T.ReactCurrentBatchConfig,zi=!0;function $d(e,t,n,r){var i=Ne,a=ar.transition;ar.transition=null;try{Ne=1,Yl(e,t,n,r)}finally{Ne=i,ar.transition=a}}function Dd(e,t,n,r){var i=Ne,a=ar.transition;ar.transition=null;try{Ne=4,Yl(e,t,n,r)}finally{Ne=i,ar.transition=a}}function Yl(e,t,n,r){if(zi){var i=Kl(e,t,n,r);if(i===null)pa(e,t,r,Li,n),os(e,r);else if(Ad(i,e,t,n,r))r.stopPropagation();else if(os(e,r),t&4&&-1<_d.indexOf(e)){for(;i!==null;){var a=ei(i);if(a!==null&&rs(a),a=Kl(e,t,n,r),a===null&&pa(e,t,r,Li,n),a===i)break;i=a}i!==null&&r.stopPropagation()}else pa(e,t,r,null,n)}}var Li=null;function Kl(e,t,n,r){if(Li=null,e=$t(r),e=Wn(e),e!==null)if(t=Un(e),t===null)e=null;else if(n=t.tag,n===13){if(e=qo(t),e!==null)return e;e=null}else if(n===3){if(t.stateNode.current.memoizedState.isDehydrated)return t.tag===3?t.stateNode.containerInfo:null;e=null}else t!==e&&(e=null);return Li=e,null}function cs(e){switch(e){case"cancel":case"click":case"close":case"contextmenu":case"copy":case"cut":case"auxclick":case"dblclick":case"dragend":case"dragstart":case"drop":case"focusin":case"focusout":case"input":case"invalid":case"keydown":case"keypress":case"keyup":case"mousedown":case"mouseup":case"paste":case"pause":case"play":case"pointercancel":case"pointerdown":case"pointerup":case"ratechange":case"reset":case"resize":case"seeked":case"submit":case"touchcancel":case"touchend":case"touchstart":case"volumechange":case"change":case"selectionchange":case"textInput":case"compositionstart":case"compositionend":case"compositionupdate":case"beforeblur":case"afterblur":case"beforeinput":case"blur":case"fullscreenchange":case"focus":case"hashchange":case"popstate":case"select":case"selectstart":return 1;case"drag":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"mousemove":case"mouseout":case"mouseover":case"pointermove":case"pointerout":case"pointerover":case"scroll":case"toggle":case"touchmove":case"wheel":case"mouseenter":case"mouseleave":case"pointerenter":case"pointerleave":return 4;case"message":switch(Nd()){case Wl:return 1;case Zo:return 4;case ji:case Ed:return 16;case es:return 536870912;default:return 16}default:return 16}}var gn=null,Gl=null,Mi=null;function ds(){if(Mi)return Mi;var e,t=Gl,n=t.length,r,i="value"in gn?gn.value:gn.textContent,a=i.length;for(e=0;e<n&&t[e]===i[e];e++);var c=n-e;for(r=1;r<=c&&t[n-r]===i[a-r];r++);return Mi=i.slice(e,1<r?1-r:void 0)}function Ti(e){var t=e.keyCode;return"charCode"in e?(e=e.charCode,e===0&&t===13&&(e=13)):e=t,e===10&&(e=13),32<=e||e===13?e:0}function _i(){return!0}function fs(){return!1}function yt(e){function t(n,r,i,a,c){this._reactName=n,this._targetInst=i,this.type=r,this.nativeEvent=a,this.target=c,this.currentTarget=null;for(var h in e)e.hasOwnProperty(h)&&(n=e[h],this[h]=n?n(a):a[h]);return this.isDefaultPrevented=(a.defaultPrevented!=null?a.defaultPrevented:a.returnValue===!1)?_i:fs,this.isPropagationStopped=fs,this}return Q(t.prototype,{preventDefault:function(){this.defaultPrevented=!0;var n=this.nativeEvent;n&&(n.preventDefault?n.preventDefault():typeof n.returnValue!="unknown"&&(n.returnValue=!1),this.isDefaultPrevented=_i)},stopPropagation:function(){var n=this.nativeEvent;n&&(n.stopPropagation?n.stopPropagation():typeof n.cancelBubble!="unknown"&&(n.cancelBubble=!0),this.isPropagationStopped=_i)},persist:function(){},isPersistent:_i}),t}var or={eventPhase:0,bubbles:0,cancelable:0,timeStamp:function(e){return e.timeStamp||Date.now()},defaultPrevented:0,isTrusted:0},Jl=yt(or),Wr=Q({},or,{view:0,detail:0}),Od=yt(Wr),Zl,ea,Vr,Ai=Q({},Wr,{screenX:0,screenY:0,clientX:0,clientY:0,pageX:0,pageY:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,getModifierState:na,button:0,buttons:0,relatedTarget:function(e){return e.relatedTarget===void 0?e.fromElement===e.srcElement?e.toElement:e.fromElement:e.relatedTarget},movementX:function(e){return"movementX"in e?e.movementX:(e!==Vr&&(Vr&&e.type==="mousemove"?(Zl=e.screenX-Vr.screenX,ea=e.screenY-Vr.screenY):ea=Zl=0,Vr=e),Zl)},movementY:function(e){return"movementY"in e?e.movementY:ea}}),ps=yt(Ai),Bd=Q({},Ai,{dataTransfer:0}),Ud=yt(Bd),Wd=Q({},Wr,{relatedTarget:0}),ta=yt(Wd),Vd=Q({},or,{animationName:0,elapsedTime:0,pseudoElement:0}),Hd=yt(Vd),Qd=Q({},or,{clipboardData:function(e){return"clipboardData"in e?e.clipboardData:window.clipboardData}}),qd=yt(Qd),Xd=Q({},or,{data:0}),ms=yt(Xd),Yd={Esc:"Escape",Spacebar:" ",Left:"ArrowLeft",Up:"ArrowUp",Right:"ArrowRight",Down:"ArrowDown",Del:"Delete",Win:"OS",Menu:"ContextMenu",Apps:"ContextMenu",Scroll:"ScrollLock",MozPrintableKey:"Unidentified"},Kd={8:"Backspace",9:"Tab",12:"Clear",13:"Enter",16:"Shift",17:"Control",18:"Alt",19:"Pause",20:"CapsLock",27:"Escape",32:" ",33:"PageUp",34:"PageDown",35:"End",36:"Home",37:"ArrowLeft",38:"ArrowUp",39:"ArrowRight",40:"ArrowDown",45:"Insert",46:"Delete",112:"F1",113:"F2",114:"F3",115:"F4",116:"F5",117:"F6",118:"F7",119:"F8",120:"F9",121:"F10",122:"F11",123:"F12",144:"NumLock",145:"ScrollLock",224:"Meta"},Gd={Alt:"altKey",Control:"ctrlKey",Meta:"metaKey",Shift:"shiftKey"};function Jd(e){var t=this.nativeEvent;return t.getModifierState?t.getModifierState(e):(e=Gd[e])?!!t[e]:!1}function na(){return Jd}var Zd=Q({},Wr,{key:function(e){if(e.key){var t=Yd[e.key]||e.key;if(t!=="Unidentified")return t}return e.type==="keypress"?(e=Ti(e),e===13?"Enter":String.fromCharCode(e)):e.type==="keydown"||e.type==="keyup"?Kd[e.keyCode]||"Unidentified":""},code:0,location:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,repeat:0,locale:0,getModifierState:na,charCode:function(e){return e.type==="keypress"?Ti(e):0},keyCode:function(e){return e.type==="keydown"||e.type==="keyup"?e.keyCode:0},which:function(e){return e.type==="keypress"?Ti(e):e.type==="keydown"||e.type==="keyup"?e.keyCode:0}}),ef=yt(Zd),tf=Q({},Ai,{pointerId:0,width:0,height:0,pressure:0,tangentialPressure:0,tiltX:0,tiltY:0,twist:0,pointerType:0,isPrimary:0}),hs=yt(tf),nf=Q({},Wr,{touches:0,targetTouches:0,changedTouches:0,altKey:0,metaKey:0,ctrlKey:0,shiftKey:0,getModifierState:na}),rf=yt(nf),lf=Q({},or,{propertyName:0,elapsedTime:0,pseudoElement:0}),af=yt(lf),of=Q({},Ai,{deltaX:function(e){return"deltaX"in e?e.deltaX:"wheelDeltaX"in e?-e.wheelDeltaX:0},deltaY:function(e){return"deltaY"in e?e.deltaY:"wheelDeltaY"in e?-e.wheelDeltaY:"wheelDelta"in e?-e.wheelDelta:0},deltaZ:0,deltaMode:0}),sf=yt(of),uf=[9,13,27,32],ra=y&&"CompositionEvent"in window,Hr=null;y&&"documentMode"in document&&(Hr=document.documentMode);var cf=y&&"TextEvent"in window&&!Hr,gs=y&&(!ra||Hr&&8<Hr&&11>=Hr),xs=" ",vs=!1;function ys(e,t){switch(e){case"keyup":return uf.indexOf(t.keyCode)!==-1;case"keydown":return t.keyCode!==229;case"keypress":case"mousedown":case"focusout":return!0;default:return!1}}function bs(e){return e=e.detail,typeof e=="object"&&"data"in e?e.data:null}var sr=!1;function df(e,t){switch(e){case"compositionend":return bs(t);case"keypress":return t.which!==32?null:(vs=!0,xs);case"textInput":return e=t.data,e===xs&&vs?null:e;default:return null}}function ff(e,t){if(sr)return e==="compositionend"||!ra&&ys(e,t)?(e=ds(),Mi=Gl=gn=null,sr=!1,e):null;switch(e){case"paste":return null;case"keypress":if(!(t.ctrlKey||t.altKey||t.metaKey)||t.ctrlKey&&t.altKey){if(t.char&&1<t.char.length)return t.char;if(t.which)return String.fromCharCode(t.which)}return null;case"compositionend":return gs&&t.locale!=="ko"?null:t.data;default:return null}}var pf={color:!0,date:!0,datetime:!0,"datetime-local":!0,email:!0,month:!0,number:!0,password:!0,range:!0,search:!0,tel:!0,text:!0,time:!0,url:!0,week:!0};function ws(e){var t=e&&e.nodeName&&e.nodeName.toLowerCase();return t==="input"?!!pf[e.type]:t==="textarea"}function ks(e,t,n,r){jt(r),t=Bi(t,"onChange"),0<t.length&&(n=new Jl("onChange","change",null,n,r),e.push({event:n,listeners:t}))}var Qr=null,qr=null;function mf(e){Os(e,0)}function Ii(e){var t=pr(e);if(Lr(t))return e}function hf(e,t){if(e==="change")return t}var Ss=!1;if(y){var ia;if(y){var la="oninput"in document;if(!la){var js=document.createElement("div");js.setAttribute("oninput","return;"),la=typeof js.oninput=="function"}ia=la}else ia=!1;Ss=ia&&(!document.documentMode||9<document.documentMode)}function Cs(){Qr&&(Qr.detachEvent("onpropertychange",Ns),qr=Qr=null)}function Ns(e){if(e.propertyName==="value"&&Ii(qr)){var t=[];ks(t,qr,e,$t(e)),Ot(mf,t)}}function gf(e,t,n){e==="focusin"?(Cs(),Qr=t,qr=n,Qr.attachEvent("onpropertychange",Ns)):e==="focusout"&&Cs()}function xf(e){if(e==="selectionchange"||e==="keyup"||e==="keydown")return Ii(qr)}function vf(e,t){if(e==="click")return Ii(t)}function yf(e,t){if(e==="input"||e==="change")return Ii(t)}function bf(e,t){return e===t&&(e!==0||1/e===1/t)||e!==e&&t!==t}var Lt=typeof Object.is=="function"?Object.is:bf;function Xr(e,t){if(Lt(e,t))return!0;if(typeof e!="object"||e===null||typeof t!="object"||t===null)return!1;var n=Object.keys(e),r=Object.keys(t);if(n.length!==r.length)return!1;for(r=0;r<n.length;r++){var i=n[r];if(!w.call(t,i)||!Lt(e[i],t[i]))return!1}return!0}function Es(e){for(;e&&e.firstChild;)e=e.firstChild;return e}function Fs(e,t){var n=Es(e);e=0;for(var r;n;){if(n.nodeType===3){if(r=e+n.textContent.length,e<=t&&r>=t)return{node:n,offset:t-e};e=r}e:{for(;n;){if(n.nextSibling){n=n.nextSibling;break e}n=n.parentNode}n=void 0}n=Es(n)}}function Ps(e,t){return e&&t?e===t?!0:e&&e.nodeType===3?!1:t&&t.nodeType===3?Ps(e,t.parentNode):"contains"in e?e.contains(t):e.compareDocumentPosition?!!(e.compareDocumentPosition(t)&16):!1:!1}function Rs(){for(var e=window,t=$n();t instanceof e.HTMLIFrameElement;){try{var n=typeof t.contentWindow.location.href=="string"}catch{n=!1}if(n)e=t.contentWindow;else break;t=$n(e.document)}return t}function aa(e){var t=e&&e.nodeName&&e.nodeName.toLowerCase();return t&&(t==="input"&&(e.type==="text"||e.type==="search"||e.type==="tel"||e.type==="url"||e.type==="password")||t==="textarea"||e.contentEditable==="true")}function wf(e){var t=Rs(),n=e.focusedElem,r=e.selectionRange;if(t!==n&&n&&n.ownerDocument&&Ps(n.ownerDocument.documentElement,n)){if(r!==null&&aa(n)){if(t=r.start,e=r.end,e===void 0&&(e=t),"selectionStart"in n)n.selectionStart=t,n.selectionEnd=Math.min(e,n.value.length);else if(e=(t=n.ownerDocument||document)&&t.defaultView||window,e.getSelection){e=e.getSelection();var i=n.textContent.length,a=Math.min(r.start,i);r=r.end===void 0?a:Math.min(r.end,i),!e.extend&&a>r&&(i=r,r=a,a=i),i=Fs(n,a);var c=Fs(n,r);i&&c&&(e.rangeCount!==1||e.anchorNode!==i.node||e.anchorOffset!==i.offset||e.focusNode!==c.node||e.focusOffset!==c.offset)&&(t=t.createRange(),t.setStart(i.node,i.offset),e.removeAllRanges(),a>r?(e.addRange(t),e.extend(c.node,c.offset)):(t.setEnd(c.node,c.offset),e.addRange(t)))}}for(t=[],e=n;e=e.parentNode;)e.nodeType===1&&t.push({element:e,left:e.scrollLeft,top:e.scrollTop});for(typeof n.focus=="function"&&n.focus(),n=0;n<t.length;n++)e=t[n],e.element.scrollLeft=e.left,e.element.scrollTop=e.top}}var kf=y&&"documentMode"in document&&11>=document.documentMode,ur=null,oa=null,Yr=null,sa=!1;function zs(e,t,n){var r=n.window===n?n.document:n.nodeType===9?n:n.ownerDocument;sa||ur==null||ur!==$n(r)||(r=ur,"selectionStart"in r&&aa(r)?r={start:r.selectionStart,end:r.selectionEnd}:(r=(r.ownerDocument&&r.ownerDocument.defaultView||window).getSelection(),r={anchorNode:r.anchorNode,anchorOffset:r.anchorOffset,focusNode:r.focusNode,focusOffset:r.focusOffset}),Yr&&Xr(Yr,r)||(Yr=r,r=Bi(oa,"onSelect"),0<r.length&&(t=new Jl("onSelect","select",null,t,n),e.push({event:t,listeners:r}),t.target=ur)))}function $i(e,t){var n={};return n[e.toLowerCase()]=t.toLowerCase(),n["Webkit"+e]="webkit"+t,n["Moz"+e]="moz"+t,n}var cr={animationend:$i("Animation","AnimationEnd"),animationiteration:$i("Animation","AnimationIteration"),animationstart:$i("Animation","AnimationStart"),transitionend:$i("Transition","TransitionEnd")},ua={},Ls={};y&&(Ls=document.createElement("div").style,"AnimationEvent"in window||(delete cr.animationend.animation,delete cr.animationiteration.animation,delete cr.animationstart.animation),"TransitionEvent"in window||delete cr.transitionend.transition);function Di(e){if(ua[e])return ua[e];if(!cr[e])return e;var t=cr[e],n;for(n in t)if(t.hasOwnProperty(n)&&n in Ls)return ua[e]=t[n];return e}var Ms=Di("animationend"),Ts=Di("animationiteration"),_s=Di("animationstart"),As=Di("transitionend"),Is=new Map,$s="abort auxClick cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");function xn(e,t){Is.set(e,t),p(t,[e])}for(var ca=0;ca<$s.length;ca++){var da=$s[ca],Sf=da.toLowerCase(),jf=da[0].toUpperCase()+da.slice(1);xn(Sf,"on"+jf)}xn(Ms,"onAnimationEnd"),xn(Ts,"onAnimationIteration"),xn(_s,"onAnimationStart"),xn("dblclick","onDoubleClick"),xn("focusin","onFocus"),xn("focusout","onBlur"),xn(As,"onTransitionEnd"),m("onMouseEnter",["mouseout","mouseover"]),m("onMouseLeave",["mouseout","mouseover"]),m("onPointerEnter",["pointerout","pointerover"]),m("onPointerLeave",["pointerout","pointerover"]),p("onChange","change click focusin focusout input keydown keyup selectionchange".split(" ")),p("onSelect","focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" ")),p("onBeforeInput",["compositionend","keypress","textInput","paste"]),p("onCompositionEnd","compositionend focusout keydown keypress keyup mousedown".split(" ")),p("onCompositionStart","compositionstart focusout keydown keypress keyup mousedown".split(" ")),p("onCompositionUpdate","compositionupdate focusout keydown keypress keyup mousedown".split(" "));var Kr="abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "),Cf=new Set("cancel close invalid load scroll toggle".split(" ").concat(Kr));function Ds(e,t,n){var r=e.type||"unknown-event";e.currentTarget=n,kd(r,t,void 0,e),e.currentTarget=null}function Os(e,t){t=(t&4)!==0;for(var n=0;n<e.length;n++){var r=e[n],i=r.event;r=r.listeners;e:{var a=void 0;if(t)for(var c=r.length-1;0<=c;c--){var h=r[c],v=h.instance,P=h.currentTarget;if(h=h.listener,v!==a&&i.isPropagationStopped())break e;Ds(i,h,P),a=v}else for(c=0;c<r.length;c++){if(h=r[c],v=h.instance,P=h.currentTarget,h=h.listener,v!==a&&i.isPropagationStopped())break e;Ds(i,h,P),a=v}}}if(Si)throw e=Ul,Si=!1,Ul=null,e}function ze(e,t){var n=t[ya];n===void 0&&(n=t[ya]=new Set);var r=e+"__bubble";n.has(r)||(Bs(t,e,2,!1),n.add(r))}function fa(e,t,n){var r=0;t&&(r|=4),Bs(n,e,r,t)}var Oi="_reactListening"+Math.random().toString(36).slice(2);function Gr(e){if(!e[Oi]){e[Oi]=!0,d.forEach(function(n){n!=="selectionchange"&&(Cf.has(n)||fa(n,!1,e),fa(n,!0,e))});var t=e.nodeType===9?e:e.ownerDocument;t===null||t[Oi]||(t[Oi]=!0,fa("selectionchange",!1,t))}}function Bs(e,t,n,r){switch(cs(t)){case 1:var i=$d;break;case 4:i=Dd;break;default:i=Yl}n=i.bind(null,t,n,e),i=void 0,!Kt||t!=="touchstart"&&t!=="touchmove"&&t!=="wheel"||(i=!0),r?i!==void 0?e.addEventListener(t,n,{capture:!0,passive:i}):e.addEventListener(t,n,!0):i!==void 0?e.addEventListener(t,n,{passive:i}):e.addEventListener(t,n,!1)}function pa(e,t,n,r,i){var a=r;if((t&1)===0&&(t&2)===0&&r!==null)e:for(;;){if(r===null)return;var c=r.tag;if(c===3||c===4){var h=r.stateNode.containerInfo;if(h===i||h.nodeType===8&&h.parentNode===i)break;if(c===4)for(c=r.return;c!==null;){var v=c.tag;if((v===3||v===4)&&(v=c.stateNode.containerInfo,v===i||v.nodeType===8&&v.parentNode===i))return;c=c.return}for(;h!==null;){if(c=Wn(h),c===null)return;if(v=c.tag,v===5||v===6){r=a=c;continue e}h=h.parentNode}}r=r.return}Ot(function(){var P=a,$=$t(n),O=[];e:{var I=Is.get(e);if(I!==void 0){var X=Jl,Z=e;switch(e){case"keypress":if(Ti(n)===0)break e;case"keydown":case"keyup":X=ef;break;case"focusin":Z="focus",X=ta;break;case"focusout":Z="blur",X=ta;break;case"beforeblur":case"afterblur":X=ta;break;case"click":if(n.button===2)break e;case"auxclick":case"dblclick":case"mousedown":case"mousemove":case"mouseup":case"mouseout":case"mouseover":case"contextmenu":X=ps;break;case"drag":case"dragend":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"dragstart":case"drop":X=Ud;break;case"touchcancel":case"touchend":case"touchmove":case"touchstart":X=rf;break;case Ms:case Ts:case _s:X=Hd;break;case As:X=af;break;case"scroll":X=Od;break;case"wheel":X=sf;break;case"copy":case"cut":case"paste":X=qd;break;case"gotpointercapture":case"lostpointercapture":case"pointercancel":case"pointerdown":case"pointermove":case"pointerout":case"pointerover":case"pointerup":X=hs}var ee=(t&4)!==0,Ue=!ee&&e==="scroll",j=ee?I!==null?I+"Capture":null:I;ee=[];for(var k=P,F;k!==null;){F=k;var W=F.stateNode;if(F.tag===5&&W!==null&&(F=W,j!==null&&(W=vt(k,j),W!=null&&ee.push(Jr(k,W,F)))),Ue)break;k=k.return}0<ee.length&&(I=new X(I,Z,null,n,$),O.push({event:I,listeners:ee}))}}if((t&7)===0){e:{if(I=e==="mouseover"||e==="pointerover",X=e==="mouseout"||e==="pointerout",I&&n!==dt&&(Z=n.relatedTarget||n.fromElement)&&(Wn(Z)||Z[Gt]))break e;if((X||I)&&(I=$.window===$?$:(I=$.ownerDocument)?I.defaultView||I.parentWindow:window,X?(Z=n.relatedTarget||n.toElement,X=P,Z=Z?Wn(Z):null,Z!==null&&(Ue=Un(Z),Z!==Ue||Z.tag!==5&&Z.tag!==6)&&(Z=null)):(X=null,Z=P),X!==Z)){if(ee=ps,W="onMouseLeave",j="onMouseEnter",k="mouse",(e==="pointerout"||e==="pointerover")&&(ee=hs,W="onPointerLeave",j="onPointerEnter",k="pointer"),Ue=X==null?I:pr(X),F=Z==null?I:pr(Z),I=new ee(W,k+"leave",X,n,$),I.target=Ue,I.relatedTarget=F,W=null,Wn($)===P&&(ee=new ee(j,k+"enter",Z,n,$),ee.target=F,ee.relatedTarget=Ue,W=ee),Ue=W,X&&Z)t:{for(ee=X,j=Z,k=0,F=ee;F;F=dr(F))k++;for(F=0,W=j;W;W=dr(W))F++;for(;0<k-F;)ee=dr(ee),k--;for(;0<F-k;)j=dr(j),F--;for(;k--;){if(ee===j||j!==null&&ee===j.alternate)break t;ee=dr(ee),j=dr(j)}ee=null}else ee=null;X!==null&&Us(O,I,X,ee,!1),Z!==null&&Ue!==null&&Us(O,Ue,Z,ee,!0)}}e:{if(I=P?pr(P):window,X=I.nodeName&&I.nodeName.toLowerCase(),X==="select"||X==="input"&&I.type==="file")var te=hf;else if(ws(I))if(Ss)te=yf;else{te=xf;var ie=gf}else(X=I.nodeName)&&X.toLowerCase()==="input"&&(I.type==="checkbox"||I.type==="radio")&&(te=vf);if(te&&(te=te(e,P))){ks(O,te,n,$);break e}ie&&ie(e,I,P),e==="focusout"&&(ie=I._wrapperState)&&ie.controlled&&I.type==="number"&&Ie(I,"number",I.value)}switch(ie=P?pr(P):window,e){case"focusin":(ws(ie)||ie.contentEditable==="true")&&(ur=ie,oa=P,Yr=null);break;case"focusout":Yr=oa=ur=null;break;case"mousedown":sa=!0;break;case"contextmenu":case"mouseup":case"dragend":sa=!1,zs(O,n,$);break;case"selectionchange":if(kf)break;case"keydown":case"keyup":zs(O,n,$)}var le;if(ra)e:{switch(e){case"compositionstart":var ae="onCompositionStart";break e;case"compositionend":ae="onCompositionEnd";break e;case"compositionupdate":ae="onCompositionUpdate";break e}ae=void 0}else sr?ys(e,n)&&(ae="onCompositionEnd"):e==="keydown"&&n.keyCode===229&&(ae="onCompositionStart");ae&&(gs&&n.locale!=="ko"&&(sr||ae!=="onCompositionStart"?ae==="onCompositionEnd"&&sr&&(le=ds()):(gn=$,Gl="value"in gn?gn.value:gn.textContent,sr=!0)),ie=Bi(P,ae),0<ie.length&&(ae=new ms(ae,e,null,n,$),O.push({event:ae,listeners:ie}),le?ae.data=le:(le=bs(n),le!==null&&(ae.data=le)))),(le=cf?df(e,n):ff(e,n))&&(P=Bi(P,"onBeforeInput"),0<P.length&&($=new ms("onBeforeInput","beforeinput",null,n,$),O.push({event:$,listeners:P}),$.data=le))}Os(O,t)})}function Jr(e,t,n){return{instance:e,listener:t,currentTarget:n}}function Bi(e,t){for(var n=t+"Capture",r=[];e!==null;){var i=e,a=i.stateNode;i.tag===5&&a!==null&&(i=a,a=vt(e,n),a!=null&&r.unshift(Jr(e,a,i)),a=vt(e,t),a!=null&&r.push(Jr(e,a,i))),e=e.return}return r}function dr(e){if(e===null)return null;do e=e.return;while(e&&e.tag!==5);return e||null}function Us(e,t,n,r,i){for(var a=t._reactName,c=[];n!==null&&n!==r;){var h=n,v=h.alternate,P=h.stateNode;if(v!==null&&v===r)break;h.tag===5&&P!==null&&(h=P,i?(v=vt(n,a),v!=null&&c.unshift(Jr(n,v,h))):i||(v=vt(n,a),v!=null&&c.push(Jr(n,v,h)))),n=n.return}c.length!==0&&e.push({event:t,listeners:c})}var Nf=/\r\n?/g,Ef=/\u0000|\uFFFD/g;function Ws(e){return(typeof e=="string"?e:""+e).replace(Nf,`
`).replace(Ef,"")}function Ui(e,t,n){if(t=Ws(t),Ws(e)!==t&&n)throw Error(s(425))}function Wi(){}var ma=null,ha=null;function ga(e,t){return e==="textarea"||e==="noscript"||typeof t.children=="string"||typeof t.children=="number"||typeof t.dangerouslySetInnerHTML=="object"&&t.dangerouslySetInnerHTML!==null&&t.dangerouslySetInnerHTML.__html!=null}var xa=typeof setTimeout=="function"?setTimeout:void 0,Ff=typeof clearTimeout=="function"?clearTimeout:void 0,Vs=typeof Promise=="function"?Promise:void 0,Pf=typeof queueMicrotask=="function"?queueMicrotask:typeof Vs<"u"?function(e){return Vs.resolve(null).then(e).catch(Rf)}:xa;function Rf(e){setTimeout(function(){throw e})}function va(e,t){var n=t,r=0;do{var i=n.nextSibling;if(e.removeChild(n),i&&i.nodeType===8)if(n=i.data,n==="/$"){if(r===0){e.removeChild(i),Ur(t);return}r--}else n!=="$"&&n!=="$?"&&n!=="$!"||r++;n=i}while(n);Ur(t)}function vn(e){for(;e!=null;e=e.nextSibling){var t=e.nodeType;if(t===1||t===3)break;if(t===8){if(t=e.data,t==="$"||t==="$!"||t==="$?")break;if(t==="/$")return null}}return e}function Hs(e){e=e.previousSibling;for(var t=0;e;){if(e.nodeType===8){var n=e.data;if(n==="$"||n==="$!"||n==="$?"){if(t===0)return e;t--}else n==="/$"&&t++}e=e.previousSibling}return null}var fr=Math.random().toString(36).slice(2),Ut="__reactFiber$"+fr,Zr="__reactProps$"+fr,Gt="__reactContainer$"+fr,ya="__reactEvents$"+fr,zf="__reactListeners$"+fr,Lf="__reactHandles$"+fr;function Wn(e){var t=e[Ut];if(t)return t;for(var n=e.parentNode;n;){if(t=n[Gt]||n[Ut]){if(n=t.alternate,t.child!==null||n!==null&&n.child!==null)for(e=Hs(e);e!==null;){if(n=e[Ut])return n;e=Hs(e)}return t}e=n,n=e.parentNode}return null}function ei(e){return e=e[Ut]||e[Gt],!e||e.tag!==5&&e.tag!==6&&e.tag!==13&&e.tag!==3?null:e}function pr(e){if(e.tag===5||e.tag===6)return e.stateNode;throw Error(s(33))}function Vi(e){return e[Zr]||null}var ba=[],mr=-1;function yn(e){return{current:e}}function Le(e){0>mr||(e.current=ba[mr],ba[mr]=null,mr--)}function Re(e,t){mr++,ba[mr]=e.current,e.current=t}var bn={},it=yn(bn),ft=yn(!1),Vn=bn;function hr(e,t){var n=e.type.contextTypes;if(!n)return bn;var r=e.stateNode;if(r&&r.__reactInternalMemoizedUnmaskedChildContext===t)return r.__reactInternalMemoizedMaskedChildContext;var i={},a;for(a in n)i[a]=t[a];return r&&(e=e.stateNode,e.__reactInternalMemoizedUnmaskedChildContext=t,e.__reactInternalMemoizedMaskedChildContext=i),i}function pt(e){return e=e.childContextTypes,e!=null}function Hi(){Le(ft),Le(it)}function Qs(e,t,n){if(it.current!==bn)throw Error(s(168));Re(it,t),Re(ft,n)}function qs(e,t,n){var r=e.stateNode;if(t=t.childContextTypes,typeof r.getChildContext!="function")return n;r=r.getChildContext();for(var i in r)if(!(i in t))throw Error(s(108,xe(e)||"Unknown",i));return Q({},n,r)}function Qi(e){return e=(e=e.stateNode)&&e.__reactInternalMemoizedMergedChildContext||bn,Vn=it.current,Re(it,e),Re(ft,ft.current),!0}function Xs(e,t,n){var r=e.stateNode;if(!r)throw Error(s(169));n?(e=qs(e,t,Vn),r.__reactInternalMemoizedMergedChildContext=e,Le(ft),Le(it),Re(it,e)):Le(ft),Re(ft,n)}var Jt=null,qi=!1,wa=!1;function Ys(e){Jt===null?Jt=[e]:Jt.push(e)}function Mf(e){qi=!0,Ys(e)}function wn(){if(!wa&&Jt!==null){wa=!0;var e=0,t=Ne;try{var n=Jt;for(Ne=1;e<n.length;e++){var r=n[e];do r=r(!0);while(r!==null)}Jt=null,qi=!1}catch(i){throw Jt!==null&&(Jt=Jt.slice(e+1)),Go(Wl,wn),i}finally{Ne=t,wa=!1}}return null}var gr=[],xr=0,Xi=null,Yi=0,Ct=[],Nt=0,Hn=null,Zt=1,en="";function Qn(e,t){gr[xr++]=Yi,gr[xr++]=Xi,Xi=e,Yi=t}function Ks(e,t,n){Ct[Nt++]=Zt,Ct[Nt++]=en,Ct[Nt++]=Hn,Hn=e;var r=Zt;e=en;var i=32-zt(r)-1;r&=~(1<<i),n+=1;var a=32-zt(t)+i;if(30<a){var c=i-i%5;a=(r&(1<<c)-1).toString(32),r>>=c,i-=c,Zt=1<<32-zt(t)+i|n<<i|r,en=a+e}else Zt=1<<a|n<<i|r,en=e}function ka(e){e.return!==null&&(Qn(e,1),Ks(e,1,0))}function Sa(e){for(;e===Xi;)Xi=gr[--xr],gr[xr]=null,Yi=gr[--xr],gr[xr]=null;for(;e===Hn;)Hn=Ct[--Nt],Ct[Nt]=null,en=Ct[--Nt],Ct[Nt]=null,Zt=Ct[--Nt],Ct[Nt]=null}var bt=null,wt=null,Me=!1,Mt=null;function Gs(e,t){var n=Rt(5,null,null,0);n.elementType="DELETED",n.stateNode=t,n.return=e,t=e.deletions,t===null?(e.deletions=[n],e.flags|=16):t.push(n)}function Js(e,t){switch(e.tag){case 5:var n=e.type;return t=t.nodeType!==1||n.toLowerCase()!==t.nodeName.toLowerCase()?null:t,t!==null?(e.stateNode=t,bt=e,wt=vn(t.firstChild),!0):!1;case 6:return t=e.pendingProps===""||t.nodeType!==3?null:t,t!==null?(e.stateNode=t,bt=e,wt=null,!0):!1;case 13:return t=t.nodeType!==8?null:t,t!==null?(n=Hn!==null?{id:Zt,overflow:en}:null,e.memoizedState={dehydrated:t,treeContext:n,retryLane:1073741824},n=Rt(18,null,null,0),n.stateNode=t,n.return=e,e.child=n,bt=e,wt=null,!0):!1;default:return!1}}function ja(e){return(e.mode&1)!==0&&(e.flags&128)===0}function Ca(e){if(Me){var t=wt;if(t){var n=t;if(!Js(e,t)){if(ja(e))throw Error(s(418));t=vn(n.nextSibling);var r=bt;t&&Js(e,t)?Gs(r,n):(e.flags=e.flags&-4097|2,Me=!1,bt=e)}}else{if(ja(e))throw Error(s(418));e.flags=e.flags&-4097|2,Me=!1,bt=e}}}function Zs(e){for(e=e.return;e!==null&&e.tag!==5&&e.tag!==3&&e.tag!==13;)e=e.return;bt=e}function Ki(e){if(e!==bt)return!1;if(!Me)return Zs(e),Me=!0,!1;var t;if((t=e.tag!==3)&&!(t=e.tag!==5)&&(t=e.type,t=t!=="head"&&t!=="body"&&!ga(e.type,e.memoizedProps)),t&&(t=wt)){if(ja(e))throw eu(),Error(s(418));for(;t;)Gs(e,t),t=vn(t.nextSibling)}if(Zs(e),e.tag===13){if(e=e.memoizedState,e=e!==null?e.dehydrated:null,!e)throw Error(s(317));e:{for(e=e.nextSibling,t=0;e;){if(e.nodeType===8){var n=e.data;if(n==="/$"){if(t===0){wt=vn(e.nextSibling);break e}t--}else n!=="$"&&n!=="$!"&&n!=="$?"||t++}e=e.nextSibling}wt=null}}else wt=bt?vn(e.stateNode.nextSibling):null;return!0}function eu(){for(var e=wt;e;)e=vn(e.nextSibling)}function vr(){wt=bt=null,Me=!1}function Na(e){Mt===null?Mt=[e]:Mt.push(e)}var Tf=T.ReactCurrentBatchConfig;function ti(e,t,n){if(e=n.ref,e!==null&&typeof e!="function"&&typeof e!="object"){if(n._owner){if(n=n._owner,n){if(n.tag!==1)throw Error(s(309));var r=n.stateNode}if(!r)throw Error(s(147,e));var i=r,a=""+e;return t!==null&&t.ref!==null&&typeof t.ref=="function"&&t.ref._stringRef===a?t.ref:(t=function(c){var h=i.refs;c===null?delete h[a]:h[a]=c},t._stringRef=a,t)}if(typeof e!="string")throw Error(s(284));if(!n._owner)throw Error(s(290,e))}return e}function Gi(e,t){throw e=Object.prototype.toString.call(t),Error(s(31,e==="[object Object]"?"object with keys {"+Object.keys(t).join(", ")+"}":e))}function tu(e){var t=e._init;return t(e._payload)}function nu(e){function t(j,k){if(e){var F=j.deletions;F===null?(j.deletions=[k],j.flags|=16):F.push(k)}}function n(j,k){if(!e)return null;for(;k!==null;)t(j,k),k=k.sibling;return null}function r(j,k){for(j=new Map;k!==null;)k.key!==null?j.set(k.key,k):j.set(k.index,k),k=k.sibling;return j}function i(j,k){return j=Pn(j,k),j.index=0,j.sibling=null,j}function a(j,k,F){return j.index=F,e?(F=j.alternate,F!==null?(F=F.index,F<k?(j.flags|=2,k):F):(j.flags|=2,k)):(j.flags|=1048576,k)}function c(j){return e&&j.alternate===null&&(j.flags|=2),j}function h(j,k,F,W){return k===null||k.tag!==6?(k=vo(F,j.mode,W),k.return=j,k):(k=i(k,F),k.return=j,k)}function v(j,k,F,W){var te=F.type;return te===ne?$(j,k,F.props.children,W,F.key):k!==null&&(k.elementType===te||typeof te=="object"&&te!==null&&te.$$typeof===G&&tu(te)===k.type)?(W=i(k,F.props),W.ref=ti(j,k,F),W.return=j,W):(W=wl(F.type,F.key,F.props,null,j.mode,W),W.ref=ti(j,k,F),W.return=j,W)}function P(j,k,F,W){return k===null||k.tag!==4||k.stateNode.containerInfo!==F.containerInfo||k.stateNode.implementation!==F.implementation?(k=yo(F,j.mode,W),k.return=j,k):(k=i(k,F.children||[]),k.return=j,k)}function $(j,k,F,W,te){return k===null||k.tag!==7?(k=er(F,j.mode,W,te),k.return=j,k):(k=i(k,F),k.return=j,k)}function O(j,k,F){if(typeof k=="string"&&k!==""||typeof k=="number")return k=vo(""+k,j.mode,F),k.return=j,k;if(typeof k=="object"&&k!==null){switch(k.$$typeof){case q:return F=wl(k.type,k.key,k.props,null,j.mode,F),F.ref=ti(j,null,k),F.return=j,F;case Y:return k=yo(k,j.mode,F),k.return=j,k;case G:var W=k._init;return O(j,W(k._payload),F)}if(we(k)||J(k))return k=er(k,j.mode,F,null),k.return=j,k;Gi(j,k)}return null}function I(j,k,F,W){var te=k!==null?k.key:null;if(typeof F=="string"&&F!==""||typeof F=="number")return te!==null?null:h(j,k,""+F,W);if(typeof F=="object"&&F!==null){switch(F.$$typeof){case q:return F.key===te?v(j,k,F,W):null;case Y:return F.key===te?P(j,k,F,W):null;case G:return te=F._init,I(j,k,te(F._payload),W)}if(we(F)||J(F))return te!==null?null:$(j,k,F,W,null);Gi(j,F)}return null}function X(j,k,F,W,te){if(typeof W=="string"&&W!==""||typeof W=="number")return j=j.get(F)||null,h(k,j,""+W,te);if(typeof W=="object"&&W!==null){switch(W.$$typeof){case q:return j=j.get(W.key===null?F:W.key)||null,v(k,j,W,te);case Y:return j=j.get(W.key===null?F:W.key)||null,P(k,j,W,te);case G:var ie=W._init;return X(j,k,F,ie(W._payload),te)}if(we(W)||J(W))return j=j.get(F)||null,$(k,j,W,te,null);Gi(k,W)}return null}function Z(j,k,F,W){for(var te=null,ie=null,le=k,ae=k=0,Ze=null;le!==null&&ae<F.length;ae++){le.index>ae?(Ze=le,le=null):Ze=le.sibling;var je=I(j,le,F[ae],W);if(je===null){le===null&&(le=Ze);break}e&&le&&je.alternate===null&&t(j,le),k=a(je,k,ae),ie===null?te=je:ie.sibling=je,ie=je,le=Ze}if(ae===F.length)return n(j,le),Me&&Qn(j,ae),te;if(le===null){for(;ae<F.length;ae++)le=O(j,F[ae],W),le!==null&&(k=a(le,k,ae),ie===null?te=le:ie.sibling=le,ie=le);return Me&&Qn(j,ae),te}for(le=r(j,le);ae<F.length;ae++)Ze=X(le,j,ae,F[ae],W),Ze!==null&&(e&&Ze.alternate!==null&&le.delete(Ze.key===null?ae:Ze.key),k=a(Ze,k,ae),ie===null?te=Ze:ie.sibling=Ze,ie=Ze);return e&&le.forEach(function(Rn){return t(j,Rn)}),Me&&Qn(j,ae),te}function ee(j,k,F,W){var te=J(F);if(typeof te!="function")throw Error(s(150));if(F=te.call(F),F==null)throw Error(s(151));for(var ie=te=null,le=k,ae=k=0,Ze=null,je=F.next();le!==null&&!je.done;ae++,je=F.next()){le.index>ae?(Ze=le,le=null):Ze=le.sibling;var Rn=I(j,le,je.value,W);if(Rn===null){le===null&&(le=Ze);break}e&&le&&Rn.alternate===null&&t(j,le),k=a(Rn,k,ae),ie===null?te=Rn:ie.sibling=Rn,ie=Rn,le=Ze}if(je.done)return n(j,le),Me&&Qn(j,ae),te;if(le===null){for(;!je.done;ae++,je=F.next())je=O(j,je.value,W),je!==null&&(k=a(je,k,ae),ie===null?te=je:ie.sibling=je,ie=je);return Me&&Qn(j,ae),te}for(le=r(j,le);!je.done;ae++,je=F.next())je=X(le,j,ae,je.value,W),je!==null&&(e&&je.alternate!==null&&le.delete(je.key===null?ae:je.key),k=a(je,k,ae),ie===null?te=je:ie.sibling=je,ie=je);return e&&le.forEach(function(pp){return t(j,pp)}),Me&&Qn(j,ae),te}function Ue(j,k,F,W){if(typeof F=="object"&&F!==null&&F.type===ne&&F.key===null&&(F=F.props.children),typeof F=="object"&&F!==null){switch(F.$$typeof){case q:e:{for(var te=F.key,ie=k;ie!==null;){if(ie.key===te){if(te=F.type,te===ne){if(ie.tag===7){n(j,ie.sibling),k=i(ie,F.props.children),k.return=j,j=k;break e}}else if(ie.elementType===te||typeof te=="object"&&te!==null&&te.$$typeof===G&&tu(te)===ie.type){n(j,ie.sibling),k=i(ie,F.props),k.ref=ti(j,ie,F),k.return=j,j=k;break e}n(j,ie);break}else t(j,ie);ie=ie.sibling}F.type===ne?(k=er(F.props.children,j.mode,W,F.key),k.return=j,j=k):(W=wl(F.type,F.key,F.props,null,j.mode,W),W.ref=ti(j,k,F),W.return=j,j=W)}return c(j);case Y:e:{for(ie=F.key;k!==null;){if(k.key===ie)if(k.tag===4&&k.stateNode.containerInfo===F.containerInfo&&k.stateNode.implementation===F.implementation){n(j,k.sibling),k=i(k,F.children||[]),k.return=j,j=k;break e}else{n(j,k);break}else t(j,k);k=k.sibling}k=yo(F,j.mode,W),k.return=j,j=k}return c(j);case G:return ie=F._init,Ue(j,k,ie(F._payload),W)}if(we(F))return Z(j,k,F,W);if(J(F))return ee(j,k,F,W);Gi(j,F)}return typeof F=="string"&&F!==""||typeof F=="number"?(F=""+F,k!==null&&k.tag===6?(n(j,k.sibling),k=i(k,F),k.return=j,j=k):(n(j,k),k=vo(F,j.mode,W),k.return=j,j=k),c(j)):n(j,k)}return Ue}var yr=nu(!0),ru=nu(!1),Ji=yn(null),Zi=null,br=null,Ea=null;function Fa(){Ea=br=Zi=null}function Pa(e){var t=Ji.current;Le(Ji),e._currentValue=t}function Ra(e,t,n){for(;e!==null;){var r=e.alternate;if((e.childLanes&t)!==t?(e.childLanes|=t,r!==null&&(r.childLanes|=t)):r!==null&&(r.childLanes&t)!==t&&(r.childLanes|=t),e===n)break;e=e.return}}function wr(e,t){Zi=e,Ea=br=null,e=e.dependencies,e!==null&&e.firstContext!==null&&((e.lanes&t)!==0&&(mt=!0),e.firstContext=null)}function Et(e){var t=e._currentValue;if(Ea!==e)if(e={context:e,memoizedValue:t,next:null},br===null){if(Zi===null)throw Error(s(308));br=e,Zi.dependencies={lanes:0,firstContext:e}}else br=br.next=e;return t}var qn=null;function za(e){qn===null?qn=[e]:qn.push(e)}function iu(e,t,n,r){var i=t.interleaved;return i===null?(n.next=n,za(t)):(n.next=i.next,i.next=n),t.interleaved=n,tn(e,r)}function tn(e,t){e.lanes|=t;var n=e.alternate;for(n!==null&&(n.lanes|=t),n=e,e=e.return;e!==null;)e.childLanes|=t,n=e.alternate,n!==null&&(n.childLanes|=t),n=e,e=e.return;return n.tag===3?n.stateNode:null}var kn=!1;function La(e){e.updateQueue={baseState:e.memoizedState,firstBaseUpdate:null,lastBaseUpdate:null,shared:{pending:null,interleaved:null,lanes:0},effects:null}}function lu(e,t){e=e.updateQueue,t.updateQueue===e&&(t.updateQueue={baseState:e.baseState,firstBaseUpdate:e.firstBaseUpdate,lastBaseUpdate:e.lastBaseUpdate,shared:e.shared,effects:e.effects})}function nn(e,t){return{eventTime:e,lane:t,tag:0,payload:null,callback:null,next:null}}function Sn(e,t,n){var r=e.updateQueue;if(r===null)return null;if(r=r.shared,(ke&2)!==0){var i=r.pending;return i===null?t.next=t:(t.next=i.next,i.next=t),r.pending=t,tn(e,n)}return i=r.interleaved,i===null?(t.next=t,za(r)):(t.next=i.next,i.next=t),r.interleaved=t,tn(e,n)}function el(e,t,n){if(t=t.updateQueue,t!==null&&(t=t.shared,(n&4194240)!==0)){var r=t.lanes;r&=e.pendingLanes,n|=r,t.lanes=n,Ql(e,n)}}function au(e,t){var n=e.updateQueue,r=e.alternate;if(r!==null&&(r=r.updateQueue,n===r)){var i=null,a=null;if(n=n.firstBaseUpdate,n!==null){do{var c={eventTime:n.eventTime,lane:n.lane,tag:n.tag,payload:n.payload,callback:n.callback,next:null};a===null?i=a=c:a=a.next=c,n=n.next}while(n!==null);a===null?i=a=t:a=a.next=t}else i=a=t;n={baseState:r.baseState,firstBaseUpdate:i,lastBaseUpdate:a,shared:r.shared,effects:r.effects},e.updateQueue=n;return}e=n.lastBaseUpdate,e===null?n.firstBaseUpdate=t:e.next=t,n.lastBaseUpdate=t}function tl(e,t,n,r){var i=e.updateQueue;kn=!1;var a=i.firstBaseUpdate,c=i.lastBaseUpdate,h=i.shared.pending;if(h!==null){i.shared.pending=null;var v=h,P=v.next;v.next=null,c===null?a=P:c.next=P,c=v;var $=e.alternate;$!==null&&($=$.updateQueue,h=$.lastBaseUpdate,h!==c&&(h===null?$.firstBaseUpdate=P:h.next=P,$.lastBaseUpdate=v))}if(a!==null){var O=i.baseState;c=0,$=P=v=null,h=a;do{var I=h.lane,X=h.eventTime;if((r&I)===I){$!==null&&($=$.next={eventTime:X,lane:0,tag:h.tag,payload:h.payload,callback:h.callback,next:null});e:{var Z=e,ee=h;switch(I=t,X=n,ee.tag){case 1:if(Z=ee.payload,typeof Z=="function"){O=Z.call(X,O,I);break e}O=Z;break e;case 3:Z.flags=Z.flags&-65537|128;case 0:if(Z=ee.payload,I=typeof Z=="function"?Z.call(X,O,I):Z,I==null)break e;O=Q({},O,I);break e;case 2:kn=!0}}h.callback!==null&&h.lane!==0&&(e.flags|=64,I=i.effects,I===null?i.effects=[h]:I.push(h))}else X={eventTime:X,lane:I,tag:h.tag,payload:h.payload,callback:h.callback,next:null},$===null?(P=$=X,v=O):$=$.next=X,c|=I;if(h=h.next,h===null){if(h=i.shared.pending,h===null)break;I=h,h=I.next,I.next=null,i.lastBaseUpdate=I,i.shared.pending=null}}while(!0);if($===null&&(v=O),i.baseState=v,i.firstBaseUpdate=P,i.lastBaseUpdate=$,t=i.shared.interleaved,t!==null){i=t;do c|=i.lane,i=i.next;while(i!==t)}else a===null&&(i.shared.lanes=0);Kn|=c,e.lanes=c,e.memoizedState=O}}function ou(e,t,n){if(e=t.effects,t.effects=null,e!==null)for(t=0;t<e.length;t++){var r=e[t],i=r.callback;if(i!==null){if(r.callback=null,r=n,typeof i!="function")throw Error(s(191,i));i.call(r)}}}var ni={},Wt=yn(ni),ri=yn(ni),ii=yn(ni);function Xn(e){if(e===ni)throw Error(s(174));return e}function Ma(e,t){switch(Re(ii,t),Re(ri,e),Re(Wt,ni),e=t.nodeType,e){case 9:case 11:t=(t=t.documentElement)?t.namespaceURI:On(null,"");break;default:e=e===8?t.parentNode:t,t=e.namespaceURI||null,e=e.tagName,t=On(t,e)}Le(Wt),Re(Wt,t)}function kr(){Le(Wt),Le(ri),Le(ii)}function su(e){Xn(ii.current);var t=Xn(Wt.current),n=On(t,e.type);t!==n&&(Re(ri,e),Re(Wt,n))}function Ta(e){ri.current===e&&(Le(Wt),Le(ri))}var Te=yn(0);function nl(e){for(var t=e;t!==null;){if(t.tag===13){var n=t.memoizedState;if(n!==null&&(n=n.dehydrated,n===null||n.data==="$?"||n.data==="$!"))return t}else if(t.tag===19&&t.memoizedProps.revealOrder!==void 0){if((t.flags&128)!==0)return t}else if(t.child!==null){t.child.return=t,t=t.child;continue}if(t===e)break;for(;t.sibling===null;){if(t.return===null||t.return===e)return null;t=t.return}t.sibling.return=t.return,t=t.sibling}return null}var _a=[];function Aa(){for(var e=0;e<_a.length;e++)_a[e]._workInProgressVersionPrimary=null;_a.length=0}var rl=T.ReactCurrentDispatcher,Ia=T.ReactCurrentBatchConfig,Yn=0,_e=null,qe=null,Ge=null,il=!1,li=!1,ai=0,_f=0;function lt(){throw Error(s(321))}function $a(e,t){if(t===null)return!1;for(var n=0;n<t.length&&n<e.length;n++)if(!Lt(e[n],t[n]))return!1;return!0}function Da(e,t,n,r,i,a){if(Yn=a,_e=t,t.memoizedState=null,t.updateQueue=null,t.lanes=0,rl.current=e===null||e.memoizedState===null?Df:Of,e=n(r,i),li){a=0;do{if(li=!1,ai=0,25<=a)throw Error(s(301));a+=1,Ge=qe=null,t.updateQueue=null,rl.current=Bf,e=n(r,i)}while(li)}if(rl.current=ol,t=qe!==null&&qe.next!==null,Yn=0,Ge=qe=_e=null,il=!1,t)throw Error(s(300));return e}function Oa(){var e=ai!==0;return ai=0,e}function Vt(){var e={memoizedState:null,baseState:null,baseQueue:null,queue:null,next:null};return Ge===null?_e.memoizedState=Ge=e:Ge=Ge.next=e,Ge}function Ft(){if(qe===null){var e=_e.alternate;e=e!==null?e.memoizedState:null}else e=qe.next;var t=Ge===null?_e.memoizedState:Ge.next;if(t!==null)Ge=t,qe=e;else{if(e===null)throw Error(s(310));qe=e,e={memoizedState:qe.memoizedState,baseState:qe.baseState,baseQueue:qe.baseQueue,queue:qe.queue,next:null},Ge===null?_e.memoizedState=Ge=e:Ge=Ge.next=e}return Ge}function oi(e,t){return typeof t=="function"?t(e):t}function Ba(e){var t=Ft(),n=t.queue;if(n===null)throw Error(s(311));n.lastRenderedReducer=e;var r=qe,i=r.baseQueue,a=n.pending;if(a!==null){if(i!==null){var c=i.next;i.next=a.next,a.next=c}r.baseQueue=i=a,n.pending=null}if(i!==null){a=i.next,r=r.baseState;var h=c=null,v=null,P=a;do{var $=P.lane;if((Yn&$)===$)v!==null&&(v=v.next={lane:0,action:P.action,hasEagerState:P.hasEagerState,eagerState:P.eagerState,next:null}),r=P.hasEagerState?P.eagerState:e(r,P.action);else{var O={lane:$,action:P.action,hasEagerState:P.hasEagerState,eagerState:P.eagerState,next:null};v===null?(h=v=O,c=r):v=v.next=O,_e.lanes|=$,Kn|=$}P=P.next}while(P!==null&&P!==a);v===null?c=r:v.next=h,Lt(r,t.memoizedState)||(mt=!0),t.memoizedState=r,t.baseState=c,t.baseQueue=v,n.lastRenderedState=r}if(e=n.interleaved,e!==null){i=e;do a=i.lane,_e.lanes|=a,Kn|=a,i=i.next;while(i!==e)}else i===null&&(n.lanes=0);return[t.memoizedState,n.dispatch]}function Ua(e){var t=Ft(),n=t.queue;if(n===null)throw Error(s(311));n.lastRenderedReducer=e;var r=n.dispatch,i=n.pending,a=t.memoizedState;if(i!==null){n.pending=null;var c=i=i.next;do a=e(a,c.action),c=c.next;while(c!==i);Lt(a,t.memoizedState)||(mt=!0),t.memoizedState=a,t.baseQueue===null&&(t.baseState=a),n.lastRenderedState=a}return[a,r]}function uu(){}function cu(e,t){var n=_e,r=Ft(),i=t(),a=!Lt(r.memoizedState,i);if(a&&(r.memoizedState=i,mt=!0),r=r.queue,Wa(pu.bind(null,n,r,e),[e]),r.getSnapshot!==t||a||Ge!==null&&Ge.memoizedState.tag&1){if(n.flags|=2048,si(9,fu.bind(null,n,r,i,t),void 0,null),Je===null)throw Error(s(349));(Yn&30)!==0||du(n,t,i)}return i}function du(e,t,n){e.flags|=16384,e={getSnapshot:t,value:n},t=_e.updateQueue,t===null?(t={lastEffect:null,stores:null},_e.updateQueue=t,t.stores=[e]):(n=t.stores,n===null?t.stores=[e]:n.push(e))}function fu(e,t,n,r){t.value=n,t.getSnapshot=r,mu(t)&&hu(e)}function pu(e,t,n){return n(function(){mu(t)&&hu(e)})}function mu(e){var t=e.getSnapshot;e=e.value;try{var n=t();return!Lt(e,n)}catch{return!0}}function hu(e){var t=tn(e,1);t!==null&&It(t,e,1,-1)}function gu(e){var t=Vt();return typeof e=="function"&&(e=e()),t.memoizedState=t.baseState=e,e={pending:null,interleaved:null,lanes:0,dispatch:null,lastRenderedReducer:oi,lastRenderedState:e},t.queue=e,e=e.dispatch=$f.bind(null,_e,e),[t.memoizedState,e]}function si(e,t,n,r){return e={tag:e,create:t,destroy:n,deps:r,next:null},t=_e.updateQueue,t===null?(t={lastEffect:null,stores:null},_e.updateQueue=t,t.lastEffect=e.next=e):(n=t.lastEffect,n===null?t.lastEffect=e.next=e:(r=n.next,n.next=e,e.next=r,t.lastEffect=e)),e}function xu(){return Ft().memoizedState}function ll(e,t,n,r){var i=Vt();_e.flags|=e,i.memoizedState=si(1|t,n,void 0,r===void 0?null:r)}function al(e,t,n,r){var i=Ft();r=r===void 0?null:r;var a=void 0;if(qe!==null){var c=qe.memoizedState;if(a=c.destroy,r!==null&&$a(r,c.deps)){i.memoizedState=si(t,n,a,r);return}}_e.flags|=e,i.memoizedState=si(1|t,n,a,r)}function vu(e,t){return ll(8390656,8,e,t)}function Wa(e,t){return al(2048,8,e,t)}function yu(e,t){return al(4,2,e,t)}function bu(e,t){return al(4,4,e,t)}function wu(e,t){if(typeof t=="function")return e=e(),t(e),function(){t(null)};if(t!=null)return e=e(),t.current=e,function(){t.current=null}}function ku(e,t,n){return n=n!=null?n.concat([e]):null,al(4,4,wu.bind(null,t,e),n)}function Va(){}function Su(e,t){var n=Ft();t=t===void 0?null:t;var r=n.memoizedState;return r!==null&&t!==null&&$a(t,r[1])?r[0]:(n.memoizedState=[e,t],e)}function ju(e,t){var n=Ft();t=t===void 0?null:t;var r=n.memoizedState;return r!==null&&t!==null&&$a(t,r[1])?r[0]:(e=e(),n.memoizedState=[e,t],e)}function Cu(e,t,n){return(Yn&21)===0?(e.baseState&&(e.baseState=!1,mt=!0),e.memoizedState=n):(Lt(n,t)||(n=ts(),_e.lanes|=n,Kn|=n,e.baseState=!0),t)}function Af(e,t){var n=Ne;Ne=n!==0&&4>n?n:4,e(!0);var r=Ia.transition;Ia.transition={};try{e(!1),t()}finally{Ne=n,Ia.transition=r}}function Nu(){return Ft().memoizedState}function If(e,t,n){var r=En(e);if(n={lane:r,action:n,hasEagerState:!1,eagerState:null,next:null},Eu(e))Fu(t,n);else if(n=iu(e,t,n,r),n!==null){var i=ct();It(n,e,r,i),Pu(n,t,r)}}function $f(e,t,n){var r=En(e),i={lane:r,action:n,hasEagerState:!1,eagerState:null,next:null};if(Eu(e))Fu(t,i);else{var a=e.alternate;if(e.lanes===0&&(a===null||a.lanes===0)&&(a=t.lastRenderedReducer,a!==null))try{var c=t.lastRenderedState,h=a(c,n);if(i.hasEagerState=!0,i.eagerState=h,Lt(h,c)){var v=t.interleaved;v===null?(i.next=i,za(t)):(i.next=v.next,v.next=i),t.interleaved=i;return}}catch{}finally{}n=iu(e,t,i,r),n!==null&&(i=ct(),It(n,e,r,i),Pu(n,t,r))}}function Eu(e){var t=e.alternate;return e===_e||t!==null&&t===_e}function Fu(e,t){li=il=!0;var n=e.pending;n===null?t.next=t:(t.next=n.next,n.next=t),e.pending=t}function Pu(e,t,n){if((n&4194240)!==0){var r=t.lanes;r&=e.pendingLanes,n|=r,t.lanes=n,Ql(e,n)}}var ol={readContext:Et,useCallback:lt,useContext:lt,useEffect:lt,useImperativeHandle:lt,useInsertionEffect:lt,useLayoutEffect:lt,useMemo:lt,useReducer:lt,useRef:lt,useState:lt,useDebugValue:lt,useDeferredValue:lt,useTransition:lt,useMutableSource:lt,useSyncExternalStore:lt,useId:lt,unstable_isNewReconciler:!1},Df={readContext:Et,useCallback:function(e,t){return Vt().memoizedState=[e,t===void 0?null:t],e},useContext:Et,useEffect:vu,useImperativeHandle:function(e,t,n){return n=n!=null?n.concat([e]):null,ll(4194308,4,wu.bind(null,t,e),n)},useLayoutEffect:function(e,t){return ll(4194308,4,e,t)},useInsertionEffect:function(e,t){return ll(4,2,e,t)},useMemo:function(e,t){var n=Vt();return t=t===void 0?null:t,e=e(),n.memoizedState=[e,t],e},useReducer:function(e,t,n){var r=Vt();return t=n!==void 0?n(t):t,r.memoizedState=r.baseState=t,e={pending:null,interleaved:null,lanes:0,dispatch:null,lastRenderedReducer:e,lastRenderedState:t},r.queue=e,e=e.dispatch=If.bind(null,_e,e),[r.memoizedState,e]},useRef:function(e){var t=Vt();return e={current:e},t.memoizedState=e},useState:gu,useDebugValue:Va,useDeferredValue:function(e){return Vt().memoizedState=e},useTransition:function(){var e=gu(!1),t=e[0];return e=Af.bind(null,e[1]),Vt().memoizedState=e,[t,e]},useMutableSource:function(){},useSyncExternalStore:function(e,t,n){var r=_e,i=Vt();if(Me){if(n===void 0)throw Error(s(407));n=n()}else{if(n=t(),Je===null)throw Error(s(349));(Yn&30)!==0||du(r,t,n)}i.memoizedState=n;var a={value:n,getSnapshot:t};return i.queue=a,vu(pu.bind(null,r,a,e),[e]),r.flags|=2048,si(9,fu.bind(null,r,a,n,t),void 0,null),n},useId:function(){var e=Vt(),t=Je.identifierPrefix;if(Me){var n=en,r=Zt;n=(r&~(1<<32-zt(r)-1)).toString(32)+n,t=":"+t+"R"+n,n=ai++,0<n&&(t+="H"+n.toString(32)),t+=":"}else n=_f++,t=":"+t+"r"+n.toString(32)+":";return e.memoizedState=t},unstable_isNewReconciler:!1},Of={readContext:Et,useCallback:Su,useContext:Et,useEffect:Wa,useImperativeHandle:ku,useInsertionEffect:yu,useLayoutEffect:bu,useMemo:ju,useReducer:Ba,useRef:xu,useState:function(){return Ba(oi)},useDebugValue:Va,useDeferredValue:function(e){var t=Ft();return Cu(t,qe.memoizedState,e)},useTransition:function(){var e=Ba(oi)[0],t=Ft().memoizedState;return[e,t]},useMutableSource:uu,useSyncExternalStore:cu,useId:Nu,unstable_isNewReconciler:!1},Bf={readContext:Et,useCallback:Su,useContext:Et,useEffect:Wa,useImperativeHandle:ku,useInsertionEffect:yu,useLayoutEffect:bu,useMemo:ju,useReducer:Ua,useRef:xu,useState:function(){return Ua(oi)},useDebugValue:Va,useDeferredValue:function(e){var t=Ft();return qe===null?t.memoizedState=e:Cu(t,qe.memoizedState,e)},useTransition:function(){var e=Ua(oi)[0],t=Ft().memoizedState;return[e,t]},useMutableSource:uu,useSyncExternalStore:cu,useId:Nu,unstable_isNewReconciler:!1};function Tt(e,t){if(e&&e.defaultProps){t=Q({},t),e=e.defaultProps;for(var n in e)t[n]===void 0&&(t[n]=e[n]);return t}return t}function Ha(e,t,n,r){t=e.memoizedState,n=n(r,t),n=n==null?t:Q({},t,n),e.memoizedState=n,e.lanes===0&&(e.updateQueue.baseState=n)}var sl={isMounted:function(e){return(e=e._reactInternals)?Un(e)===e:!1},enqueueSetState:function(e,t,n){e=e._reactInternals;var r=ct(),i=En(e),a=nn(r,i);a.payload=t,n!=null&&(a.callback=n),t=Sn(e,a,i),t!==null&&(It(t,e,i,r),el(t,e,i))},enqueueReplaceState:function(e,t,n){e=e._reactInternals;var r=ct(),i=En(e),a=nn(r,i);a.tag=1,a.payload=t,n!=null&&(a.callback=n),t=Sn(e,a,i),t!==null&&(It(t,e,i,r),el(t,e,i))},enqueueForceUpdate:function(e,t){e=e._reactInternals;var n=ct(),r=En(e),i=nn(n,r);i.tag=2,t!=null&&(i.callback=t),t=Sn(e,i,r),t!==null&&(It(t,e,r,n),el(t,e,r))}};function Ru(e,t,n,r,i,a,c){return e=e.stateNode,typeof e.shouldComponentUpdate=="function"?e.shouldComponentUpdate(r,a,c):t.prototype&&t.prototype.isPureReactComponent?!Xr(n,r)||!Xr(i,a):!0}function zu(e,t,n){var r=!1,i=bn,a=t.contextType;return typeof a=="object"&&a!==null?a=Et(a):(i=pt(t)?Vn:it.current,r=t.contextTypes,a=(r=r!=null)?hr(e,i):bn),t=new t(n,a),e.memoizedState=t.state!==null&&t.state!==void 0?t.state:null,t.updater=sl,e.stateNode=t,t._reactInternals=e,r&&(e=e.stateNode,e.__reactInternalMemoizedUnmaskedChildContext=i,e.__reactInternalMemoizedMaskedChildContext=a),t}function Lu(e,t,n,r){e=t.state,typeof t.componentWillReceiveProps=="function"&&t.componentWillReceiveProps(n,r),typeof t.UNSAFE_componentWillReceiveProps=="function"&&t.UNSAFE_componentWillReceiveProps(n,r),t.state!==e&&sl.enqueueReplaceState(t,t.state,null)}function Qa(e,t,n,r){var i=e.stateNode;i.props=n,i.state=e.memoizedState,i.refs={},La(e);var a=t.contextType;typeof a=="object"&&a!==null?i.context=Et(a):(a=pt(t)?Vn:it.current,i.context=hr(e,a)),i.state=e.memoizedState,a=t.getDerivedStateFromProps,typeof a=="function"&&(Ha(e,t,a,n),i.state=e.memoizedState),typeof t.getDerivedStateFromProps=="function"||typeof i.getSnapshotBeforeUpdate=="function"||typeof i.UNSAFE_componentWillMount!="function"&&typeof i.componentWillMount!="function"||(t=i.state,typeof i.componentWillMount=="function"&&i.componentWillMount(),typeof i.UNSAFE_componentWillMount=="function"&&i.UNSAFE_componentWillMount(),t!==i.state&&sl.enqueueReplaceState(i,i.state,null),tl(e,n,i,r),i.state=e.memoizedState),typeof i.componentDidMount=="function"&&(e.flags|=4194308)}function Sr(e,t){try{var n="",r=t;do n+=ye(r),r=r.return;while(r);var i=n}catch(a){i=`
Error generating stack: `+a.message+`
`+a.stack}return{value:e,source:t,stack:i,digest:null}}function qa(e,t,n){return{value:e,source:null,stack:n??null,digest:t??null}}function Xa(e,t){try{console.error(t.value)}catch(n){setTimeout(function(){throw n})}}var Uf=typeof WeakMap=="function"?WeakMap:Map;function Mu(e,t,n){n=nn(-1,n),n.tag=3,n.payload={element:null};var r=t.value;return n.callback=function(){hl||(hl=!0,uo=r),Xa(e,t)},n}function Tu(e,t,n){n=nn(-1,n),n.tag=3;var r=e.type.getDerivedStateFromError;if(typeof r=="function"){var i=t.value;n.payload=function(){return r(i)},n.callback=function(){Xa(e,t)}}var a=e.stateNode;return a!==null&&typeof a.componentDidCatch=="function"&&(n.callback=function(){Xa(e,t),typeof r!="function"&&(Cn===null?Cn=new Set([this]):Cn.add(this));var c=t.stack;this.componentDidCatch(t.value,{componentStack:c!==null?c:""})}),n}function _u(e,t,n){var r=e.pingCache;if(r===null){r=e.pingCache=new Uf;var i=new Set;r.set(t,i)}else i=r.get(t),i===void 0&&(i=new Set,r.set(t,i));i.has(n)||(i.add(n),e=np.bind(null,e,t,n),t.then(e,e))}function Au(e){do{var t;if((t=e.tag===13)&&(t=e.memoizedState,t=t!==null?t.dehydrated!==null:!0),t)return e;e=e.return}while(e!==null);return null}function Iu(e,t,n,r,i){return(e.mode&1)===0?(e===t?e.flags|=65536:(e.flags|=128,n.flags|=131072,n.flags&=-52805,n.tag===1&&(n.alternate===null?n.tag=17:(t=nn(-1,1),t.tag=2,Sn(n,t,1))),n.lanes|=1),e):(e.flags|=65536,e.lanes=i,e)}var Wf=T.ReactCurrentOwner,mt=!1;function ut(e,t,n,r){t.child=e===null?ru(t,null,n,r):yr(t,e.child,n,r)}function $u(e,t,n,r,i){n=n.render;var a=t.ref;return wr(t,i),r=Da(e,t,n,r,a,i),n=Oa(),e!==null&&!mt?(t.updateQueue=e.updateQueue,t.flags&=-2053,e.lanes&=~i,rn(e,t,i)):(Me&&n&&ka(t),t.flags|=1,ut(e,t,r,i),t.child)}function Du(e,t,n,r,i){if(e===null){var a=n.type;return typeof a=="function"&&!xo(a)&&a.defaultProps===void 0&&n.compare===null&&n.defaultProps===void 0?(t.tag=15,t.type=a,Ou(e,t,a,r,i)):(e=wl(n.type,null,r,t,t.mode,i),e.ref=t.ref,e.return=t,t.child=e)}if(a=e.child,(e.lanes&i)===0){var c=a.memoizedProps;if(n=n.compare,n=n!==null?n:Xr,n(c,r)&&e.ref===t.ref)return rn(e,t,i)}return t.flags|=1,e=Pn(a,r),e.ref=t.ref,e.return=t,t.child=e}function Ou(e,t,n,r,i){if(e!==null){var a=e.memoizedProps;if(Xr(a,r)&&e.ref===t.ref)if(mt=!1,t.pendingProps=r=a,(e.lanes&i)!==0)(e.flags&131072)!==0&&(mt=!0);else return t.lanes=e.lanes,rn(e,t,i)}return Ya(e,t,n,r,i)}function Bu(e,t,n){var r=t.pendingProps,i=r.children,a=e!==null?e.memoizedState:null;if(r.mode==="hidden")if((t.mode&1)===0)t.memoizedState={baseLanes:0,cachePool:null,transitions:null},Re(Cr,kt),kt|=n;else{if((n&1073741824)===0)return e=a!==null?a.baseLanes|n:n,t.lanes=t.childLanes=1073741824,t.memoizedState={baseLanes:e,cachePool:null,transitions:null},t.updateQueue=null,Re(Cr,kt),kt|=e,null;t.memoizedState={baseLanes:0,cachePool:null,transitions:null},r=a!==null?a.baseLanes:n,Re(Cr,kt),kt|=r}else a!==null?(r=a.baseLanes|n,t.memoizedState=null):r=n,Re(Cr,kt),kt|=r;return ut(e,t,i,n),t.child}function Uu(e,t){var n=t.ref;(e===null&&n!==null||e!==null&&e.ref!==n)&&(t.flags|=512,t.flags|=2097152)}function Ya(e,t,n,r,i){var a=pt(n)?Vn:it.current;return a=hr(t,a),wr(t,i),n=Da(e,t,n,r,a,i),r=Oa(),e!==null&&!mt?(t.updateQueue=e.updateQueue,t.flags&=-2053,e.lanes&=~i,rn(e,t,i)):(Me&&r&&ka(t),t.flags|=1,ut(e,t,n,i),t.child)}function Wu(e,t,n,r,i){if(pt(n)){var a=!0;Qi(t)}else a=!1;if(wr(t,i),t.stateNode===null)cl(e,t),zu(t,n,r),Qa(t,n,r,i),r=!0;else if(e===null){var c=t.stateNode,h=t.memoizedProps;c.props=h;var v=c.context,P=n.contextType;typeof P=="object"&&P!==null?P=Et(P):(P=pt(n)?Vn:it.current,P=hr(t,P));var $=n.getDerivedStateFromProps,O=typeof $=="function"||typeof c.getSnapshotBeforeUpdate=="function";O||typeof c.UNSAFE_componentWillReceiveProps!="function"&&typeof c.componentWillReceiveProps!="function"||(h!==r||v!==P)&&Lu(t,c,r,P),kn=!1;var I=t.memoizedState;c.state=I,tl(t,r,c,i),v=t.memoizedState,h!==r||I!==v||ft.current||kn?(typeof $=="function"&&(Ha(t,n,$,r),v=t.memoizedState),(h=kn||Ru(t,n,h,r,I,v,P))?(O||typeof c.UNSAFE_componentWillMount!="function"&&typeof c.componentWillMount!="function"||(typeof c.componentWillMount=="function"&&c.componentWillMount(),typeof c.UNSAFE_componentWillMount=="function"&&c.UNSAFE_componentWillMount()),typeof c.componentDidMount=="function"&&(t.flags|=4194308)):(typeof c.componentDidMount=="function"&&(t.flags|=4194308),t.memoizedProps=r,t.memoizedState=v),c.props=r,c.state=v,c.context=P,r=h):(typeof c.componentDidMount=="function"&&(t.flags|=4194308),r=!1)}else{c=t.stateNode,lu(e,t),h=t.memoizedProps,P=t.type===t.elementType?h:Tt(t.type,h),c.props=P,O=t.pendingProps,I=c.context,v=n.contextType,typeof v=="object"&&v!==null?v=Et(v):(v=pt(n)?Vn:it.current,v=hr(t,v));var X=n.getDerivedStateFromProps;($=typeof X=="function"||typeof c.getSnapshotBeforeUpdate=="function")||typeof c.UNSAFE_componentWillReceiveProps!="function"&&typeof c.componentWillReceiveProps!="function"||(h!==O||I!==v)&&Lu(t,c,r,v),kn=!1,I=t.memoizedState,c.state=I,tl(t,r,c,i);var Z=t.memoizedState;h!==O||I!==Z||ft.current||kn?(typeof X=="function"&&(Ha(t,n,X,r),Z=t.memoizedState),(P=kn||Ru(t,n,P,r,I,Z,v)||!1)?($||typeof c.UNSAFE_componentWillUpdate!="function"&&typeof c.componentWillUpdate!="function"||(typeof c.componentWillUpdate=="function"&&c.componentWillUpdate(r,Z,v),typeof c.UNSAFE_componentWillUpdate=="function"&&c.UNSAFE_componentWillUpdate(r,Z,v)),typeof c.componentDidUpdate=="function"&&(t.flags|=4),typeof c.getSnapshotBeforeUpdate=="function"&&(t.flags|=1024)):(typeof c.componentDidUpdate!="function"||h===e.memoizedProps&&I===e.memoizedState||(t.flags|=4),typeof c.getSnapshotBeforeUpdate!="function"||h===e.memoizedProps&&I===e.memoizedState||(t.flags|=1024),t.memoizedProps=r,t.memoizedState=Z),c.props=r,c.state=Z,c.context=v,r=P):(typeof c.componentDidUpdate!="function"||h===e.memoizedProps&&I===e.memoizedState||(t.flags|=4),typeof c.getSnapshotBeforeUpdate!="function"||h===e.memoizedProps&&I===e.memoizedState||(t.flags|=1024),r=!1)}return Ka(e,t,n,r,a,i)}function Ka(e,t,n,r,i,a){Uu(e,t);var c=(t.flags&128)!==0;if(!r&&!c)return i&&Xs(t,n,!1),rn(e,t,a);r=t.stateNode,Wf.current=t;var h=c&&typeof n.getDerivedStateFromError!="function"?null:r.render();return t.flags|=1,e!==null&&c?(t.child=yr(t,e.child,null,a),t.child=yr(t,null,h,a)):ut(e,t,h,a),t.memoizedState=r.state,i&&Xs(t,n,!0),t.child}function Vu(e){var t=e.stateNode;t.pendingContext?Qs(e,t.pendingContext,t.pendingContext!==t.context):t.context&&Qs(e,t.context,!1),Ma(e,t.containerInfo)}function Hu(e,t,n,r,i){return vr(),Na(i),t.flags|=256,ut(e,t,n,r),t.child}var Ga={dehydrated:null,treeContext:null,retryLane:0};function Ja(e){return{baseLanes:e,cachePool:null,transitions:null}}function Qu(e,t,n){var r=t.pendingProps,i=Te.current,a=!1,c=(t.flags&128)!==0,h;if((h=c)||(h=e!==null&&e.memoizedState===null?!1:(i&2)!==0),h?(a=!0,t.flags&=-129):(e===null||e.memoizedState!==null)&&(i|=1),Re(Te,i&1),e===null)return Ca(t),e=t.memoizedState,e!==null&&(e=e.dehydrated,e!==null)?((t.mode&1)===0?t.lanes=1:e.data==="$!"?t.lanes=8:t.lanes=1073741824,null):(c=r.children,e=r.fallback,a?(r=t.mode,a=t.child,c={mode:"hidden",children:c},(r&1)===0&&a!==null?(a.childLanes=0,a.pendingProps=c):a=kl(c,r,0,null),e=er(e,r,n,null),a.return=t,e.return=t,a.sibling=e,t.child=a,t.child.memoizedState=Ja(n),t.memoizedState=Ga,e):Za(t,c));if(i=e.memoizedState,i!==null&&(h=i.dehydrated,h!==null))return Vf(e,t,c,r,h,i,n);if(a){a=r.fallback,c=t.mode,i=e.child,h=i.sibling;var v={mode:"hidden",children:r.children};return(c&1)===0&&t.child!==i?(r=t.child,r.childLanes=0,r.pendingProps=v,t.deletions=null):(r=Pn(i,v),r.subtreeFlags=i.subtreeFlags&14680064),h!==null?a=Pn(h,a):(a=er(a,c,n,null),a.flags|=2),a.return=t,r.return=t,r.sibling=a,t.child=r,r=a,a=t.child,c=e.child.memoizedState,c=c===null?Ja(n):{baseLanes:c.baseLanes|n,cachePool:null,transitions:c.transitions},a.memoizedState=c,a.childLanes=e.childLanes&~n,t.memoizedState=Ga,r}return a=e.child,e=a.sibling,r=Pn(a,{mode:"visible",children:r.children}),(t.mode&1)===0&&(r.lanes=n),r.return=t,r.sibling=null,e!==null&&(n=t.deletions,n===null?(t.deletions=[e],t.flags|=16):n.push(e)),t.child=r,t.memoizedState=null,r}function Za(e,t){return t=kl({mode:"visible",children:t},e.mode,0,null),t.return=e,e.child=t}function ul(e,t,n,r){return r!==null&&Na(r),yr(t,e.child,null,n),e=Za(t,t.pendingProps.children),e.flags|=2,t.memoizedState=null,e}function Vf(e,t,n,r,i,a,c){if(n)return t.flags&256?(t.flags&=-257,r=qa(Error(s(422))),ul(e,t,c,r)):t.memoizedState!==null?(t.child=e.child,t.flags|=128,null):(a=r.fallback,i=t.mode,r=kl({mode:"visible",children:r.children},i,0,null),a=er(a,i,c,null),a.flags|=2,r.return=t,a.return=t,r.sibling=a,t.child=r,(t.mode&1)!==0&&yr(t,e.child,null,c),t.child.memoizedState=Ja(c),t.memoizedState=Ga,a);if((t.mode&1)===0)return ul(e,t,c,null);if(i.data==="$!"){if(r=i.nextSibling&&i.nextSibling.dataset,r)var h=r.dgst;return r=h,a=Error(s(419)),r=qa(a,r,void 0),ul(e,t,c,r)}if(h=(c&e.childLanes)!==0,mt||h){if(r=Je,r!==null){switch(c&-c){case 4:i=2;break;case 16:i=8;break;case 64:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:case 4194304:case 8388608:case 16777216:case 33554432:case 67108864:i=32;break;case 536870912:i=268435456;break;default:i=0}i=(i&(r.suspendedLanes|c))!==0?0:i,i!==0&&i!==a.retryLane&&(a.retryLane=i,tn(e,i),It(r,e,i,-1))}return go(),r=qa(Error(s(421))),ul(e,t,c,r)}return i.data==="$?"?(t.flags|=128,t.child=e.child,t=rp.bind(null,e),i._reactRetry=t,null):(e=a.treeContext,wt=vn(i.nextSibling),bt=t,Me=!0,Mt=null,e!==null&&(Ct[Nt++]=Zt,Ct[Nt++]=en,Ct[Nt++]=Hn,Zt=e.id,en=e.overflow,Hn=t),t=Za(t,r.children),t.flags|=4096,t)}function qu(e,t,n){e.lanes|=t;var r=e.alternate;r!==null&&(r.lanes|=t),Ra(e.return,t,n)}function eo(e,t,n,r,i){var a=e.memoizedState;a===null?e.memoizedState={isBackwards:t,rendering:null,renderingStartTime:0,last:r,tail:n,tailMode:i}:(a.isBackwards=t,a.rendering=null,a.renderingStartTime=0,a.last=r,a.tail=n,a.tailMode=i)}function Xu(e,t,n){var r=t.pendingProps,i=r.revealOrder,a=r.tail;if(ut(e,t,r.children,n),r=Te.current,(r&2)!==0)r=r&1|2,t.flags|=128;else{if(e!==null&&(e.flags&128)!==0)e:for(e=t.child;e!==null;){if(e.tag===13)e.memoizedState!==null&&qu(e,n,t);else if(e.tag===19)qu(e,n,t);else if(e.child!==null){e.child.return=e,e=e.child;continue}if(e===t)break e;for(;e.sibling===null;){if(e.return===null||e.return===t)break e;e=e.return}e.sibling.return=e.return,e=e.sibling}r&=1}if(Re(Te,r),(t.mode&1)===0)t.memoizedState=null;else switch(i){case"forwards":for(n=t.child,i=null;n!==null;)e=n.alternate,e!==null&&nl(e)===null&&(i=n),n=n.sibling;n=i,n===null?(i=t.child,t.child=null):(i=n.sibling,n.sibling=null),eo(t,!1,i,n,a);break;case"backwards":for(n=null,i=t.child,t.child=null;i!==null;){if(e=i.alternate,e!==null&&nl(e)===null){t.child=i;break}e=i.sibling,i.sibling=n,n=i,i=e}eo(t,!0,n,null,a);break;case"together":eo(t,!1,null,null,void 0);break;default:t.memoizedState=null}return t.child}function cl(e,t){(t.mode&1)===0&&e!==null&&(e.alternate=null,t.alternate=null,t.flags|=2)}function rn(e,t,n){if(e!==null&&(t.dependencies=e.dependencies),Kn|=t.lanes,(n&t.childLanes)===0)return null;if(e!==null&&t.child!==e.child)throw Error(s(153));if(t.child!==null){for(e=t.child,n=Pn(e,e.pendingProps),t.child=n,n.return=t;e.sibling!==null;)e=e.sibling,n=n.sibling=Pn(e,e.pendingProps),n.return=t;n.sibling=null}return t.child}function Hf(e,t,n){switch(t.tag){case 3:Vu(t),vr();break;case 5:su(t);break;case 1:pt(t.type)&&Qi(t);break;case 4:Ma(t,t.stateNode.containerInfo);break;case 10:var r=t.type._context,i=t.memoizedProps.value;Re(Ji,r._currentValue),r._currentValue=i;break;case 13:if(r=t.memoizedState,r!==null)return r.dehydrated!==null?(Re(Te,Te.current&1),t.flags|=128,null):(n&t.child.childLanes)!==0?Qu(e,t,n):(Re(Te,Te.current&1),e=rn(e,t,n),e!==null?e.sibling:null);Re(Te,Te.current&1);break;case 19:if(r=(n&t.childLanes)!==0,(e.flags&128)!==0){if(r)return Xu(e,t,n);t.flags|=128}if(i=t.memoizedState,i!==null&&(i.rendering=null,i.tail=null,i.lastEffect=null),Re(Te,Te.current),r)break;return null;case 22:case 23:return t.lanes=0,Bu(e,t,n)}return rn(e,t,n)}var Yu,to,Ku,Gu;Yu=function(e,t){for(var n=t.child;n!==null;){if(n.tag===5||n.tag===6)e.appendChild(n.stateNode);else if(n.tag!==4&&n.child!==null){n.child.return=n,n=n.child;continue}if(n===t)break;for(;n.sibling===null;){if(n.return===null||n.return===t)return;n=n.return}n.sibling.return=n.return,n=n.sibling}},to=function(){},Ku=function(e,t,n,r){var i=e.memoizedProps;if(i!==r){e=t.stateNode,Xn(Wt.current);var a=null;switch(n){case"input":i=ir(e,i),r=ir(e,r),a=[];break;case"select":i=Q({},i,{value:void 0}),r=Q({},r,{value:void 0}),a=[];break;case"textarea":i=Ye(e,i),r=Ye(e,r),a=[];break;default:typeof i.onClick!="function"&&typeof r.onClick=="function"&&(e.onclick=Wi)}Pe(n,r);var c;n=null;for(P in i)if(!r.hasOwnProperty(P)&&i.hasOwnProperty(P)&&i[P]!=null)if(P==="style"){var h=i[P];for(c in h)h.hasOwnProperty(c)&&(n||(n={}),n[c]="")}else P!=="dangerouslySetInnerHTML"&&P!=="children"&&P!=="suppressContentEditableWarning"&&P!=="suppressHydrationWarning"&&P!=="autoFocus"&&(f.hasOwnProperty(P)?a||(a=[]):(a=a||[]).push(P,null));for(P in r){var v=r[P];if(h=i!=null?i[P]:void 0,r.hasOwnProperty(P)&&v!==h&&(v!=null||h!=null))if(P==="style")if(h){for(c in h)!h.hasOwnProperty(c)||v&&v.hasOwnProperty(c)||(n||(n={}),n[c]="");for(c in v)v.hasOwnProperty(c)&&h[c]!==v[c]&&(n||(n={}),n[c]=v[c])}else n||(a||(a=[]),a.push(P,n)),n=v;else P==="dangerouslySetInnerHTML"?(v=v?v.__html:void 0,h=h?h.__html:void 0,v!=null&&h!==v&&(a=a||[]).push(P,v)):P==="children"?typeof v!="string"&&typeof v!="number"||(a=a||[]).push(P,""+v):P!=="suppressContentEditableWarning"&&P!=="suppressHydrationWarning"&&(f.hasOwnProperty(P)?(v!=null&&P==="onScroll"&&ze("scroll",e),a||h===v||(a=[])):(a=a||[]).push(P,v))}n&&(a=a||[]).push("style",n);var P=a;(t.updateQueue=P)&&(t.flags|=4)}},Gu=function(e,t,n,r){n!==r&&(t.flags|=4)};function ui(e,t){if(!Me)switch(e.tailMode){case"hidden":t=e.tail;for(var n=null;t!==null;)t.alternate!==null&&(n=t),t=t.sibling;n===null?e.tail=null:n.sibling=null;break;case"collapsed":n=e.tail;for(var r=null;n!==null;)n.alternate!==null&&(r=n),n=n.sibling;r===null?t||e.tail===null?e.tail=null:e.tail.sibling=null:r.sibling=null}}function at(e){var t=e.alternate!==null&&e.alternate.child===e.child,n=0,r=0;if(t)for(var i=e.child;i!==null;)n|=i.lanes|i.childLanes,r|=i.subtreeFlags&14680064,r|=i.flags&14680064,i.return=e,i=i.sibling;else for(i=e.child;i!==null;)n|=i.lanes|i.childLanes,r|=i.subtreeFlags,r|=i.flags,i.return=e,i=i.sibling;return e.subtreeFlags|=r,e.childLanes=n,t}function Qf(e,t,n){var r=t.pendingProps;switch(Sa(t),t.tag){case 2:case 16:case 15:case 0:case 11:case 7:case 8:case 12:case 9:case 14:return at(t),null;case 1:return pt(t.type)&&Hi(),at(t),null;case 3:return r=t.stateNode,kr(),Le(ft),Le(it),Aa(),r.pendingContext&&(r.context=r.pendingContext,r.pendingContext=null),(e===null||e.child===null)&&(Ki(t)?t.flags|=4:e===null||e.memoizedState.isDehydrated&&(t.flags&256)===0||(t.flags|=1024,Mt!==null&&(po(Mt),Mt=null))),to(e,t),at(t),null;case 5:Ta(t);var i=Xn(ii.current);if(n=t.type,e!==null&&t.stateNode!=null)Ku(e,t,n,r,i),e.ref!==t.ref&&(t.flags|=512,t.flags|=2097152);else{if(!r){if(t.stateNode===null)throw Error(s(166));return at(t),null}if(e=Xn(Wt.current),Ki(t)){r=t.stateNode,n=t.type;var a=t.memoizedProps;switch(r[Ut]=t,r[Zr]=a,e=(t.mode&1)!==0,n){case"dialog":ze("cancel",r),ze("close",r);break;case"iframe":case"object":case"embed":ze("load",r);break;case"video":case"audio":for(i=0;i<Kr.length;i++)ze(Kr[i],r);break;case"source":ze("error",r);break;case"img":case"image":case"link":ze("error",r),ze("load",r);break;case"details":ze("toggle",r);break;case"input":Mr(r,a),ze("invalid",r);break;case"select":r._wrapperState={wasMultiple:!!a.multiple},ze("invalid",r);break;case"textarea":qt(r,a),ze("invalid",r)}Pe(n,a),i=null;for(var c in a)if(a.hasOwnProperty(c)){var h=a[c];c==="children"?typeof h=="string"?r.textContent!==h&&(a.suppressHydrationWarning!==!0&&Ui(r.textContent,h,e),i=["children",h]):typeof h=="number"&&r.textContent!==""+h&&(a.suppressHydrationWarning!==!0&&Ui(r.textContent,h,e),i=["children",""+h]):f.hasOwnProperty(c)&&h!=null&&c==="onScroll"&&ze("scroll",r)}switch(n){case"input":In(r),ve(r,a,!0);break;case"textarea":In(r),Dn(r);break;case"select":case"option":break;default:typeof a.onClick=="function"&&(r.onclick=Wi)}r=i,t.updateQueue=r,r!==null&&(t.flags|=4)}else{c=i.nodeType===9?i:i.ownerDocument,e==="http://www.w3.org/1999/xhtml"&&(e=lr(n)),e==="http://www.w3.org/1999/xhtml"?n==="script"?(e=c.createElement("div"),e.innerHTML="<script><\/script>",e=e.removeChild(e.firstChild)):typeof r.is=="string"?e=c.createElement(n,{is:r.is}):(e=c.createElement(n),n==="select"&&(c=e,r.multiple?c.multiple=!0:r.size&&(c.size=r.size))):e=c.createElementNS(e,n),e[Ut]=t,e[Zr]=r,Yu(e,t,!1,!1),t.stateNode=e;e:{switch(c=st(n,r),n){case"dialog":ze("cancel",e),ze("close",e),i=r;break;case"iframe":case"object":case"embed":ze("load",e),i=r;break;case"video":case"audio":for(i=0;i<Kr.length;i++)ze(Kr[i],e);i=r;break;case"source":ze("error",e),i=r;break;case"img":case"image":case"link":ze("error",e),ze("load",e),i=r;break;case"details":ze("toggle",e),i=r;break;case"input":Mr(e,r),i=ir(e,r),ze("invalid",e);break;case"option":i=r;break;case"select":e._wrapperState={wasMultiple:!!r.multiple},i=Q({},r,{value:void 0}),ze("invalid",e);break;case"textarea":qt(e,r),i=Ye(e,r),ze("invalid",e);break;default:i=r}Pe(n,i),h=i;for(a in h)if(h.hasOwnProperty(a)){var v=h[a];a==="style"?L(e,v):a==="dangerouslySetInnerHTML"?(v=v?v.__html:void 0,v!=null&&Tr(e,v)):a==="children"?typeof v=="string"?(n!=="textarea"||v!=="")&&un(e,v):typeof v=="number"&&un(e,""+v):a!=="suppressContentEditableWarning"&&a!=="suppressHydrationWarning"&&a!=="autoFocus"&&(f.hasOwnProperty(a)?v!=null&&a==="onScroll"&&ze("scroll",e):v!=null&&R(e,a,v,c))}switch(n){case"input":In(e),ve(e,r,!1);break;case"textarea":In(e),Dn(e);break;case"option":r.value!=null&&e.setAttribute("value",""+Se(r.value));break;case"select":e.multiple=!!r.multiple,a=r.value,a!=null?De(e,!!r.multiple,a,!1):r.defaultValue!=null&&De(e,!!r.multiple,r.defaultValue,!0);break;default:typeof i.onClick=="function"&&(e.onclick=Wi)}switch(n){case"button":case"input":case"select":case"textarea":r=!!r.autoFocus;break e;case"img":r=!0;break e;default:r=!1}}r&&(t.flags|=4)}t.ref!==null&&(t.flags|=512,t.flags|=2097152)}return at(t),null;case 6:if(e&&t.stateNode!=null)Gu(e,t,e.memoizedProps,r);else{if(typeof r!="string"&&t.stateNode===null)throw Error(s(166));if(n=Xn(ii.current),Xn(Wt.current),Ki(t)){if(r=t.stateNode,n=t.memoizedProps,r[Ut]=t,(a=r.nodeValue!==n)&&(e=bt,e!==null))switch(e.tag){case 3:Ui(r.nodeValue,n,(e.mode&1)!==0);break;case 5:e.memoizedProps.suppressHydrationWarning!==!0&&Ui(r.nodeValue,n,(e.mode&1)!==0)}a&&(t.flags|=4)}else r=(n.nodeType===9?n:n.ownerDocument).createTextNode(r),r[Ut]=t,t.stateNode=r}return at(t),null;case 13:if(Le(Te),r=t.memoizedState,e===null||e.memoizedState!==null&&e.memoizedState.dehydrated!==null){if(Me&&wt!==null&&(t.mode&1)!==0&&(t.flags&128)===0)eu(),vr(),t.flags|=98560,a=!1;else if(a=Ki(t),r!==null&&r.dehydrated!==null){if(e===null){if(!a)throw Error(s(318));if(a=t.memoizedState,a=a!==null?a.dehydrated:null,!a)throw Error(s(317));a[Ut]=t}else vr(),(t.flags&128)===0&&(t.memoizedState=null),t.flags|=4;at(t),a=!1}else Mt!==null&&(po(Mt),Mt=null),a=!0;if(!a)return t.flags&65536?t:null}return(t.flags&128)!==0?(t.lanes=n,t):(r=r!==null,r!==(e!==null&&e.memoizedState!==null)&&r&&(t.child.flags|=8192,(t.mode&1)!==0&&(e===null||(Te.current&1)!==0?Xe===0&&(Xe=3):go())),t.updateQueue!==null&&(t.flags|=4),at(t),null);case 4:return kr(),to(e,t),e===null&&Gr(t.stateNode.containerInfo),at(t),null;case 10:return Pa(t.type._context),at(t),null;case 17:return pt(t.type)&&Hi(),at(t),null;case 19:if(Le(Te),a=t.memoizedState,a===null)return at(t),null;if(r=(t.flags&128)!==0,c=a.rendering,c===null)if(r)ui(a,!1);else{if(Xe!==0||e!==null&&(e.flags&128)!==0)for(e=t.child;e!==null;){if(c=nl(e),c!==null){for(t.flags|=128,ui(a,!1),r=c.updateQueue,r!==null&&(t.updateQueue=r,t.flags|=4),t.subtreeFlags=0,r=n,n=t.child;n!==null;)a=n,e=r,a.flags&=14680066,c=a.alternate,c===null?(a.childLanes=0,a.lanes=e,a.child=null,a.subtreeFlags=0,a.memoizedProps=null,a.memoizedState=null,a.updateQueue=null,a.dependencies=null,a.stateNode=null):(a.childLanes=c.childLanes,a.lanes=c.lanes,a.child=c.child,a.subtreeFlags=0,a.deletions=null,a.memoizedProps=c.memoizedProps,a.memoizedState=c.memoizedState,a.updateQueue=c.updateQueue,a.type=c.type,e=c.dependencies,a.dependencies=e===null?null:{lanes:e.lanes,firstContext:e.firstContext}),n=n.sibling;return Re(Te,Te.current&1|2),t.child}e=e.sibling}a.tail!==null&&Be()>Nr&&(t.flags|=128,r=!0,ui(a,!1),t.lanes=4194304)}else{if(!r)if(e=nl(c),e!==null){if(t.flags|=128,r=!0,n=e.updateQueue,n!==null&&(t.updateQueue=n,t.flags|=4),ui(a,!0),a.tail===null&&a.tailMode==="hidden"&&!c.alternate&&!Me)return at(t),null}else 2*Be()-a.renderingStartTime>Nr&&n!==1073741824&&(t.flags|=128,r=!0,ui(a,!1),t.lanes=4194304);a.isBackwards?(c.sibling=t.child,t.child=c):(n=a.last,n!==null?n.sibling=c:t.child=c,a.last=c)}return a.tail!==null?(t=a.tail,a.rendering=t,a.tail=t.sibling,a.renderingStartTime=Be(),t.sibling=null,n=Te.current,Re(Te,r?n&1|2:n&1),t):(at(t),null);case 22:case 23:return ho(),r=t.memoizedState!==null,e!==null&&e.memoizedState!==null!==r&&(t.flags|=8192),r&&(t.mode&1)!==0?(kt&1073741824)!==0&&(at(t),t.subtreeFlags&6&&(t.flags|=8192)):at(t),null;case 24:return null;case 25:return null}throw Error(s(156,t.tag))}function qf(e,t){switch(Sa(t),t.tag){case 1:return pt(t.type)&&Hi(),e=t.flags,e&65536?(t.flags=e&-65537|128,t):null;case 3:return kr(),Le(ft),Le(it),Aa(),e=t.flags,(e&65536)!==0&&(e&128)===0?(t.flags=e&-65537|128,t):null;case 5:return Ta(t),null;case 13:if(Le(Te),e=t.memoizedState,e!==null&&e.dehydrated!==null){if(t.alternate===null)throw Error(s(340));vr()}return e=t.flags,e&65536?(t.flags=e&-65537|128,t):null;case 19:return Le(Te),null;case 4:return kr(),null;case 10:return Pa(t.type._context),null;case 22:case 23:return ho(),null;case 24:return null;default:return null}}var dl=!1,ot=!1,Xf=typeof WeakSet=="function"?WeakSet:Set,K=null;function jr(e,t){var n=e.ref;if(n!==null)if(typeof n=="function")try{n(null)}catch(r){$e(e,t,r)}else n.current=null}function no(e,t,n){try{n()}catch(r){$e(e,t,r)}}var Ju=!1;function Yf(e,t){if(ma=zi,e=Rs(),aa(e)){if("selectionStart"in e)var n={start:e.selectionStart,end:e.selectionEnd};else e:{n=(n=e.ownerDocument)&&n.defaultView||window;var r=n.getSelection&&n.getSelection();if(r&&r.rangeCount!==0){n=r.anchorNode;var i=r.anchorOffset,a=r.focusNode;r=r.focusOffset;try{n.nodeType,a.nodeType}catch{n=null;break e}var c=0,h=-1,v=-1,P=0,$=0,O=e,I=null;t:for(;;){for(var X;O!==n||i!==0&&O.nodeType!==3||(h=c+i),O!==a||r!==0&&O.nodeType!==3||(v=c+r),O.nodeType===3&&(c+=O.nodeValue.length),(X=O.firstChild)!==null;)I=O,O=X;for(;;){if(O===e)break t;if(I===n&&++P===i&&(h=c),I===a&&++$===r&&(v=c),(X=O.nextSibling)!==null)break;O=I,I=O.parentNode}O=X}n=h===-1||v===-1?null:{start:h,end:v}}else n=null}n=n||{start:0,end:0}}else n=null;for(ha={focusedElem:e,selectionRange:n},zi=!1,K=t;K!==null;)if(t=K,e=t.child,(t.subtreeFlags&1028)!==0&&e!==null)e.return=t,K=e;else for(;K!==null;){t=K;try{var Z=t.alternate;if((t.flags&1024)!==0)switch(t.tag){case 0:case 11:case 15:break;case 1:if(Z!==null){var ee=Z.memoizedProps,Ue=Z.memoizedState,j=t.stateNode,k=j.getSnapshotBeforeUpdate(t.elementType===t.type?ee:Tt(t.type,ee),Ue);j.__reactInternalSnapshotBeforeUpdate=k}break;case 3:var F=t.stateNode.containerInfo;F.nodeType===1?F.textContent="":F.nodeType===9&&F.documentElement&&F.removeChild(F.documentElement);break;case 5:case 6:case 4:case 17:break;default:throw Error(s(163))}}catch(W){$e(t,t.return,W)}if(e=t.sibling,e!==null){e.return=t.return,K=e;break}K=t.return}return Z=Ju,Ju=!1,Z}function ci(e,t,n){var r=t.updateQueue;if(r=r!==null?r.lastEffect:null,r!==null){var i=r=r.next;do{if((i.tag&e)===e){var a=i.destroy;i.destroy=void 0,a!==void 0&&no(t,n,a)}i=i.next}while(i!==r)}}function fl(e,t){if(t=t.updateQueue,t=t!==null?t.lastEffect:null,t!==null){var n=t=t.next;do{if((n.tag&e)===e){var r=n.create;n.destroy=r()}n=n.next}while(n!==t)}}function ro(e){var t=e.ref;if(t!==null){var n=e.stateNode;switch(e.tag){case 5:e=n;break;default:e=n}typeof t=="function"?t(e):t.current=e}}function Zu(e){var t=e.alternate;t!==null&&(e.alternate=null,Zu(t)),e.child=null,e.deletions=null,e.sibling=null,e.tag===5&&(t=e.stateNode,t!==null&&(delete t[Ut],delete t[Zr],delete t[ya],delete t[zf],delete t[Lf])),e.stateNode=null,e.return=null,e.dependencies=null,e.memoizedProps=null,e.memoizedState=null,e.pendingProps=null,e.stateNode=null,e.updateQueue=null}function ec(e){return e.tag===5||e.tag===3||e.tag===4}function tc(e){e:for(;;){for(;e.sibling===null;){if(e.return===null||ec(e.return))return null;e=e.return}for(e.sibling.return=e.return,e=e.sibling;e.tag!==5&&e.tag!==6&&e.tag!==18;){if(e.flags&2||e.child===null||e.tag===4)continue e;e.child.return=e,e=e.child}if(!(e.flags&2))return e.stateNode}}function io(e,t,n){var r=e.tag;if(r===5||r===6)e=e.stateNode,t?n.nodeType===8?n.parentNode.insertBefore(e,t):n.insertBefore(e,t):(n.nodeType===8?(t=n.parentNode,t.insertBefore(e,n)):(t=n,t.appendChild(e)),n=n._reactRootContainer,n!=null||t.onclick!==null||(t.onclick=Wi));else if(r!==4&&(e=e.child,e!==null))for(io(e,t,n),e=e.sibling;e!==null;)io(e,t,n),e=e.sibling}function lo(e,t,n){var r=e.tag;if(r===5||r===6)e=e.stateNode,t?n.insertBefore(e,t):n.appendChild(e);else if(r!==4&&(e=e.child,e!==null))for(lo(e,t,n),e=e.sibling;e!==null;)lo(e,t,n),e=e.sibling}var et=null,_t=!1;function jn(e,t,n){for(n=n.child;n!==null;)nc(e,t,n),n=n.sibling}function nc(e,t,n){if(Bt&&typeof Bt.onCommitFiberUnmount=="function")try{Bt.onCommitFiberUnmount(Ci,n)}catch{}switch(n.tag){case 5:ot||jr(n,t);case 6:var r=et,i=_t;et=null,jn(e,t,n),et=r,_t=i,et!==null&&(_t?(e=et,n=n.stateNode,e.nodeType===8?e.parentNode.removeChild(n):e.removeChild(n)):et.removeChild(n.stateNode));break;case 18:et!==null&&(_t?(e=et,n=n.stateNode,e.nodeType===8?va(e.parentNode,n):e.nodeType===1&&va(e,n),Ur(e)):va(et,n.stateNode));break;case 4:r=et,i=_t,et=n.stateNode.containerInfo,_t=!0,jn(e,t,n),et=r,_t=i;break;case 0:case 11:case 14:case 15:if(!ot&&(r=n.updateQueue,r!==null&&(r=r.lastEffect,r!==null))){i=r=r.next;do{var a=i,c=a.destroy;a=a.tag,c!==void 0&&((a&2)!==0||(a&4)!==0)&&no(n,t,c),i=i.next}while(i!==r)}jn(e,t,n);break;case 1:if(!ot&&(jr(n,t),r=n.stateNode,typeof r.componentWillUnmount=="function"))try{r.props=n.memoizedProps,r.state=n.memoizedState,r.componentWillUnmount()}catch(h){$e(n,t,h)}jn(e,t,n);break;case 21:jn(e,t,n);break;case 22:n.mode&1?(ot=(r=ot)||n.memoizedState!==null,jn(e,t,n),ot=r):jn(e,t,n);break;default:jn(e,t,n)}}function rc(e){var t=e.updateQueue;if(t!==null){e.updateQueue=null;var n=e.stateNode;n===null&&(n=e.stateNode=new Xf),t.forEach(function(r){var i=ip.bind(null,e,r);n.has(r)||(n.add(r),r.then(i,i))})}}function At(e,t){var n=t.deletions;if(n!==null)for(var r=0;r<n.length;r++){var i=n[r];try{var a=e,c=t,h=c;e:for(;h!==null;){switch(h.tag){case 5:et=h.stateNode,_t=!1;break e;case 3:et=h.stateNode.containerInfo,_t=!0;break e;case 4:et=h.stateNode.containerInfo,_t=!0;break e}h=h.return}if(et===null)throw Error(s(160));nc(a,c,i),et=null,_t=!1;var v=i.alternate;v!==null&&(v.return=null),i.return=null}catch(P){$e(i,t,P)}}if(t.subtreeFlags&12854)for(t=t.child;t!==null;)ic(t,e),t=t.sibling}function ic(e,t){var n=e.alternate,r=e.flags;switch(e.tag){case 0:case 11:case 14:case 15:if(At(t,e),Ht(e),r&4){try{ci(3,e,e.return),fl(3,e)}catch(ee){$e(e,e.return,ee)}try{ci(5,e,e.return)}catch(ee){$e(e,e.return,ee)}}break;case 1:At(t,e),Ht(e),r&512&&n!==null&&jr(n,n.return);break;case 5:if(At(t,e),Ht(e),r&512&&n!==null&&jr(n,n.return),e.flags&32){var i=e.stateNode;try{un(i,"")}catch(ee){$e(e,e.return,ee)}}if(r&4&&(i=e.stateNode,i!=null)){var a=e.memoizedProps,c=n!==null?n.memoizedProps:a,h=e.type,v=e.updateQueue;if(e.updateQueue=null,v!==null)try{h==="input"&&a.type==="radio"&&a.name!=null&&pe(i,a),st(h,c);var P=st(h,a);for(c=0;c<v.length;c+=2){var $=v[c],O=v[c+1];$==="style"?L(i,O):$==="dangerouslySetInnerHTML"?Tr(i,O):$==="children"?un(i,O):R(i,$,O,P)}switch(h){case"input":oe(i,a);break;case"textarea":sn(i,a);break;case"select":var I=i._wrapperState.wasMultiple;i._wrapperState.wasMultiple=!!a.multiple;var X=a.value;X!=null?De(i,!!a.multiple,X,!1):I!==!!a.multiple&&(a.defaultValue!=null?De(i,!!a.multiple,a.defaultValue,!0):De(i,!!a.multiple,a.multiple?[]:"",!1))}i[Zr]=a}catch(ee){$e(e,e.return,ee)}}break;case 6:if(At(t,e),Ht(e),r&4){if(e.stateNode===null)throw Error(s(162));i=e.stateNode,a=e.memoizedProps;try{i.nodeValue=a}catch(ee){$e(e,e.return,ee)}}break;case 3:if(At(t,e),Ht(e),r&4&&n!==null&&n.memoizedState.isDehydrated)try{Ur(t.containerInfo)}catch(ee){$e(e,e.return,ee)}break;case 4:At(t,e),Ht(e);break;case 13:At(t,e),Ht(e),i=e.child,i.flags&8192&&(a=i.memoizedState!==null,i.stateNode.isHidden=a,!a||i.alternate!==null&&i.alternate.memoizedState!==null||(so=Be())),r&4&&rc(e);break;case 22:if($=n!==null&&n.memoizedState!==null,e.mode&1?(ot=(P=ot)||$,At(t,e),ot=P):At(t,e),Ht(e),r&8192){if(P=e.memoizedState!==null,(e.stateNode.isHidden=P)&&!$&&(e.mode&1)!==0)for(K=e,$=e.child;$!==null;){for(O=K=$;K!==null;){switch(I=K,X=I.child,I.tag){case 0:case 11:case 14:case 15:ci(4,I,I.return);break;case 1:jr(I,I.return);var Z=I.stateNode;if(typeof Z.componentWillUnmount=="function"){r=I,n=I.return;try{t=r,Z.props=t.memoizedProps,Z.state=t.memoizedState,Z.componentWillUnmount()}catch(ee){$e(r,n,ee)}}break;case 5:jr(I,I.return);break;case 22:if(I.memoizedState!==null){oc(O);continue}}X!==null?(X.return=I,K=X):oc(O)}$=$.sibling}e:for($=null,O=e;;){if(O.tag===5){if($===null){$=O;try{i=O.stateNode,P?(a=i.style,typeof a.setProperty=="function"?a.setProperty("display","none","important"):a.display="none"):(h=O.stateNode,v=O.memoizedProps.style,c=v!=null&&v.hasOwnProperty("display")?v.display:null,h.style.display=he("display",c))}catch(ee){$e(e,e.return,ee)}}}else if(O.tag===6){if($===null)try{O.stateNode.nodeValue=P?"":O.memoizedProps}catch(ee){$e(e,e.return,ee)}}else if((O.tag!==22&&O.tag!==23||O.memoizedState===null||O===e)&&O.child!==null){O.child.return=O,O=O.child;continue}if(O===e)break e;for(;O.sibling===null;){if(O.return===null||O.return===e)break e;$===O&&($=null),O=O.return}$===O&&($=null),O.sibling.return=O.return,O=O.sibling}}break;case 19:At(t,e),Ht(e),r&4&&rc(e);break;case 21:break;default:At(t,e),Ht(e)}}function Ht(e){var t=e.flags;if(t&2){try{e:{for(var n=e.return;n!==null;){if(ec(n)){var r=n;break e}n=n.return}throw Error(s(160))}switch(r.tag){case 5:var i=r.stateNode;r.flags&32&&(un(i,""),r.flags&=-33);var a=tc(e);lo(e,a,i);break;case 3:case 4:var c=r.stateNode.containerInfo,h=tc(e);io(e,h,c);break;default:throw Error(s(161))}}catch(v){$e(e,e.return,v)}e.flags&=-3}t&4096&&(e.flags&=-4097)}function Kf(e,t,n){K=e,lc(e)}function lc(e,t,n){for(var r=(e.mode&1)!==0;K!==null;){var i=K,a=i.child;if(i.tag===22&&r){var c=i.memoizedState!==null||dl;if(!c){var h=i.alternate,v=h!==null&&h.memoizedState!==null||ot;h=dl;var P=ot;if(dl=c,(ot=v)&&!P)for(K=i;K!==null;)c=K,v=c.child,c.tag===22&&c.memoizedState!==null?sc(i):v!==null?(v.return=c,K=v):sc(i);for(;a!==null;)K=a,lc(a),a=a.sibling;K=i,dl=h,ot=P}ac(e)}else(i.subtreeFlags&8772)!==0&&a!==null?(a.return=i,K=a):ac(e)}}function ac(e){for(;K!==null;){var t=K;if((t.flags&8772)!==0){var n=t.alternate;try{if((t.flags&8772)!==0)switch(t.tag){case 0:case 11:case 15:ot||fl(5,t);break;case 1:var r=t.stateNode;if(t.flags&4&&!ot)if(n===null)r.componentDidMount();else{var i=t.elementType===t.type?n.memoizedProps:Tt(t.type,n.memoizedProps);r.componentDidUpdate(i,n.memoizedState,r.__reactInternalSnapshotBeforeUpdate)}var a=t.updateQueue;a!==null&&ou(t,a,r);break;case 3:var c=t.updateQueue;if(c!==null){if(n=null,t.child!==null)switch(t.child.tag){case 5:n=t.child.stateNode;break;case 1:n=t.child.stateNode}ou(t,c,n)}break;case 5:var h=t.stateNode;if(n===null&&t.flags&4){n=h;var v=t.memoizedProps;switch(t.type){case"button":case"input":case"select":case"textarea":v.autoFocus&&n.focus();break;case"img":v.src&&(n.src=v.src)}}break;case 6:break;case 4:break;case 12:break;case 13:if(t.memoizedState===null){var P=t.alternate;if(P!==null){var $=P.memoizedState;if($!==null){var O=$.dehydrated;O!==null&&Ur(O)}}}break;case 19:case 17:case 21:case 22:case 23:case 25:break;default:throw Error(s(163))}ot||t.flags&512&&ro(t)}catch(I){$e(t,t.return,I)}}if(t===e){K=null;break}if(n=t.sibling,n!==null){n.return=t.return,K=n;break}K=t.return}}function oc(e){for(;K!==null;){var t=K;if(t===e){K=null;break}var n=t.sibling;if(n!==null){n.return=t.return,K=n;break}K=t.return}}function sc(e){for(;K!==null;){var t=K;try{switch(t.tag){case 0:case 11:case 15:var n=t.return;try{fl(4,t)}catch(v){$e(t,n,v)}break;case 1:var r=t.stateNode;if(typeof r.componentDidMount=="function"){var i=t.return;try{r.componentDidMount()}catch(v){$e(t,i,v)}}var a=t.return;try{ro(t)}catch(v){$e(t,a,v)}break;case 5:var c=t.return;try{ro(t)}catch(v){$e(t,c,v)}}}catch(v){$e(t,t.return,v)}if(t===e){K=null;break}var h=t.sibling;if(h!==null){h.return=t.return,K=h;break}K=t.return}}var Gf=Math.ceil,pl=T.ReactCurrentDispatcher,ao=T.ReactCurrentOwner,Pt=T.ReactCurrentBatchConfig,ke=0,Je=null,Qe=null,tt=0,kt=0,Cr=yn(0),Xe=0,di=null,Kn=0,ml=0,oo=0,fi=null,ht=null,so=0,Nr=1/0,ln=null,hl=!1,uo=null,Cn=null,gl=!1,Nn=null,xl=0,pi=0,co=null,vl=-1,yl=0;function ct(){return(ke&6)!==0?Be():vl!==-1?vl:vl=Be()}function En(e){return(e.mode&1)===0?1:(ke&2)!==0&&tt!==0?tt&-tt:Tf.transition!==null?(yl===0&&(yl=ts()),yl):(e=Ne,e!==0||(e=window.event,e=e===void 0?16:cs(e.type)),e)}function It(e,t,n,r){if(50<pi)throw pi=0,co=null,Error(s(185));Ir(e,n,r),((ke&2)===0||e!==Je)&&(e===Je&&((ke&2)===0&&(ml|=n),Xe===4&&Fn(e,tt)),gt(e,r),n===1&&ke===0&&(t.mode&1)===0&&(Nr=Be()+500,qi&&wn()))}function gt(e,t){var n=e.callbackNode;Md(e,t);var r=Fi(e,e===Je?tt:0);if(r===0)n!==null&&Jo(n),e.callbackNode=null,e.callbackPriority=0;else if(t=r&-r,e.callbackPriority!==t){if(n!=null&&Jo(n),t===1)e.tag===0?Mf(cc.bind(null,e)):Ys(cc.bind(null,e)),Pf(function(){(ke&6)===0&&wn()}),n=null;else{switch(ns(r)){case 1:n=Wl;break;case 4:n=Zo;break;case 16:n=ji;break;case 536870912:n=es;break;default:n=ji}n=vc(n,uc.bind(null,e))}e.callbackPriority=t,e.callbackNode=n}}function uc(e,t){if(vl=-1,yl=0,(ke&6)!==0)throw Error(s(327));var n=e.callbackNode;if(Er()&&e.callbackNode!==n)return null;var r=Fi(e,e===Je?tt:0);if(r===0)return null;if((r&30)!==0||(r&e.expiredLanes)!==0||t)t=bl(e,r);else{t=r;var i=ke;ke|=2;var a=fc();(Je!==e||tt!==t)&&(ln=null,Nr=Be()+500,Jn(e,t));do try{ep();break}catch(h){dc(e,h)}while(!0);Fa(),pl.current=a,ke=i,Qe!==null?t=0:(Je=null,tt=0,t=Xe)}if(t!==0){if(t===2&&(i=Vl(e),i!==0&&(r=i,t=fo(e,i))),t===1)throw n=di,Jn(e,0),Fn(e,r),gt(e,Be()),n;if(t===6)Fn(e,r);else{if(i=e.current.alternate,(r&30)===0&&!Jf(i)&&(t=bl(e,r),t===2&&(a=Vl(e),a!==0&&(r=a,t=fo(e,a))),t===1))throw n=di,Jn(e,0),Fn(e,r),gt(e,Be()),n;switch(e.finishedWork=i,e.finishedLanes=r,t){case 0:case 1:throw Error(s(345));case 2:Zn(e,ht,ln);break;case 3:if(Fn(e,r),(r&130023424)===r&&(t=so+500-Be(),10<t)){if(Fi(e,0)!==0)break;if(i=e.suspendedLanes,(i&r)!==r){ct(),e.pingedLanes|=e.suspendedLanes&i;break}e.timeoutHandle=xa(Zn.bind(null,e,ht,ln),t);break}Zn(e,ht,ln);break;case 4:if(Fn(e,r),(r&4194240)===r)break;for(t=e.eventTimes,i=-1;0<r;){var c=31-zt(r);a=1<<c,c=t[c],c>i&&(i=c),r&=~a}if(r=i,r=Be()-r,r=(120>r?120:480>r?480:1080>r?1080:1920>r?1920:3e3>r?3e3:4320>r?4320:1960*Gf(r/1960))-r,10<r){e.timeoutHandle=xa(Zn.bind(null,e,ht,ln),r);break}Zn(e,ht,ln);break;case 5:Zn(e,ht,ln);break;default:throw Error(s(329))}}}return gt(e,Be()),e.callbackNode===n?uc.bind(null,e):null}function fo(e,t){var n=fi;return e.current.memoizedState.isDehydrated&&(Jn(e,t).flags|=256),e=bl(e,t),e!==2&&(t=ht,ht=n,t!==null&&po(t)),e}function po(e){ht===null?ht=e:ht.push.apply(ht,e)}function Jf(e){for(var t=e;;){if(t.flags&16384){var n=t.updateQueue;if(n!==null&&(n=n.stores,n!==null))for(var r=0;r<n.length;r++){var i=n[r],a=i.getSnapshot;i=i.value;try{if(!Lt(a(),i))return!1}catch{return!1}}}if(n=t.child,t.subtreeFlags&16384&&n!==null)n.return=t,t=n;else{if(t===e)break;for(;t.sibling===null;){if(t.return===null||t.return===e)return!0;t=t.return}t.sibling.return=t.return,t=t.sibling}}return!0}function Fn(e,t){for(t&=~oo,t&=~ml,e.suspendedLanes|=t,e.pingedLanes&=~t,e=e.expirationTimes;0<t;){var n=31-zt(t),r=1<<n;e[n]=-1,t&=~r}}function cc(e){if((ke&6)!==0)throw Error(s(327));Er();var t=Fi(e,0);if((t&1)===0)return gt(e,Be()),null;var n=bl(e,t);if(e.tag!==0&&n===2){var r=Vl(e);r!==0&&(t=r,n=fo(e,r))}if(n===1)throw n=di,Jn(e,0),Fn(e,t),gt(e,Be()),n;if(n===6)throw Error(s(345));return e.finishedWork=e.current.alternate,e.finishedLanes=t,Zn(e,ht,ln),gt(e,Be()),null}function mo(e,t){var n=ke;ke|=1;try{return e(t)}finally{ke=n,ke===0&&(Nr=Be()+500,qi&&wn())}}function Gn(e){Nn!==null&&Nn.tag===0&&(ke&6)===0&&Er();var t=ke;ke|=1;var n=Pt.transition,r=Ne;try{if(Pt.transition=null,Ne=1,e)return e()}finally{Ne=r,Pt.transition=n,ke=t,(ke&6)===0&&wn()}}function ho(){kt=Cr.current,Le(Cr)}function Jn(e,t){e.finishedWork=null,e.finishedLanes=0;var n=e.timeoutHandle;if(n!==-1&&(e.timeoutHandle=-1,Ff(n)),Qe!==null)for(n=Qe.return;n!==null;){var r=n;switch(Sa(r),r.tag){case 1:r=r.type.childContextTypes,r!=null&&Hi();break;case 3:kr(),Le(ft),Le(it),Aa();break;case 5:Ta(r);break;case 4:kr();break;case 13:Le(Te);break;case 19:Le(Te);break;case 10:Pa(r.type._context);break;case 22:case 23:ho()}n=n.return}if(Je=e,Qe=e=Pn(e.current,null),tt=kt=t,Xe=0,di=null,oo=ml=Kn=0,ht=fi=null,qn!==null){for(t=0;t<qn.length;t++)if(n=qn[t],r=n.interleaved,r!==null){n.interleaved=null;var i=r.next,a=n.pending;if(a!==null){var c=a.next;a.next=i,r.next=c}n.pending=r}qn=null}return e}function dc(e,t){do{var n=Qe;try{if(Fa(),rl.current=ol,il){for(var r=_e.memoizedState;r!==null;){var i=r.queue;i!==null&&(i.pending=null),r=r.next}il=!1}if(Yn=0,Ge=qe=_e=null,li=!1,ai=0,ao.current=null,n===null||n.return===null){Xe=1,di=t,Qe=null;break}e:{var a=e,c=n.return,h=n,v=t;if(t=tt,h.flags|=32768,v!==null&&typeof v=="object"&&typeof v.then=="function"){var P=v,$=h,O=$.tag;if(($.mode&1)===0&&(O===0||O===11||O===15)){var I=$.alternate;I?($.updateQueue=I.updateQueue,$.memoizedState=I.memoizedState,$.lanes=I.lanes):($.updateQueue=null,$.memoizedState=null)}var X=Au(c);if(X!==null){X.flags&=-257,Iu(X,c,h,a,t),X.mode&1&&_u(a,P,t),t=X,v=P;var Z=t.updateQueue;if(Z===null){var ee=new Set;ee.add(v),t.updateQueue=ee}else Z.add(v);break e}else{if((t&1)===0){_u(a,P,t),go();break e}v=Error(s(426))}}else if(Me&&h.mode&1){var Ue=Au(c);if(Ue!==null){(Ue.flags&65536)===0&&(Ue.flags|=256),Iu(Ue,c,h,a,t),Na(Sr(v,h));break e}}a=v=Sr(v,h),Xe!==4&&(Xe=2),fi===null?fi=[a]:fi.push(a),a=c;do{switch(a.tag){case 3:a.flags|=65536,t&=-t,a.lanes|=t;var j=Mu(a,v,t);au(a,j);break e;case 1:h=v;var k=a.type,F=a.stateNode;if((a.flags&128)===0&&(typeof k.getDerivedStateFromError=="function"||F!==null&&typeof F.componentDidCatch=="function"&&(Cn===null||!Cn.has(F)))){a.flags|=65536,t&=-t,a.lanes|=t;var W=Tu(a,h,t);au(a,W);break e}}a=a.return}while(a!==null)}mc(n)}catch(te){t=te,Qe===n&&n!==null&&(Qe=n=n.return);continue}break}while(!0)}function fc(){var e=pl.current;return pl.current=ol,e===null?ol:e}function go(){(Xe===0||Xe===3||Xe===2)&&(Xe=4),Je===null||(Kn&268435455)===0&&(ml&268435455)===0||Fn(Je,tt)}function bl(e,t){var n=ke;ke|=2;var r=fc();(Je!==e||tt!==t)&&(ln=null,Jn(e,t));do try{Zf();break}catch(i){dc(e,i)}while(!0);if(Fa(),ke=n,pl.current=r,Qe!==null)throw Error(s(261));return Je=null,tt=0,Xe}function Zf(){for(;Qe!==null;)pc(Qe)}function ep(){for(;Qe!==null&&!jd();)pc(Qe)}function pc(e){var t=xc(e.alternate,e,kt);e.memoizedProps=e.pendingProps,t===null?mc(e):Qe=t,ao.current=null}function mc(e){var t=e;do{var n=t.alternate;if(e=t.return,(t.flags&32768)===0){if(n=Qf(n,t,kt),n!==null){Qe=n;return}}else{if(n=qf(n,t),n!==null){n.flags&=32767,Qe=n;return}if(e!==null)e.flags|=32768,e.subtreeFlags=0,e.deletions=null;else{Xe=6,Qe=null;return}}if(t=t.sibling,t!==null){Qe=t;return}Qe=t=e}while(t!==null);Xe===0&&(Xe=5)}function Zn(e,t,n){var r=Ne,i=Pt.transition;try{Pt.transition=null,Ne=1,tp(e,t,n,r)}finally{Pt.transition=i,Ne=r}return null}function tp(e,t,n,r){do Er();while(Nn!==null);if((ke&6)!==0)throw Error(s(327));n=e.finishedWork;var i=e.finishedLanes;if(n===null)return null;if(e.finishedWork=null,e.finishedLanes=0,n===e.current)throw Error(s(177));e.callbackNode=null,e.callbackPriority=0;var a=n.lanes|n.childLanes;if(Td(e,a),e===Je&&(Qe=Je=null,tt=0),(n.subtreeFlags&2064)===0&&(n.flags&2064)===0||gl||(gl=!0,vc(ji,function(){return Er(),null})),a=(n.flags&15990)!==0,(n.subtreeFlags&15990)!==0||a){a=Pt.transition,Pt.transition=null;var c=Ne;Ne=1;var h=ke;ke|=4,ao.current=null,Yf(e,n),ic(n,e),wf(ha),zi=!!ma,ha=ma=null,e.current=n,Kf(n),Cd(),ke=h,Ne=c,Pt.transition=a}else e.current=n;if(gl&&(gl=!1,Nn=e,xl=i),a=e.pendingLanes,a===0&&(Cn=null),Fd(n.stateNode),gt(e,Be()),t!==null)for(r=e.onRecoverableError,n=0;n<t.length;n++)i=t[n],r(i.value,{componentStack:i.stack,digest:i.digest});if(hl)throw hl=!1,e=uo,uo=null,e;return(xl&1)!==0&&e.tag!==0&&Er(),a=e.pendingLanes,(a&1)!==0?e===co?pi++:(pi=0,co=e):pi=0,wn(),null}function Er(){if(Nn!==null){var e=ns(xl),t=Pt.transition,n=Ne;try{if(Pt.transition=null,Ne=16>e?16:e,Nn===null)var r=!1;else{if(e=Nn,Nn=null,xl=0,(ke&6)!==0)throw Error(s(331));var i=ke;for(ke|=4,K=e.current;K!==null;){var a=K,c=a.child;if((K.flags&16)!==0){var h=a.deletions;if(h!==null){for(var v=0;v<h.length;v++){var P=h[v];for(K=P;K!==null;){var $=K;switch($.tag){case 0:case 11:case 15:ci(8,$,a)}var O=$.child;if(O!==null)O.return=$,K=O;else for(;K!==null;){$=K;var I=$.sibling,X=$.return;if(Zu($),$===P){K=null;break}if(I!==null){I.return=X,K=I;break}K=X}}}var Z=a.alternate;if(Z!==null){var ee=Z.child;if(ee!==null){Z.child=null;do{var Ue=ee.sibling;ee.sibling=null,ee=Ue}while(ee!==null)}}K=a}}if((a.subtreeFlags&2064)!==0&&c!==null)c.return=a,K=c;else e:for(;K!==null;){if(a=K,(a.flags&2048)!==0)switch(a.tag){case 0:case 11:case 15:ci(9,a,a.return)}var j=a.sibling;if(j!==null){j.return=a.return,K=j;break e}K=a.return}}var k=e.current;for(K=k;K!==null;){c=K;var F=c.child;if((c.subtreeFlags&2064)!==0&&F!==null)F.return=c,K=F;else e:for(c=k;K!==null;){if(h=K,(h.flags&2048)!==0)try{switch(h.tag){case 0:case 11:case 15:fl(9,h)}}catch(te){$e(h,h.return,te)}if(h===c){K=null;break e}var W=h.sibling;if(W!==null){W.return=h.return,K=W;break e}K=h.return}}if(ke=i,wn(),Bt&&typeof Bt.onPostCommitFiberRoot=="function")try{Bt.onPostCommitFiberRoot(Ci,e)}catch{}r=!0}return r}finally{Ne=n,Pt.transition=t}}return!1}function hc(e,t,n){t=Sr(n,t),t=Mu(e,t,1),e=Sn(e,t,1),t=ct(),e!==null&&(Ir(e,1,t),gt(e,t))}function $e(e,t,n){if(e.tag===3)hc(e,e,n);else for(;t!==null;){if(t.tag===3){hc(t,e,n);break}else if(t.tag===1){var r=t.stateNode;if(typeof t.type.getDerivedStateFromError=="function"||typeof r.componentDidCatch=="function"&&(Cn===null||!Cn.has(r))){e=Sr(n,e),e=Tu(t,e,1),t=Sn(t,e,1),e=ct(),t!==null&&(Ir(t,1,e),gt(t,e));break}}t=t.return}}function np(e,t,n){var r=e.pingCache;r!==null&&r.delete(t),t=ct(),e.pingedLanes|=e.suspendedLanes&n,Je===e&&(tt&n)===n&&(Xe===4||Xe===3&&(tt&130023424)===tt&&500>Be()-so?Jn(e,0):oo|=n),gt(e,t)}function gc(e,t){t===0&&((e.mode&1)===0?t=1:(t=Ei,Ei<<=1,(Ei&130023424)===0&&(Ei=4194304)));var n=ct();e=tn(e,t),e!==null&&(Ir(e,t,n),gt(e,n))}function rp(e){var t=e.memoizedState,n=0;t!==null&&(n=t.retryLane),gc(e,n)}function ip(e,t){var n=0;switch(e.tag){case 13:var r=e.stateNode,i=e.memoizedState;i!==null&&(n=i.retryLane);break;case 19:r=e.stateNode;break;default:throw Error(s(314))}r!==null&&r.delete(t),gc(e,n)}var xc;xc=function(e,t,n){if(e!==null)if(e.memoizedProps!==t.pendingProps||ft.current)mt=!0;else{if((e.lanes&n)===0&&(t.flags&128)===0)return mt=!1,Hf(e,t,n);mt=(e.flags&131072)!==0}else mt=!1,Me&&(t.flags&1048576)!==0&&Ks(t,Yi,t.index);switch(t.lanes=0,t.tag){case 2:var r=t.type;cl(e,t),e=t.pendingProps;var i=hr(t,it.current);wr(t,n),i=Da(null,t,r,e,i,n);var a=Oa();return t.flags|=1,typeof i=="object"&&i!==null&&typeof i.render=="function"&&i.$$typeof===void 0?(t.tag=1,t.memoizedState=null,t.updateQueue=null,pt(r)?(a=!0,Qi(t)):a=!1,t.memoizedState=i.state!==null&&i.state!==void 0?i.state:null,La(t),i.updater=sl,t.stateNode=i,i._reactInternals=t,Qa(t,r,e,n),t=Ka(null,t,r,!0,a,n)):(t.tag=0,Me&&a&&ka(t),ut(null,t,i,n),t=t.child),t;case 16:r=t.elementType;e:{switch(cl(e,t),e=t.pendingProps,i=r._init,r=i(r._payload),t.type=r,i=t.tag=ap(r),e=Tt(r,e),i){case 0:t=Ya(null,t,r,e,n);break e;case 1:t=Wu(null,t,r,e,n);break e;case 11:t=$u(null,t,r,e,n);break e;case 14:t=Du(null,t,r,Tt(r.type,e),n);break e}throw Error(s(306,r,""))}return t;case 0:return r=t.type,i=t.pendingProps,i=t.elementType===r?i:Tt(r,i),Ya(e,t,r,i,n);case 1:return r=t.type,i=t.pendingProps,i=t.elementType===r?i:Tt(r,i),Wu(e,t,r,i,n);case 3:e:{if(Vu(t),e===null)throw Error(s(387));r=t.pendingProps,a=t.memoizedState,i=a.element,lu(e,t),tl(t,r,null,n);var c=t.memoizedState;if(r=c.element,a.isDehydrated)if(a={element:r,isDehydrated:!1,cache:c.cache,pendingSuspenseBoundaries:c.pendingSuspenseBoundaries,transitions:c.transitions},t.updateQueue.baseState=a,t.memoizedState=a,t.flags&256){i=Sr(Error(s(423)),t),t=Hu(e,t,r,n,i);break e}else if(r!==i){i=Sr(Error(s(424)),t),t=Hu(e,t,r,n,i);break e}else for(wt=vn(t.stateNode.containerInfo.firstChild),bt=t,Me=!0,Mt=null,n=ru(t,null,r,n),t.child=n;n;)n.flags=n.flags&-3|4096,n=n.sibling;else{if(vr(),r===i){t=rn(e,t,n);break e}ut(e,t,r,n)}t=t.child}return t;case 5:return su(t),e===null&&Ca(t),r=t.type,i=t.pendingProps,a=e!==null?e.memoizedProps:null,c=i.children,ga(r,i)?c=null:a!==null&&ga(r,a)&&(t.flags|=32),Uu(e,t),ut(e,t,c,n),t.child;case 6:return e===null&&Ca(t),null;case 13:return Qu(e,t,n);case 4:return Ma(t,t.stateNode.containerInfo),r=t.pendingProps,e===null?t.child=yr(t,null,r,n):ut(e,t,r,n),t.child;case 11:return r=t.type,i=t.pendingProps,i=t.elementType===r?i:Tt(r,i),$u(e,t,r,i,n);case 7:return ut(e,t,t.pendingProps,n),t.child;case 8:return ut(e,t,t.pendingProps.children,n),t.child;case 12:return ut(e,t,t.pendingProps.children,n),t.child;case 10:e:{if(r=t.type._context,i=t.pendingProps,a=t.memoizedProps,c=i.value,Re(Ji,r._currentValue),r._currentValue=c,a!==null)if(Lt(a.value,c)){if(a.children===i.children&&!ft.current){t=rn(e,t,n);break e}}else for(a=t.child,a!==null&&(a.return=t);a!==null;){var h=a.dependencies;if(h!==null){c=a.child;for(var v=h.firstContext;v!==null;){if(v.context===r){if(a.tag===1){v=nn(-1,n&-n),v.tag=2;var P=a.updateQueue;if(P!==null){P=P.shared;var $=P.pending;$===null?v.next=v:(v.next=$.next,$.next=v),P.pending=v}}a.lanes|=n,v=a.alternate,v!==null&&(v.lanes|=n),Ra(a.return,n,t),h.lanes|=n;break}v=v.next}}else if(a.tag===10)c=a.type===t.type?null:a.child;else if(a.tag===18){if(c=a.return,c===null)throw Error(s(341));c.lanes|=n,h=c.alternate,h!==null&&(h.lanes|=n),Ra(c,n,t),c=a.sibling}else c=a.child;if(c!==null)c.return=a;else for(c=a;c!==null;){if(c===t){c=null;break}if(a=c.sibling,a!==null){a.return=c.return,c=a;break}c=c.return}a=c}ut(e,t,i.children,n),t=t.child}return t;case 9:return i=t.type,r=t.pendingProps.children,wr(t,n),i=Et(i),r=r(i),t.flags|=1,ut(e,t,r,n),t.child;case 14:return r=t.type,i=Tt(r,t.pendingProps),i=Tt(r.type,i),Du(e,t,r,i,n);case 15:return Ou(e,t,t.type,t.pendingProps,n);case 17:return r=t.type,i=t.pendingProps,i=t.elementType===r?i:Tt(r,i),cl(e,t),t.tag=1,pt(r)?(e=!0,Qi(t)):e=!1,wr(t,n),zu(t,r,i),Qa(t,r,i,n),Ka(null,t,r,!0,e,n);case 19:return Xu(e,t,n);case 22:return Bu(e,t,n)}throw Error(s(156,t.tag))};function vc(e,t){return Go(e,t)}function lp(e,t,n,r){this.tag=e,this.key=n,this.sibling=this.child=this.return=this.stateNode=this.type=this.elementType=null,this.index=0,this.ref=null,this.pendingProps=t,this.dependencies=this.memoizedState=this.updateQueue=this.memoizedProps=null,this.mode=r,this.subtreeFlags=this.flags=0,this.deletions=null,this.childLanes=this.lanes=0,this.alternate=null}function Rt(e,t,n,r){return new lp(e,t,n,r)}function xo(e){return e=e.prototype,!(!e||!e.isReactComponent)}function ap(e){if(typeof e=="function")return xo(e)?1:0;if(e!=null){if(e=e.$$typeof,e===re)return 11;if(e===V)return 14}return 2}function Pn(e,t){var n=e.alternate;return n===null?(n=Rt(e.tag,t,e.key,e.mode),n.elementType=e.elementType,n.type=e.type,n.stateNode=e.stateNode,n.alternate=e,e.alternate=n):(n.pendingProps=t,n.type=e.type,n.flags=0,n.subtreeFlags=0,n.deletions=null),n.flags=e.flags&14680064,n.childLanes=e.childLanes,n.lanes=e.lanes,n.child=e.child,n.memoizedProps=e.memoizedProps,n.memoizedState=e.memoizedState,n.updateQueue=e.updateQueue,t=e.dependencies,n.dependencies=t===null?null:{lanes:t.lanes,firstContext:t.firstContext},n.sibling=e.sibling,n.index=e.index,n.ref=e.ref,n}function wl(e,t,n,r,i,a){var c=2;if(r=e,typeof e=="function")xo(e)&&(c=1);else if(typeof e=="string")c=5;else e:switch(e){case ne:return er(n.children,i,a,t);case ue:c=8,i|=8;break;case Ee:return e=Rt(12,n,t,i|2),e.elementType=Ee,e.lanes=a,e;case me:return e=Rt(13,n,t,i),e.elementType=me,e.lanes=a,e;case _:return e=Rt(19,n,t,i),e.elementType=_,e.lanes=a,e;case se:return kl(n,i,a,t);default:if(typeof e=="object"&&e!==null)switch(e.$$typeof){case de:c=10;break e;case Ve:c=9;break e;case re:c=11;break e;case V:c=14;break e;case G:c=16,r=null;break e}throw Error(s(130,e==null?e:typeof e,""))}return t=Rt(c,n,t,i),t.elementType=e,t.type=r,t.lanes=a,t}function er(e,t,n,r){return e=Rt(7,e,r,t),e.lanes=n,e}function kl(e,t,n,r){return e=Rt(22,e,r,t),e.elementType=se,e.lanes=n,e.stateNode={isHidden:!1},e}function vo(e,t,n){return e=Rt(6,e,null,t),e.lanes=n,e}function yo(e,t,n){return t=Rt(4,e.children!==null?e.children:[],e.key,t),t.lanes=n,t.stateNode={containerInfo:e.containerInfo,pendingChildren:null,implementation:e.implementation},t}function op(e,t,n,r,i){this.tag=t,this.containerInfo=e,this.finishedWork=this.pingCache=this.current=this.pendingChildren=null,this.timeoutHandle=-1,this.callbackNode=this.pendingContext=this.context=null,this.callbackPriority=0,this.eventTimes=Hl(0),this.expirationTimes=Hl(-1),this.entangledLanes=this.finishedLanes=this.mutableReadLanes=this.expiredLanes=this.pingedLanes=this.suspendedLanes=this.pendingLanes=0,this.entanglements=Hl(0),this.identifierPrefix=r,this.onRecoverableError=i,this.mutableSourceEagerHydrationData=null}function bo(e,t,n,r,i,a,c,h,v){return e=new op(e,t,n,h,v),t===1?(t=1,a===!0&&(t|=8)):t=0,a=Rt(3,null,null,t),e.current=a,a.stateNode=e,a.memoizedState={element:r,isDehydrated:n,cache:null,transitions:null,pendingSuspenseBoundaries:null},La(a),e}function sp(e,t,n){var r=3<arguments.length&&arguments[3]!==void 0?arguments[3]:null;return{$$typeof:Y,key:r==null?null:""+r,children:e,containerInfo:t,implementation:n}}function yc(e){if(!e)return bn;e=e._reactInternals;e:{if(Un(e)!==e||e.tag!==1)throw Error(s(170));var t=e;do{switch(t.tag){case 3:t=t.stateNode.context;break e;case 1:if(pt(t.type)){t=t.stateNode.__reactInternalMemoizedMergedChildContext;break e}}t=t.return}while(t!==null);throw Error(s(171))}if(e.tag===1){var n=e.type;if(pt(n))return qs(e,n,t)}return t}function bc(e,t,n,r,i,a,c,h,v){return e=bo(n,r,!0,e,i,a,c,h,v),e.context=yc(null),n=e.current,r=ct(),i=En(n),a=nn(r,i),a.callback=t??null,Sn(n,a,i),e.current.lanes=i,Ir(e,i,r),gt(e,r),e}function Sl(e,t,n,r){var i=t.current,a=ct(),c=En(i);return n=yc(n),t.context===null?t.context=n:t.pendingContext=n,t=nn(a,c),t.payload={element:e},r=r===void 0?null:r,r!==null&&(t.callback=r),e=Sn(i,t,c),e!==null&&(It(e,i,c,a),el(e,i,c)),c}function jl(e){if(e=e.current,!e.child)return null;switch(e.child.tag){case 5:return e.child.stateNode;default:return e.child.stateNode}}function wc(e,t){if(e=e.memoizedState,e!==null&&e.dehydrated!==null){var n=e.retryLane;e.retryLane=n!==0&&n<t?n:t}}function wo(e,t){wc(e,t),(e=e.alternate)&&wc(e,t)}function up(){return null}var kc=typeof reportError=="function"?reportError:function(e){console.error(e)};function ko(e){this._internalRoot=e}Cl.prototype.render=ko.prototype.render=function(e){var t=this._internalRoot;if(t===null)throw Error(s(409));Sl(e,t,null,null)},Cl.prototype.unmount=ko.prototype.unmount=function(){var e=this._internalRoot;if(e!==null){this._internalRoot=null;var t=e.containerInfo;Gn(function(){Sl(null,e,null,null)}),t[Gt]=null}};function Cl(e){this._internalRoot=e}Cl.prototype.unstable_scheduleHydration=function(e){if(e){var t=ls();e={blockedOn:null,target:e,priority:t};for(var n=0;n<hn.length&&t!==0&&t<hn[n].priority;n++);hn.splice(n,0,e),n===0&&ss(e)}};function So(e){return!(!e||e.nodeType!==1&&e.nodeType!==9&&e.nodeType!==11)}function Nl(e){return!(!e||e.nodeType!==1&&e.nodeType!==9&&e.nodeType!==11&&(e.nodeType!==8||e.nodeValue!==" react-mount-point-unstable "))}function Sc(){}function cp(e,t,n,r,i){if(i){if(typeof r=="function"){var a=r;r=function(){var P=jl(c);a.call(P)}}var c=bc(t,r,e,0,null,!1,!1,"",Sc);return e._reactRootContainer=c,e[Gt]=c.current,Gr(e.nodeType===8?e.parentNode:e),Gn(),c}for(;i=e.lastChild;)e.removeChild(i);if(typeof r=="function"){var h=r;r=function(){var P=jl(v);h.call(P)}}var v=bo(e,0,!1,null,null,!1,!1,"",Sc);return e._reactRootContainer=v,e[Gt]=v.current,Gr(e.nodeType===8?e.parentNode:e),Gn(function(){Sl(t,v,n,r)}),v}function El(e,t,n,r,i){var a=n._reactRootContainer;if(a){var c=a;if(typeof i=="function"){var h=i;i=function(){var v=jl(c);h.call(v)}}Sl(t,c,e,i)}else c=cp(n,t,e,i,r);return jl(c)}rs=function(e){switch(e.tag){case 3:var t=e.stateNode;if(t.current.memoizedState.isDehydrated){var n=Ar(t.pendingLanes);n!==0&&(Ql(t,n|1),gt(t,Be()),(ke&6)===0&&(Nr=Be()+500,wn()))}break;case 13:Gn(function(){var r=tn(e,1);if(r!==null){var i=ct();It(r,e,1,i)}}),wo(e,1)}},ql=function(e){if(e.tag===13){var t=tn(e,134217728);if(t!==null){var n=ct();It(t,e,134217728,n)}wo(e,134217728)}},is=function(e){if(e.tag===13){var t=En(e),n=tn(e,t);if(n!==null){var r=ct();It(n,e,t,r)}wo(e,t)}},ls=function(){return Ne},as=function(e,t){var n=Ne;try{return Ne=e,t()}finally{Ne=n}},He=function(e,t,n){switch(t){case"input":if(oe(e,n),t=n.name,n.type==="radio"&&t!=null){for(n=e;n.parentNode;)n=n.parentNode;for(n=n.querySelectorAll("input[name="+JSON.stringify(""+t)+'][type="radio"]'),t=0;t<n.length;t++){var r=n[t];if(r!==e&&r.form===e.form){var i=Vi(r);if(!i)throw Error(s(90));Lr(r),oe(r,i)}}}break;case"textarea":sn(e,n);break;case"select":t=n.value,t!=null&&De(e,!!n.multiple,t,!1)}},Oe=mo,Ke=Gn;var dp={usingClientEntryPoint:!1,Events:[ei,pr,Vi,jt,cn,mo]},mi={findFiberByHostInstance:Wn,bundleType:0,version:"18.3.1",rendererPackageName:"react-dom"},fp={bundleType:mi.bundleType,version:mi.version,rendererPackageName:mi.rendererPackageName,rendererConfig:mi.rendererConfig,overrideHookState:null,overrideHookStateDeletePath:null,overrideHookStateRenamePath:null,overrideProps:null,overridePropsDeletePath:null,overridePropsRenamePath:null,setErrorHandler:null,setSuspenseHandler:null,scheduleUpdate:null,currentDispatcherRef:T.ReactCurrentDispatcher,findHostInstanceByFiber:function(e){return e=Yo(e),e===null?null:e.stateNode},findFiberByHostInstance:mi.findFiberByHostInstance||up,findHostInstancesForRefresh:null,scheduleRefresh:null,scheduleRoot:null,setRefreshHandler:null,getCurrentFiber:null,reconcilerVersion:"18.3.1-next-f1338f8080-20240426"};if(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__<"u"){var Fl=__REACT_DEVTOOLS_GLOBAL_HOOK__;if(!Fl.isDisabled&&Fl.supportsFiber)try{Ci=Fl.inject(fp),Bt=Fl}catch{}}return xt.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED=dp,xt.createPortal=function(e,t){var n=2<arguments.length&&arguments[2]!==void 0?arguments[2]:null;if(!So(t))throw Error(s(200));return sp(e,t,null,n)},xt.createRoot=function(e,t){if(!So(e))throw Error(s(299));var n=!1,r="",i=kc;return t!=null&&(t.unstable_strictMode===!0&&(n=!0),t.identifierPrefix!==void 0&&(r=t.identifierPrefix),t.onRecoverableError!==void 0&&(i=t.onRecoverableError)),t=bo(e,1,!1,null,null,n,!1,r,i),e[Gt]=t.current,Gr(e.nodeType===8?e.parentNode:e),new ko(t)},xt.findDOMNode=function(e){if(e==null)return null;if(e.nodeType===1)return e;var t=e._reactInternals;if(t===void 0)throw typeof e.render=="function"?Error(s(188)):(e=Object.keys(e).join(","),Error(s(268,e)));return e=Yo(t),e=e===null?null:e.stateNode,e},xt.flushSync=function(e){return Gn(e)},xt.hydrate=function(e,t,n){if(!Nl(t))throw Error(s(200));return El(null,e,t,!0,n)},xt.hydrateRoot=function(e,t,n){if(!So(e))throw Error(s(405));var r=n!=null&&n.hydratedSources||null,i=!1,a="",c=kc;if(n!=null&&(n.unstable_strictMode===!0&&(i=!0),n.identifierPrefix!==void 0&&(a=n.identifierPrefix),n.onRecoverableError!==void 0&&(c=n.onRecoverableError)),t=bc(t,null,e,1,n??null,i,!1,a,c),e[Gt]=t.current,Gr(e),r)for(e=0;e<r.length;e++)n=r[e],i=n._getVersion,i=i(n._source),t.mutableSourceEagerHydrationData==null?t.mutableSourceEagerHydrationData=[n,i]:t.mutableSourceEagerHydrationData.push(n,i);return new Cl(t)},xt.render=function(e,t,n){if(!Nl(t))throw Error(s(200));return El(null,e,t,!1,n)},xt.unmountComponentAtNode=function(e){if(!Nl(e))throw Error(s(40));return e._reactRootContainer?(Gn(function(){El(null,null,e,!1,function(){e._reactRootContainer=null,e[Gt]=null})}),!0):!1},xt.unstable_batchedUpdates=mo,xt.unstable_renderSubtreeIntoContainer=function(e,t,n,r){if(!Nl(n))throw Error(s(200));if(e==null||e._reactInternals===void 0)throw Error(s(38));return El(e,t,n,!1,r)},xt.version="18.3.1-next-f1338f8080-20240426",xt}var zc;function nd(){if(zc)return No.exports;zc=1;function o(){if(!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__>"u"||typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE!="function"))try{__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(o)}catch(u){console.error(u)}}return o(),No.exports=kp(),No.exports}var Lc;function Sp(){if(Lc)return Pl;Lc=1;var o=nd();return Pl.createRoot=o.createRoot,Pl.hydrateRoot=o.hydrateRoot,Pl}var jp=Sp();nd();/**
 * @remix-run/router v1.23.4
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */function vi(){return vi=Object.assign?Object.assign.bind():function(o){for(var u=1;u<arguments.length;u++){var s=arguments[u];for(var d in s)({}).hasOwnProperty.call(s,d)&&(o[d]=s[d])}return o},vi.apply(null,arguments)}var Ln;(function(o){o.Pop="POP",o.Push="PUSH",o.Replace="REPLACE"})(Ln||(Ln={}));const Mc="popstate";function Cp(o){o===void 0&&(o={});function u(f,p){let{pathname:m="/",search:y="",hash:w=""}=nr(f.location.hash.substr(1));return!m.startsWith("/")&&!m.startsWith(".")&&(m="/"+m),To("",{pathname:m,search:y,hash:w},p.state&&p.state.usr||null,p.state&&p.state.key||"default")}function s(f,p){let m=f.document.querySelector("base"),y="";if(m&&m.getAttribute("href")){let w=f.location.href,E=w.indexOf("#");y=E===-1?w:w.slice(0,E)}return y+"#"+(typeof p=="string"?p:Ol(p))}function d(f,p){Bo(f.pathname.charAt(0)==="/","relative pathnames are not supported in hash history.push("+JSON.stringify(p)+")")}return Ep(u,s,d,o)}function We(o,u){if(o===!1||o===null||typeof o>"u")throw new Error(u)}function Bo(o,u){if(!o){typeof console<"u"&&console.warn(u);try{throw new Error(u)}catch{}}}function Np(){return Math.random().toString(36).substr(2,8)}function Tc(o,u){return{usr:o.state,key:o.key,idx:u}}function To(o,u,s,d){return s===void 0&&(s=null),vi({pathname:typeof o=="string"?o:o.pathname,search:"",hash:""},typeof u=="string"?nr(u):u,{state:s,key:u&&u.key||d||Np()})}function Ol(o){let{pathname:u="/",search:s="",hash:d=""}=o;return s&&s!=="?"&&(u+=s.charAt(0)==="?"?s:"?"+s),d&&d!=="#"&&(u+=d.charAt(0)==="#"?d:"#"+d),u}function nr(o){let u={};if(o){let s=o.indexOf("#");s>=0&&(u.hash=o.substr(s),o=o.substr(0,s));let d=o.indexOf("?");d>=0&&(u.search=o.substr(d),o=o.substr(0,d)),o&&(u.pathname=o)}return u}function Ep(o,u,s,d){d===void 0&&(d={});let{window:f=document.defaultView,v5Compat:p=!1}=d,m=f.history,y=Ln.Pop,w=null,E=g();E==null&&(E=0,m.replaceState(vi({},m.state,{idx:E}),""));function g(){return(m.state||{idx:null}).idx}function b(){y=Ln.Pop;let z=g(),B=z==null?null:z-E;E=z,w&&w({action:y,location:C.location,delta:B})}function N(z,B){y=Ln.Push;let H=To(C.location,z,B);s&&s(H,z),E=g()+1;let R=Tc(H,E),T=C.createHref(H);try{m.pushState(R,"",T)}catch(q){if(q instanceof DOMException&&q.name==="DataCloneError")throw q;f.location.assign(T)}p&&w&&w({action:y,location:C.location,delta:1})}function M(z,B){y=Ln.Replace;let H=To(C.location,z,B);s&&s(H,z),E=g();let R=Tc(H,E),T=C.createHref(H);m.replaceState(R,"",T),p&&w&&w({action:y,location:C.location,delta:0})}function D(z){let B=f.location.origin!=="null"?f.location.origin:f.location.href,H=typeof z=="string"?z:Ol(z);return H=H.replace(/ $/,"%20"),We(B,"No window.location.(origin|href) available to create URL for href: "+H),new URL(H,B)}let C={get action(){return y},get location(){return o(f,m)},listen(z){if(w)throw new Error("A history only accepts one active listener");return f.addEventListener(Mc,b),w=z,()=>{f.removeEventListener(Mc,b),w=null}},createHref(z){return u(f,z)},createURL:D,encodeLocation(z){let B=D(z);return{pathname:B.pathname,search:B.search,hash:B.hash}},push:N,replace:M,go(z){return m.go(z)}};return C}var _c;(function(o){o.data="data",o.deferred="deferred",o.redirect="redirect",o.error="error"})(_c||(_c={}));function Fp(o,u,s){return s===void 0&&(s="/"),Pp(o,u,s)}function Pp(o,u,s,d){let f=typeof u=="string"?nr(u):u,p=Uo(f.pathname||"/",s);if(p==null)return null;let m=rd(o);Rp(m);let y=null,w=Up(p);for(let E=0;y==null&&E<m.length;++E)y=Dp(m[E],w);return y}function rd(o,u,s,d){u===void 0&&(u=[]),s===void 0&&(s=[]),d===void 0&&(d="");let f=(p,m,y)=>{let w={relativePath:y===void 0?p.path||"":y,caseSensitive:p.caseSensitive===!0,childrenIndex:m,route:p};w.relativePath.startsWith("/")&&(We(w.relativePath.startsWith(d),'Absolute route path "'+w.relativePath+'" nested under path '+('"'+d+'" is not valid. An absolute child route path ')+"must start with the combined path of all its parent routes."),w.relativePath=w.relativePath.slice(d.length));let E=Mn([d,w.relativePath]),g=s.concat(w);p.children&&p.children.length>0&&(We(p.index!==!0,"Index routes must not have child routes. Please remove "+('all child routes from route path "'+E+'".')),rd(p.children,u,g,E)),!(p.path==null&&!p.index)&&u.push({path:E,score:Ip(E,p.index),routesMeta:g})};return o.forEach((p,m)=>{var y;if(p.path===""||!((y=p.path)!=null&&y.includes("?")))f(p,m);else for(let w of id(p.path))f(p,m,w)}),u}function id(o){let u=o.split("/");if(u.length===0)return[];let[s,...d]=u,f=s.endsWith("?"),p=s.replace(/\?$/,"");if(d.length===0)return f?[p,""]:[p];let m=id(d.join("/")),y=[];return y.push(...m.map(w=>w===""?p:[p,w].join("/"))),f&&y.push(...m),y.map(w=>o.startsWith("/")&&w===""?"/":w)}function Rp(o){o.sort((u,s)=>u.score!==s.score?s.score-u.score:$p(u.routesMeta.map(d=>d.childrenIndex),s.routesMeta.map(d=>d.childrenIndex)))}const zp=/^:[\w-]+$/,Lp=3,Mp=2,Tp=1,_p=10,Ap=-2,Ac=o=>o==="*";function Ip(o,u){let s=o.split("/"),d=s.length;return s.some(Ac)&&(d+=Ap),u&&(d+=Mp),s.filter(f=>!Ac(f)).reduce((f,p)=>f+(zp.test(p)?Lp:p===""?Tp:_p),d)}function $p(o,u){return o.length===u.length&&o.slice(0,-1).every((d,f)=>d===u[f])?o[o.length-1]-u[u.length-1]:0}function Dp(o,u,s){let{routesMeta:d}=o,f={},p="/",m=[];for(let y=0;y<d.length;++y){let w=d[y],E=y===d.length-1,g=p==="/"?u:u.slice(p.length)||"/",b=Op({path:w.relativePath,caseSensitive:w.caseSensitive,end:E},g),N=w.route;if(!b)return null;Object.assign(f,b.params),m.push({params:f,pathname:Mn([p,b.pathname]),pathnameBase:Hp(Mn([p,b.pathnameBase])),route:N}),b.pathnameBase!=="/"&&(p=Mn([p,b.pathnameBase]))}return m}function Op(o,u){typeof o=="string"&&(o={path:o,caseSensitive:!1,end:!0});let[s,d]=Bp(o.path,o.caseSensitive,o.end),f=u.match(s);if(!f)return null;let p=f[0],m=p.replace(/(.)\/+$/,"$1"),y=f.slice(1);return{params:d.reduce((E,g,b)=>{let{paramName:N,isOptional:M}=g;if(N==="*"){let C=y[b]||"";m=p.slice(0,p.length-C.length).replace(/(.)\/+$/,"$1")}const D=y[b];return M&&!D?E[N]=void 0:E[N]=(D||"").replace(/%2F/g,"/"),E},{}),pathname:p,pathnameBase:m,pattern:o}}function Bp(o,u,s){u===void 0&&(u=!1),s===void 0&&(s=!0),Bo(o==="*"||!o.endsWith("*")||o.endsWith("/*"),'Route path "'+o+'" will be treated as if it were '+('"'+o.replace(/\*$/,"/*")+'" because the `*` character must ')+"always follow a `/` in the pattern. To get rid of this warning, "+('please change the route path to "'+o.replace(/\*$/,"/*")+'".'));let d=[],f="^"+o.replace(/\/*\*?$/,"").replace(/^\/*/,"/").replace(/[\\.*+^${}|()[\]]/g,"\\$&").replace(/\/:([\w-]+)(\?)?/g,(m,y,w)=>(d.push({paramName:y,isOptional:w!=null}),w?"/?([^\\/]+)?":"/([^\\/]+)"));return o.endsWith("*")?(d.push({paramName:"*"}),f+=o==="*"||o==="/*"?"(.*)$":"(?:\\/(.+)|\\/*)$"):s?f+="\\/*$":o!==""&&o!=="/"&&(f+="(?:(?=\\/|$))"),[new RegExp(f,u?void 0:"i"),d]}function Up(o){try{return o.split("/").map(u=>decodeURIComponent(u).replace(/\//g,"%2F")).join("/")}catch(u){return Bo(!1,'The URL path "'+o+'" could not be decoded because it is is a malformed URL segment. This is probably due to a bad percent '+("encoding ("+u+").")),o}}function Uo(o,u){if(u==="/")return o;if(!o.toLowerCase().startsWith(u.toLowerCase()))return null;let s=u.endsWith("/")?u.length-1:u.length,d=o.charAt(s);return d&&d!=="/"?null:o.slice(s)||"/"}function Wp(o,u){u===void 0&&(u="/");let{pathname:s,search:d="",hash:f=""}=typeof o=="string"?nr(o):o,p;return s?(s=ld(s),s.startsWith("/")?p=Ic(s.substring(1),"/"):p=Ic(s,u)):p=u,{pathname:p,search:Qp(d),hash:qp(f)}}function Ic(o,u){let s=u.replace(/\/+$/,"").split("/");return o.split("/").forEach(f=>{f===".."?s.length>1&&s.pop():f!=="."&&s.push(f)}),s.length>1?s.join("/"):"/"}function Po(o,u,s,d){return"Cannot include a '"+o+"' character in a manually specified "+("`to."+u+"` field ["+JSON.stringify(d)+"].  Please separate it out to the ")+("`to."+s+"` field. Alternatively you may provide the full path as ")+'a string in <Link to="..."> and the router will parse it for you.'}function Vp(o){return o.filter((u,s)=>s===0||u.route.path&&u.route.path.length>0)}function Wo(o,u){let s=Vp(o);return u?s.map((d,f)=>f===s.length-1?d.pathname:d.pathnameBase):s.map(d=>d.pathnameBase)}function Vo(o,u,s,d){d===void 0&&(d=!1);let f;typeof o=="string"?f=nr(o):(f=vi({},o),We(!f.pathname||!f.pathname.includes("?"),Po("?","pathname","search",f)),We(!f.pathname||!f.pathname.includes("#"),Po("#","pathname","hash",f)),We(!f.search||!f.search.includes("#"),Po("#","search","hash",f)));let p=o===""||f.pathname==="",m=p?"/":f.pathname,y;if(m==null)y=s;else{let b=u.length-1;if(!d&&m.startsWith("..")){let N=m.split("/");for(;N[0]==="..";)N.shift(),b-=1;f.pathname=N.join("/")}y=b>=0?u[b]:"/"}let w=Wp(f,y),E=m&&m!=="/"&&m.endsWith("/"),g=(p||m===".")&&s.endsWith("/");return!w.pathname.endsWith("/")&&(E||g)&&(w.pathname+="/"),w}const ld=o=>o.replace(/\/\/+/g,"/"),Mn=o=>ld(o.join("/")),Hp=o=>o.replace(/\/+$/,"").replace(/^\/*/,"/"),Qp=o=>!o||o==="?"?"":o.startsWith("?")?o:"?"+o,qp=o=>!o||o==="#"?"":o.startsWith("#")?o:"#"+o;function Xp(o){return o!=null&&typeof o.status=="number"&&typeof o.statusText=="string"&&typeof o.internal=="boolean"&&"data"in o}const ad=["post","put","patch","delete"];new Set(ad);const Yp=["get",...ad];new Set(Yp);/**
 * React Router v6.30.6
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */function yi(){return yi=Object.assign?Object.assign.bind():function(o){for(var u=1;u<arguments.length;u++){var s=arguments[u];for(var d in s)({}).hasOwnProperty.call(s,d)&&(o[d]=s[d])}return o},yi.apply(null,arguments)}const Ho=x.createContext(null),Kp=x.createContext(null),_n=x.createContext(null),Bl=x.createContext(null),on=x.createContext({outlet:null,matches:[],isDataRoute:!1}),od=x.createContext(null);function Gp(o,u){let{relative:s}=u===void 0?{}:u;zr()||We(!1);let{basename:d,navigator:f}=x.useContext(_n),{hash:p,pathname:m,search:y}=cd(o,{relative:s}),w=m;return d!=="/"&&(w=m==="/"?d:Mn([d,m])),f.createHref({pathname:w,search:y,hash:p})}function zr(){return x.useContext(Bl)!=null}function An(){return zr()||We(!1),x.useContext(Bl).location}function sd(o){x.useContext(_n).static||x.useLayoutEffect(o)}function Qt(){let{isDataRoute:o}=x.useContext(on);return o?cm():Jp()}function Jp(){zr()||We(!1);let o=x.useContext(Ho),{basename:u,future:s,navigator:d}=x.useContext(_n),{matches:f}=x.useContext(on),{pathname:p}=An(),m=JSON.stringify(Wo(f,s.v7_relativeSplatPath)),y=x.useRef(!1);return sd(()=>{y.current=!0}),x.useCallback(function(E,g){if(g===void 0&&(g={}),!y.current)return;if(typeof E=="number"){d.go(E);return}let b=Vo(E,JSON.parse(m),p,g.relative==="path");o==null&&u!=="/"&&(b.pathname=b.pathname==="/"?u:Mn([u,b.pathname])),(g.replace?d.replace:d.push)(b,g.state,g)},[u,d,m,p,o])}function ud(){let{matches:o}=x.useContext(on),u=o[o.length-1];return u?u.params:{}}function cd(o,u){let{relative:s}=u===void 0?{}:u,{future:d}=x.useContext(_n),{matches:f}=x.useContext(on),{pathname:p}=An(),m=JSON.stringify(Wo(f,d.v7_relativeSplatPath));return x.useMemo(()=>Vo(o,JSON.parse(m),p,s==="path"),[o,m,p,s])}function Zp(o,u){return em(o,u)}function em(o,u,s,d){zr()||We(!1);let{navigator:f}=x.useContext(_n),{matches:p}=x.useContext(on),m=p[p.length-1],y=m?m.params:{};m&&m.pathname;let w=m?m.pathnameBase:"/";m&&m.route;let E=An(),g;if(u){var b;let z=typeof u=="string"?nr(u):u;w==="/"||(b=z.pathname)!=null&&b.startsWith(w)||We(!1),g=z}else g=E;let N=g.pathname||"/",M=N;if(w!=="/"){let z=w.replace(/^\//,"").split("/");M="/"+N.replace(/^\//,"").split("/").slice(z.length).join("/")}let D=Fp(o,{pathname:M}),C=lm(D&&D.map(z=>Object.assign({},z,{params:Object.assign({},y,z.params),pathname:Mn([w,f.encodeLocation?f.encodeLocation(z.pathname).pathname:z.pathname]),pathnameBase:z.pathnameBase==="/"?w:Mn([w,f.encodeLocation?f.encodeLocation(z.pathnameBase).pathname:z.pathnameBase])})),p,s,d);return u&&C?x.createElement(Bl.Provider,{value:{location:yi({pathname:"/",search:"",hash:"",state:null,key:"default"},g),navigationType:Ln.Pop}},C):C}function tm(){let o=um(),u=Xp(o)?o.status+" "+o.statusText:o instanceof Error?o.message:JSON.stringify(o),s=o instanceof Error?o.stack:null,f={padding:"0.5rem",backgroundColor:"rgba(200,200,200, 0.5)"};return x.createElement(x.Fragment,null,x.createElement("h2",null,"Unexpected Application Error!"),x.createElement("h3",{style:{fontStyle:"italic"}},u),s?x.createElement("pre",{style:f},s):null,null)}const nm=x.createElement(tm,null);class rm extends x.Component{constructor(u){super(u),this.state={location:u.location,revalidation:u.revalidation,error:u.error}}static getDerivedStateFromError(u){return{error:u}}static getDerivedStateFromProps(u,s){return s.location!==u.location||s.revalidation!=="idle"&&u.revalidation==="idle"?{error:u.error,location:u.location,revalidation:u.revalidation}:{error:u.error!==void 0?u.error:s.error,location:s.location,revalidation:u.revalidation||s.revalidation}}componentDidCatch(u,s){console.error("React Router caught the following error during render",u,s)}render(){return this.state.error!==void 0?x.createElement(on.Provider,{value:this.props.routeContext},x.createElement(od.Provider,{value:this.state.error,children:this.props.component})):this.props.children}}function im(o){let{routeContext:u,match:s,children:d}=o,f=x.useContext(Ho);return f&&f.static&&f.staticContext&&(s.route.errorElement||s.route.ErrorBoundary)&&(f.staticContext._deepestRenderedBoundaryId=s.route.id),x.createElement(on.Provider,{value:u},d)}function lm(o,u,s,d){var f;if(u===void 0&&(u=[]),s===void 0&&(s=null),d===void 0&&(d=null),o==null){var p;if(!s)return null;if(s.errors)o=s.matches;else if((p=d)!=null&&p.v7_partialHydration&&u.length===0&&!s.initialized&&s.matches.length>0)o=s.matches;else return null}let m=o,y=(f=s)==null?void 0:f.errors;if(y!=null){let g=m.findIndex(b=>b.route.id&&(y==null?void 0:y[b.route.id])!==void 0);g>=0||We(!1),m=m.slice(0,Math.min(m.length,g+1))}let w=!1,E=-1;if(s&&d&&d.v7_partialHydration)for(let g=0;g<m.length;g++){let b=m[g];if((b.route.HydrateFallback||b.route.hydrateFallbackElement)&&(E=g),b.route.id){let{loaderData:N,errors:M}=s,D=b.route.loader&&N[b.route.id]===void 0&&(!M||M[b.route.id]===void 0);if(b.route.lazy||D){w=!0,E>=0?m=m.slice(0,E+1):m=[m[0]];break}}}return m.reduceRight((g,b,N)=>{let M,D=!1,C=null,z=null;s&&(M=y&&b.route.id?y[b.route.id]:void 0,C=b.route.errorElement||nm,w&&(E<0&&N===0?(dm("route-fallback"),D=!0,z=null):E===N&&(D=!0,z=b.route.hydrateFallbackElement||null)));let B=u.concat(m.slice(0,N+1)),H=()=>{let R;return M?R=C:D?R=z:b.route.Component?R=x.createElement(b.route.Component,null):b.route.element?R=b.route.element:R=g,x.createElement(im,{match:b,routeContext:{outlet:g,matches:B,isDataRoute:s!=null},children:R})};return s&&(b.route.ErrorBoundary||b.route.errorElement||N===0)?x.createElement(rm,{location:s.location,revalidation:s.revalidation,component:C,error:M,children:H(),routeContext:{outlet:null,matches:B,isDataRoute:!0}}):H()},null)}var dd=(function(o){return o.UseBlocker="useBlocker",o.UseRevalidator="useRevalidator",o.UseNavigateStable="useNavigate",o})(dd||{}),fd=(function(o){return o.UseBlocker="useBlocker",o.UseLoaderData="useLoaderData",o.UseActionData="useActionData",o.UseRouteError="useRouteError",o.UseNavigation="useNavigation",o.UseRouteLoaderData="useRouteLoaderData",o.UseMatches="useMatches",o.UseRevalidator="useRevalidator",o.UseNavigateStable="useNavigate",o.UseRouteId="useRouteId",o})(fd||{});function am(o){let u=x.useContext(Ho);return u||We(!1),u}function om(o){let u=x.useContext(Kp);return u||We(!1),u}function sm(o){let u=x.useContext(on);return u||We(!1),u}function pd(o){let u=sm(),s=u.matches[u.matches.length-1];return s.route.id||We(!1),s.route.id}function um(){var o;let u=x.useContext(od),s=om(),d=pd();return u!==void 0?u:(o=s.errors)==null?void 0:o[d]}function cm(){let{router:o}=am(dd.UseNavigateStable),u=pd(fd.UseNavigateStable),s=x.useRef(!1);return sd(()=>{s.current=!0}),x.useCallback(function(f,p){p===void 0&&(p={}),s.current&&(typeof f=="number"?o.navigate(f):o.navigate(f,yi({fromRouteId:u},p)))},[o,u])}const $c={};function dm(o,u,s){$c[o]||($c[o]=!0)}function fm(o,u){o==null||o.v7_startTransition,o==null||o.v7_relativeSplatPath}function pm(o){let{to:u,replace:s,state:d,relative:f}=o;zr()||We(!1);let{future:p,static:m}=x.useContext(_n),{matches:y}=x.useContext(on),{pathname:w}=An(),E=Qt(),g=Vo(u,Wo(y,p.v7_relativeSplatPath),w,f==="path"),b=JSON.stringify(g);return x.useEffect(()=>E(JSON.parse(b),{replace:s,state:d,relative:f}),[E,b,f,s,d]),null}function tr(o){We(!1)}function mm(o){let{basename:u="/",children:s=null,location:d,navigationType:f=Ln.Pop,navigator:p,static:m=!1,future:y}=o;zr()&&We(!1);let w=u.replace(/^\/*/,"/"),E=x.useMemo(()=>({basename:w,navigator:p,static:m,future:yi({v7_relativeSplatPath:!1},y)}),[w,y,p,m]);typeof d=="string"&&(d=nr(d));let{pathname:g="/",search:b="",hash:N="",state:M=null,key:D="default"}=d,C=x.useMemo(()=>{let z=Uo(g,w);return z==null?null:{location:{pathname:z,search:b,hash:N,state:M,key:D},navigationType:f}},[w,g,b,N,M,D,f]);return C==null?null:x.createElement(_n.Provider,{value:E},x.createElement(Bl.Provider,{children:s,value:C}))}function hm(o){let{children:u,location:s}=o;return Zp(_o(u),s)}new Promise(()=>{});function _o(o,u){u===void 0&&(u=[]);let s=[];return x.Children.forEach(o,(d,f)=>{if(!x.isValidElement(d))return;let p=[...u,f];if(d.type===x.Fragment){s.push.apply(s,_o(d.props.children,p));return}d.type!==tr&&We(!1),!d.props.index||!d.props.children||We(!1);let m={id:d.props.id||p.join("-"),caseSensitive:d.props.caseSensitive,element:d.props.element,Component:d.props.Component,index:d.props.index,path:d.props.path,loader:d.props.loader,action:d.props.action,errorElement:d.props.errorElement,ErrorBoundary:d.props.ErrorBoundary,hasErrorBoundary:d.props.ErrorBoundary!=null||d.props.errorElement!=null,shouldRevalidate:d.props.shouldRevalidate,handle:d.props.handle,lazy:d.props.lazy};d.props.children&&(m.children=_o(d.props.children,p)),s.push(m)}),s}/**
 * React Router DOM v6.30.6
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */function Ao(){return Ao=Object.assign?Object.assign.bind():function(o){for(var u=1;u<arguments.length;u++){var s=arguments[u];for(var d in s)({}).hasOwnProperty.call(s,d)&&(o[d]=s[d])}return o},Ao.apply(null,arguments)}function gm(o,u){if(o==null)return{};var s={};for(var d in o)if({}.hasOwnProperty.call(o,d)){if(u.indexOf(d)!==-1)continue;s[d]=o[d]}return s}function xm(o){return!!(o.metaKey||o.altKey||o.ctrlKey||o.shiftKey)}function vm(o,u){return o.button===0&&(!u||u==="_self")&&!xm(o)}function Io(o){return o===void 0&&(o=""),new URLSearchParams(typeof o=="string"||Array.isArray(o)||o instanceof URLSearchParams?o:Object.keys(o).reduce((u,s)=>{let d=o[s];return u.concat(Array.isArray(d)?d.map(f=>[s,f]):[[s,d]])},[]))}function ym(o,u){let s=Io(o);return u&&u.forEach((d,f)=>{s.has(f)||u.getAll(f).forEach(p=>{s.append(f,p)})}),s}const bm=["onClick","relative","reloadDocument","replace","state","target","to","preventScrollReset","viewTransition"],wm="6";try{window.__reactRouterVersion=wm}catch{}const km="startTransition",Dc=yp[km];function Sm(o){let{basename:u,children:s,future:d,window:f}=o,p=x.useRef();p.current==null&&(p.current=Cp({window:f,v5Compat:!0}));let m=p.current,[y,w]=x.useState({action:m.action,location:m.location}),{v7_startTransition:E}=d||{},g=x.useCallback(b=>{E&&Dc?Dc(()=>w(b)):w(b)},[w,E]);return x.useLayoutEffect(()=>m.listen(g),[m,g]),x.useEffect(()=>fm(d),[d]),x.createElement(mm,{basename:u,children:s,location:y.location,navigationType:y.action,navigator:m,future:d})}const jm=typeof window<"u"&&typeof window.document<"u"&&typeof window.document.createElement<"u",Cm=/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i,Nm=x.forwardRef(function(u,s){let{onClick:d,relative:f,reloadDocument:p,replace:m,state:y,target:w,to:E,preventScrollReset:g,viewTransition:b}=u,N=gm(u,bm),{basename:M}=x.useContext(_n),D,C=!1;if(typeof E=="string"&&Cm.test(E)&&(D=E,jm))try{let R=new URL(window.location.href),T=E.startsWith("//")?new URL(R.protocol+E):new URL(E),q=Uo(T.pathname,M);T.origin===R.origin&&q!=null?E=q+T.search+T.hash:C=!0}catch{}let z=Gp(E,{relative:f}),B=Em(E,{replace:m,state:y,target:w,preventScrollReset:g,relative:f,viewTransition:b});function H(R){d&&d(R),R.defaultPrevented||B(R)}return x.createElement("a",Ao({},N,{href:D||z,onClick:C||p?d:H,ref:s,target:w}))});var Oc;(function(o){o.UseScrollRestoration="useScrollRestoration",o.UseSubmit="useSubmit",o.UseSubmitFetcher="useSubmitFetcher",o.UseFetcher="useFetcher",o.useViewTransitionState="useViewTransitionState"})(Oc||(Oc={}));var Bc;(function(o){o.UseFetcher="useFetcher",o.UseFetchers="useFetchers",o.UseScrollRestoration="useScrollRestoration"})(Bc||(Bc={}));function Em(o,u){let{target:s,replace:d,state:f,preventScrollReset:p,relative:m,viewTransition:y}=u===void 0?{}:u,w=Qt(),E=An(),g=cd(o,{relative:m});return x.useCallback(b=>{if(vm(b,s)){b.preventDefault();let N=d!==void 0?d:Ol(E)===Ol(g);w(o,{replace:N,state:f,preventScrollReset:p,relative:m,viewTransition:y})}},[E,w,g,d,f,s,o,p,m,y])}function Fm(o){let u=x.useRef(Io(o)),s=x.useRef(!1),d=An(),f=x.useMemo(()=>ym(d.search,s.current?null:u.current),[d.search]),p=Qt(),m=x.useCallback((y,w)=>{const E=Io(typeof y=="function"?y(f):y);s.current=!0,p("?"+E,w)},[p,f]);return[f,m]}const zn=26,Uc=[{text:"def",kind:"code"},{text:"</>",kind:"code"},{text:"px",kind:"ux"},{text:"{ }",kind:"code"},{text:"+XP",kind:"xp"},{text:"SQL",kind:"code"},{text:"4.5:1",kind:"ux"},{text:"git",kind:"code"},{text:"=>",kind:"code"},{text:"AA",kind:"ux"},{text:"QR",kind:"xp"},{text:"Hooks",kind:"code"}],Wc=["{ }","</>","def","AA","✓","QR","SQL","px"],Rl=["#FFE45C","#6C86FF","#F472B6","#8FE3BE"],Vc=["radial-gradient(circle, rgba(47,75,255,.55) 0%, rgba(255,228,92,.36) 46%, rgba(216,27,122,.22) 68%, transparent 78%)","radial-gradient(circle, rgba(255,228,92,.58) 0%, rgba(216,27,122,.34) 48%, rgba(47,75,255,.24) 68%, transparent 78%)","radial-gradient(circle, rgba(216,27,122,.52) 0%, rgba(72,100,255,.38) 48%, rgba(255,228,92,.22) 68%, transparent 78%)"];function Pm(){const o=x.useRef(null),u=x.useRef(null),s=x.useRef(null),d=x.useRef(null);return x.useEffect(()=>{const f=window.matchMedia?window.matchMedia("(prefers-reduced-motion: reduce)"):null;let p=f?f.matches:!1;const m=o.current,y=u.current,w=s.current,E=d.current;if(!m||!y||p)return;const g=y.getContext("2d");if(!g)return;document.documentElement.classList.add("has-stage-canvas");let b=window.innerWidth,N=window.innerHeight,M=Math.min(2,window.devicePixelRatio||1),D=[],C=[],z=[],B=[],H=[],R=[],T=b*.5,q=N*.5,Y=T,ne=q,ue=T,Ee=q,de=0,Ve=0,re=0,me=0,_=0,V=!1,G=-999,se=-999,U=0,J=0,Q=0,S=0,A=!1;const ce=m.querySelectorAll(".orb");function fe(){if(A||!y||!g)return;b=window.innerWidth,N=window.innerHeight,M=Math.min(2,window.devicePixelRatio||1),y.width=Math.max(1,Math.round(b*M)),y.height=Math.max(1,Math.round(N*M)),g.setTransform(M,0,0,M,0,0),D=[];const pe=Math.ceil(b/zn)+2,oe=Math.ceil(N/zn)+2,ve=b%zn*.5,Ie=N%zn*.5;for(let we=0;we<oe;we++){const De=Ie+we*zn-zn*.5;for(let Ye=0;Ye<pe;Ye++){const qt=ve+Ye*zn-zn*.5,sn=we%2===0&&(Ye+(we>>1))%3===0,Dn=sn?Uc[(Ye*5+we*7)%Uc.length]:null,lr=!sn&&we%4===1&&Ye%4===1;D.push({bx:qt,by:De,dx:0,dy:0,vx:0,vy:0,token:Dn,isAnchor:lr})}}}function ye(pe,oe,ve){if(A||!m)return;const Ie=document.createElement("span");if(Ie.className="backdrop-pulse",Ie.style.background=Vc[ve%Vc.length],Ie.style.transform=`translate3d(${pe}px,${oe}px,0) scale(0.18)`,m.appendChild(Ie),typeof Ie.animate=="function"){const we=Ie.animate([{transform:`translate3d(${pe}px,${oe}px,0) scale(0.18)`,opacity:"0.9"},{transform:`translate3d(${pe}px,${oe}px,0) scale(2.9)`,opacity:"0"}],{duration:780,easing:"cubic-bezier(.22,1,.36,1)"});we.onfinish=we.oncancel=()=>Ie.remove()}else window.setTimeout(()=>Ie.remove(),800)}function be(pe,oe){if(A)return;const ve=U++,Ie=Math.max(460,Math.min(860,Math.hypot(b,N)*.52));C.push({x:pe,y:oe,r:8,maxR:Ie,speed:560,life:1,palette:ve%3}),z.push({x:pe,y:oe,life:1,palette:ve%3});for(let we=0;we<10;we++){const De=we/10*Math.PI*2+(Math.random()-.5)*.35,Ye=70+Math.random()*175;B.push({label:null,x:pe,y:oe,vx:Math.cos(De)*Ye,vy:Math.sin(De)*Ye,r:2.2+Math.random()*4.4,rot:0,vrot:0,life:1,decay:.95+Math.random()*.5,color:Rl[(we+ve)%Rl.length]})}for(let we=0;we<6;we++){const De=-Math.PI*.5+(we-2.5)*.52+(Math.random()-.5)*.25,Ye=95+Math.random()*115,qt=we===0?"+25 XP":Wc[(we+ve*2)%Wc.length];B.push({label:qt,isXp:qt.indexOf("XP")!==-1,x:pe,y:oe,vx:Math.cos(De)*Ye,vy:Math.sin(De)*Ye-28,r:0,rot:(Math.random()-.5)*.16,vrot:(Math.random()-.5)*.45,life:1,decay:.78+Math.random()*.25,color:Rl[(we+ve)%Rl.length]})}_=Math.min(.65,_+.44),V=!0,T=pe,q=oe,me=1,ye(pe,oe,ve),xe()}function xe(){A||p||!Q&&!document.hidden&&(S=performance.now(),Q=window.requestAnimationFrame(Se))}function Se(pe){if(Q=0,A||p||!g)return;const oe=Math.min(.05,Math.max(.004,(pe-S)/1e3));S=pe;const ve=document.documentElement.dataset.theme==="dark";g.clearRect(0,0,b,N);const Ie=1-Math.exp(-8.5*oe),we=1-Math.exp(-16*oe);Y+=(T-Y)*Ie,ne+=(q-ne)*Ie,ue+=(T-ue)*we,Ee+=(q-Ee)*we,re+=(me-re)*(1-Math.exp(-(me>re?12:5.5)*oe)),de*=Math.exp(-9*oe),_*=Math.exp(-4.5*oe);const De=Math.min(.32,de*55e-5),Ye=1+De+_,qt=Math.max(.84,1-De*.38+_*.72);if(w&&(w.style.opacity=re.toFixed(3),w.style.transform=`translate3d(${(Y-220).toFixed(1)}px,${(ne-220).toFixed(1)}px,0) rotate(${Ve.toFixed(2)}rad) scale(${Ye.toFixed(3)},${qt.toFixed(3)})`),E&&(E.style.opacity=(re*.88).toFixed(3),E.style.transform=`translate3d(${(ue-110).toFixed(1)}px,${(Ee-110).toFixed(1)}px,0) scale(${(1+_*.85).toFixed(3)})`),V&&ce.length){const he=Y/Math.max(1,b)-.5,L=ne/Math.max(1,N)-.5;ce.forEach((Ce,Pe)=>{const st=(Pe+1)*16,dt=Ce.style;"translate"in dt?dt.translate=`${(he*st).toFixed(1)}px ${(L*st).toFixed(1)}px`:(Ce.style.marginLeft=`${(he*st).toFixed(1)}px`,Ce.style.marginTop=`${(L*st).toFixed(1)}px`)})}for(let he=H.length-1;he>=0;he--){const L=H[he];if(L.life-=oe*1.45,L.life<=0){H.splice(he,1);continue}const Ce=L.r*(1.28-.35*L.life),Pe=g.createRadialGradient(L.x,L.y,0,L.x,L.y,Ce);ve?(Pe.addColorStop(0,L.warm?`rgba(255,228,92,${(.13*L.life).toFixed(3)})`:`rgba(96,122,255,${(.16*L.life).toFixed(3)})`),Pe.addColorStop(.55,`rgba(216,27,122,${(.06*L.life).toFixed(3)})`)):(Pe.addColorStop(0,L.warm?`rgba(255,214,68,${(.18*L.life).toFixed(3)})`:`rgba(47,75,255,${(.13*L.life).toFixed(3)})`),Pe.addColorStop(.55,`rgba(216,27,122,${(.05*L.life).toFixed(3)})`)),Pe.addColorStop(1,"rgba(0,0,0,0)"),g.fillStyle=Pe,g.beginPath(),g.arc(L.x,L.y,Ce,0,Math.PI*2),g.fill()}for(let he=C.length-1;he>=0;he--){const L=C[he];L.r+=L.speed*oe,L.life=Math.max(0,1-L.r/L.maxR),L.r>=L.maxR&&C.splice(he,1)}for(let he=z.length-1;he>=0;he--){const L=z[he];if(L.life-=oe*1.45,L.life<=0){z.splice(he,1);continue}const Ce=190*(1-L.life*.35);g.save(),g.setLineDash([4,4]),g.lineWidth=1,g.strokeStyle=L.palette===1?ve?`rgba(255,228,92,${(.42*L.life).toFixed(3)})`:`rgba(216,27,122,${(.34*L.life).toFixed(3)})`:ve?`rgba(143,163,255,${(.42*L.life).toFixed(3)})`:`rgba(47,75,255,${(.34*L.life).toFixed(3)})`,g.beginPath(),g.moveTo(L.x-Ce,L.y),g.lineTo(L.x+Ce,L.y),g.moveTo(L.x,L.y-Ce),g.lineTo(L.x,L.y+Ce),g.stroke(),g.setLineDash([]),g.strokeRect(L.x-4,L.y-4,8,8),g.restore()}const sn=b*.5,Dn=N*.5,lr=Math.hypot(sn,Dn)*1.05,On=178,Bn=78,Tr=220,un=Math.exp(-13*oe);let Xt=0;R=[],g.textAlign="center",g.textBaseline="middle";for(let he=0;he<D.length;he++){const L=D[he],Ce=L.bx-sn,Pe=L.by-Dn,st=Math.max(.14,1-Math.hypot(Ce,Pe)/lr);let dt=0,$t=0,He=0,rt=0;if(re>.02){const Oe=L.bx-ue,Ke=L.by-Ee,Dt=Oe*Oe+Ke*Ke;if(Dt<On*On){const Ot=Math.sqrt(Dt)||1,vt=1-Ot/On;He=vt*vt*(3-2*vt)*re;const Kt=He*(7+_*12);dt+=Oe/Ot*Kt,$t+=Ke/Ot*Kt}}for(let Oe=0;Oe<C.length;Oe++){const Ke=C[Oe],Dt=L.bx-Ke.x,Ot=L.by-Ke.y,vt=Math.sqrt(Dt*Dt+Ot*Ot)||1,Kt=Math.abs(vt-Ke.r);if(Kt<Bn){const dn=Math.pow(Math.cos(Kt/Bn*(Math.PI*.5)),2)*Ke.life;rt=Math.max(rt,dn);const wi=dn*15;dt+=Dt/vt*wi,$t+=Ot/vt*wi}}L.vx=(L.vx+(dt-L.dx)*Tr*oe)*un,L.vy=(L.vy+($t-L.dy)*Tr*oe)*un,L.dx+=L.vx*oe,L.dy+=L.vy*oe;const Yt=Math.abs(L.dx)+Math.abs(L.dy)+Math.abs(L.vx)*.02+Math.abs(L.vy)*.02;Yt>Xt&&(Xt=Yt);const St=L.bx+L.dx,jt=L.by+L.dy,cn=Math.max(He,rt);if(L.token&&cn>.24){const Oe=Math.min(.92,(cn-.16)*1.05);L.token.kind==="xp"?g.fillStyle=ve?`rgba(255,228,92,${Oe.toFixed(3)})`:`rgba(180,83,9,${Oe.toFixed(3)})`:L.token.kind==="ux"?g.fillStyle=ve?`rgba(244,114,182,${Oe.toFixed(3)})`:`rgba(216,27,122,${Oe.toFixed(3)})`:g.fillStyle=ve?`rgba(164,182,255,${Oe.toFixed(3)})`:`rgba(47,75,255,${Oe.toFixed(3)})`,g.font='700 10.5px ui-monospace,"Cascadia Mono",Consolas,monospace',g.fillText(L.token.text,St,jt),He>.34&&R.length<36&&R.push({x:St,y:jt,g:He,handle:!0});continue}if(cn>.04){const Oe=1.2+cn*2.25;if(cn>.24){const Ke=Oe*3.6;g.fillStyle=rt>He?ve?`rgba(255,228,92,${(.18*rt).toFixed(3)})`:`rgba(216,27,122,${(.15*rt).toFixed(3)})`:ve?`rgba(116,142,255,${(.18*He).toFixed(3)})`:`rgba(47,75,255,${(.14*He).toFixed(3)})`,g.beginPath(),g.arc(St,jt,Ke,0,Math.PI*2),g.fill()}if(rt>He?g.fillStyle=ve?`rgba(255,228,92,${Math.min(.95,.26+rt*.72).toFixed(3)})`:`rgba(216,27,122,${Math.min(.88,.22+rt*.68).toFixed(3)})`:g.fillStyle=ve?`rgba(164,182,255,${Math.min(.9,.22+He*.68).toFixed(3)})`:`rgba(47,75,255,${Math.min(.82,.2+He*.62).toFixed(3)})`,L.isAnchor){const Ke=Oe+.6;g.fillRect(St-Ke,jt-Ke,Ke*2,Ke*2)}else g.beginPath(),g.arc(St,jt,Oe,0,Math.PI*2),g.fill();He>.3&&R.length<36&&R.push({x:St,y:jt,g:He,handle:L.isAnchor})}else g.fillStyle=ve?`rgba(136,148,200,${(.22*st).toFixed(3)})`:`rgba(72,90,156,${(.18*st).toFixed(3)})`,L.isAnchor?(g.fillRect(St-2.2,jt-.5,4.4,1),g.fillRect(St-.5,jt-2.2,1,4.4)):(g.beginPath(),g.arc(St,jt,1.15,0,Math.PI*2),g.fill())}if(R.length>1){g.lineWidth=1;for(let he=0;he<R.length;he++){const L=R[he];for(let Ce=he+1;Ce<R.length;Ce++){const Pe=R[Ce],st=Pe.x-L.x,dt=Pe.y-L.y,$t=Math.sqrt(st*st+dt*dt);if($t<58){const He=(1-$t/58)*Math.min(L.g,Pe.g)*(ve?.32:.22);g.strokeStyle=ve?`rgba(152,172,255,${He.toFixed(3)})`:`rgba(47,75,255,${He.toFixed(3)})`,g.beginPath(),g.moveTo(L.x,L.y),g.lineTo(Pe.x,Pe.y),g.stroke()}}}}for(let he=0;he<C.length;he++){const L=C[he],Ce=L.life;g.save(),g.lineWidth=16,g.strokeStyle=ve?`rgba(108,134,255,${(.13*Ce).toFixed(3)})`:`rgba(47,75,255,${(.1*Ce).toFixed(3)})`,g.beginPath(),g.arc(L.x,L.y,L.r,0,Math.PI*2),g.stroke(),g.lineWidth=1.6,g.strokeStyle=L.palette===1?`rgba(255,228,92,${(.58*Ce).toFixed(3)})`:L.palette===2?`rgba(244,114,182,${(.52*Ce).toFixed(3)})`:ve?`rgba(143,163,255,${(.55*Ce).toFixed(3)})`:`rgba(47,75,255,${(.45*Ce).toFixed(3)})`,g.beginPath(),g.arc(L.x,L.y,L.r,0,Math.PI*2),g.stroke(),g.restore()}for(let he=B.length-1;he>=0;he--){const L=B[he];if(L.life-=L.decay*oe,L.life<=0){B.splice(he,1);continue}const Ce=Math.exp(-3*oe);if(L.vx*=Ce,L.vy=L.vy*Ce+(L.label?36*oe:0),L.x+=L.vx*oe,L.y+=L.vy*oe,L.rot+=L.vrot*oe,g.save(),g.globalAlpha=Math.max(0,L.life*(L.label?Math.min(1,L.life*1.4):L.life)),L.label)g.translate(L.x,L.y),g.rotate(L.rot),L.isXp?(g.fillStyle="#14152E",g.strokeStyle="rgba(255,228,92,0.75)",g.lineWidth=1,g.beginPath(),typeof g.roundRect=="function"?g.roundRect(-48/2,-20/2,48,20,10):g.rect(-48/2,-20/2,48,20),g.fill(),g.stroke(),g.font='800 10.5px "Golos Text",system-ui,sans-serif',g.fillStyle="#FFE45C",g.fillText(L.label,0,.5)):(g.font='700 12.5px ui-monospace,"Cascadia Mono",Consolas,monospace',g.fillStyle=ve?L.color:L.color==="#FFE45C"?"#B45309":L.color==="#8FE3BE"?"#0B5C41":L.color==="#F472B6"?"#D81B7A":"#2F4BFF",g.fillText(L.label,0,0));else{const Pe=g.createRadialGradient(L.x,L.y,0,L.x,L.y,L.r*2.2);Pe.addColorStop(0,"#FFFFFF"),Pe.addColorStop(.35,L.color),Pe.addColorStop(1,"rgba(0,0,0,0)"),g.fillStyle=Pe,g.beginPath(),g.arc(L.x,L.y,L.r*2.2,0,Math.PI*2),g.fill()}g.restore()}(H.length>0||C.length>0||z.length>0||B.length>0||Xt>.08||_>.02||de>4||Math.abs(T-Y)>.8||Math.abs(q-ne)>.8||Math.abs(me-re)>.01)&&!document.hidden&&!p&&!A&&(Q=window.requestAnimationFrame(Se))}function Fe(pe){if(p)return;const oe=pe.clientX,ve=pe.clientY,Ie=oe-T,we=ve-q,De=Math.hypot(Ie,we);V&&De>1&&(de=Math.min(900,de*.4+De*24),Ve=Math.atan2(we,Ie)),V=!0,T=oe,q=ve,me=pe.pointerType==="touch"?.72:.94,Math.hypot(oe-G,ve-se)>10&&(H.push({x:oe,y:ve,r:30+Math.min(34,De*.7),life:1,warm:H.length%3===1}),H.length>24&&H.shift(),G=oe,se=ve),pe.pointerType==="touch"&&(J&&window.clearTimeout(J),J=window.setTimeout(()=>{me=0,xe()},950)),xe()}function nt(pe){p||pe.button!==void 0&&pe.button!==0&&pe.pointerType==="mouse"||pe.target&&typeof pe.target.closest=="function"&&pe.target.closest("#ad-card, input, textarea, select")||(be(pe.clientX,pe.clientY),pe.pointerType==="touch"&&(J&&window.clearTimeout(J),J=window.setTimeout(()=>{me=0,xe()},1150)))}function In(){p||(me=0,xe())}function Lr(){document.hidden&&Q?(window.cancelAnimationFrame(Q),Q=0):!document.hidden&&!p&&xe()}function $n(){p||(fe(),xe())}function ir(pe){p=pe.matches,p?(Q&&(window.cancelAnimationFrame(Q),Q=0),g&&y&&g.clearRect(0,0,y.width,y.height),document.documentElement.classList.remove("has-stage-canvas")):(document.documentElement.classList.add("has-stage-canvas"),fe(),xe())}const Mr=new MutationObserver(pe=>{for(const oe of pe)if(oe.type==="attributes"&&(oe.attributeName==="data-theme"||oe.attributeName==="class")){xe();break}});return Mr.observe(document.documentElement,{attributes:!0,attributeFilter:["data-theme","class"]}),window.addEventListener("pointermove",Fe,{passive:!0}),document.addEventListener("pointerdown",nt,{passive:!0}),document.addEventListener("mouseleave",In),document.addEventListener("visibilitychange",Lr),window.addEventListener("resize",$n),f&&typeof f.addEventListener=="function"&&f.addEventListener("change",ir),fe(),xe(),()=>{A=!0,window.removeEventListener("pointermove",Fe),document.removeEventListener("pointerdown",nt),document.removeEventListener("mouseleave",In),document.removeEventListener("visibilitychange",Lr),window.removeEventListener("resize",$n),f&&typeof f.removeEventListener=="function"&&f.removeEventListener("change",ir),Mr.disconnect(),Q&&window.cancelAnimationFrame(Q),J&&window.clearTimeout(J),document.documentElement.classList.remove("has-stage-canvas"),m==null||m.querySelectorAll(".backdrop-pulse").forEach(pe=>pe.remove())}},[]),l.jsxs("div",{ref:o,className:"studio-backdrop",id:"studio-backdrop","aria-hidden":"true",children:[l.jsx("div",{className:"orb orb-a"}),l.jsx("div",{className:"orb orb-b"}),l.jsx("div",{className:"orb orb-c"}),l.jsx("div",{ref:s,className:"cursor-aurora",id:"cursor-aurora"}),l.jsx("div",{ref:d,className:"cursor-mist",id:"cursor-mist"}),l.jsx("div",{className:"studio-grid","aria-hidden":"true"}),l.jsx("canvas",{ref:u,className:"stage-canvas",id:"stage-canvas"})]})}function Rm({tabs:o,activeTab:u,onTabChange:s,ariaLabel:d="Разделы рекламной карточки",className:f=""}){const p=x.useRef(null),m=x.useRef(null),y=x.useCallback(b=>{if(!m.current||!b||!p.current)return;const N=b.offsetLeft-4,M=b.offsetTop-4;m.current.style.width=b.offsetWidth+"px",m.current.style.height=b.offsetHeight+"px",m.current.style.transform=`translate3d(${N}px,${M}px,0)`},[]),w=x.useCallback(b=>{const N=p.current;if(!N||!b||N.scrollWidth<=N.clientWidth)return;const M=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches,D=Math.max(0,b.offsetLeft-(N.clientWidth-b.offsetWidth)/2);try{N.scrollTo({left:D,behavior:M?"auto":"smooth"})}catch{N.scrollLeft=D}},[]);x.useLayoutEffect(()=>{if(!p.current)return;const b=p.current.querySelector(`[data-facet="${u}"]`);y(b),w(b)},[u,o,y,w]),x.useEffect(()=>{if(!p.current)return;const b=new ResizeObserver(()=>{var M;const N=(M=p.current)==null?void 0:M.querySelector(`[data-facet="${u}"]`);N&&y(N)});return b.observe(p.current),()=>b.disconnect()},[u,y]);const E=x.useCallback(b=>()=>{s(b)},[s]),g=x.useCallback(b=>N=>{var D;let M=-1;if(N.key==="ArrowRight"?M=(b+1)%o.length:N.key==="ArrowLeft"?M=(b-1+o.length)%o.length:N.key==="Home"?M=0:N.key==="End"&&(M=o.length-1),M!==-1){N.preventDefault(),s(o[M].id);const C=(D=p.current)==null?void 0:D.querySelectorAll(".facet-btn")[M];C==null||C.focus({preventScroll:!0})}},[o,s]);return l.jsxs("div",{className:`facet-tabs ${f}`.trim(),id:"facet-tabs",role:"tablist","aria-label":d,ref:p,children:[l.jsx("span",{className:"facet-thumb",id:"facet-thumb","aria-hidden":"true",ref:m}),o.map((b,N)=>{const M=b.id===u;return l.jsx("button",{type:"button",className:"facet-btn",role:"tab",id:`tab-${b.id}`,"aria-controls":`panel-${b.id}`,"aria-selected":M,tabIndex:M?0:-1,"data-facet":b.id,onClick:E(b.id),onKeyDown:g(N),children:b.label},b.id)})]})}function zm({size:o=15}){const[u,s]=x.useState("light");x.useEffect(()=>{const f=document.documentElement.dataset.theme==="dark"?"dark":"light";s(f)},[]);const d=x.useCallback(f=>{const p=document.documentElement,m=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches,y=p.dataset.theme==="dark"?"light":"dark",w=f.currentTarget.getBoundingClientRect();p.style.setProperty("--tx",Math.round(w.left+w.width/2)+"px"),p.style.setProperty("--ty",Math.round(w.top+w.height/2)+"px");const E=f.currentTarget.querySelector(y==="dark"?".theme-sun":".theme-moon"),g=()=>{p.dataset.theme=y,s(y);try{localStorage.setItem("skillup_theme",y)}catch{}E&&typeof E.animate=="function"&&!m&&E.animate([{opacity:0,transform:"rotate(-75deg) scale(.55)"},{opacity:1,transform:"none"}],{duration:420,easing:"cubic-bezier(.34, 1.56, .64, 1)"})};if(document.startViewTransition&&!m)try{document.startViewTransition(g);return}catch{}g()},[]);return l.jsxs("button",{type:"button",id:"theme-toggle",className:"btn btn-outline btn-xs theme-toggle-btn","aria-label":"Переключить светлую и тёмную тему",onClick:d,title:u==="dark"?"Включить светлую тему":"Включить тёмную тему",children:[l.jsxs("svg",{className:"theme-sun",width:o,height:o,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round","aria-hidden":"true",children:[l.jsx("circle",{cx:"12",cy:"12",r:"4"}),l.jsx("path",{d:"M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"})]}),l.jsx("svg",{className:"theme-moon",width:o,height:o,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round","aria-hidden":"true",children:l.jsx("path",{d:"M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"})})]})}const Lm=[{id:"promo",label:"Промо"},{id:"demo",label:"Тест-драйв"},{id:"courses",label:"Курсы"},{id:"apply",label:"Заявка · QR"}],Hc=["Python для начинающих","JavaScript и React","UI/UX-дизайн и Figma","SQL и базы данных","Git и командная работа","HTML и CSS с нуля","4 типа автопроверяемых тестов","Вебинары до 500 мест","PDF-диплом с QR-проверкой"];function Mm({tabs:o=Lm,activeTab:u,onTabChange:s,children:d,className:f=""}){const p=x.useRef(null),m=x.useRef(0),y=x.useRef({targetRx:0,targetRy:0,curRx:0,curRy:0,targetPx:0,targetPy:0,curPx:0,curPy:0}),w=An(),E=Qt(),g=x.useMemo(()=>{if(u)return u;const C=w.pathname.toLowerCase();return C==="/"||C==="/promo"||C===""?"promo":C.startsWith("/demo")?"demo":C.startsWith("/courses")?"courses":C.startsWith("/apply")?"apply":"promo"},[u,w.pathname]),b=x.useCallback(C=>{if(s&&s(C),!u)switch(C){case"promo":E("/");break;case"demo":E("/demo");break;case"courses":E("/courses");break;case"apply":E("/apply");break;default:E(`/${C}`);break}},[s,u,E]),N=x.useCallback(()=>{const C=y.current,z=p.current;if(!z)return;C.curRx+=(C.targetRx-C.curRx)*.12,C.curRy+=(C.targetRy-C.curRy)*.12,C.curPx+=(C.targetPx-C.curPx)*.14,C.curPy+=(C.targetPy-C.curPy)*.14,z.style.transform=`rotateX(${C.curRx.toFixed(2)}deg) rotateY(${C.curRy.toFixed(2)}deg)`,z.style.setProperty("--px",C.curPx.toFixed(3)),z.style.setProperty("--py",C.curPy.toFixed(3)),Math.abs(C.targetRx-C.curRx)>.02||Math.abs(C.targetRy-C.curRy)>.02||Math.abs(C.targetPx-C.curPx)>.005?m.current=window.requestAnimationFrame(N):(m.current=0,C.targetRx===0&&C.targetRy===0&&(z.style.transform=""))},[]);x.useEffect(()=>{const C=p.current;if(!C)return;const z=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches,B=window.matchMedia&&window.matchMedia("(pointer: fine)").matches;if(z||!B)return;const H=T=>{if(window.innerWidth<920)return;const q=C.getBoundingClientRect(),Y=(T.clientX-q.left)/q.width,ne=(T.clientY-q.top)/q.height;C.style.setProperty("--mx",`${(Y*100).toFixed(1)}%`),C.style.setProperty("--my",`${(ne*100).toFixed(1)}%`);const ue=y.current;ue.targetPx=(Y-.5)*2,ue.targetPy=(ne-.5)*2,ue.targetRy=(Y-.5)*3.8,ue.targetRx=(.5-ne)*2.8,m.current||(m.current=window.requestAnimationFrame(N))},R=()=>{const T=y.current;T.targetRx=0,T.targetRy=0,T.targetPx=0,T.targetPy=0,m.current||(m.current=window.requestAnimationFrame(N))};return C.addEventListener("mousemove",H),C.addEventListener("mouseleave",R),()=>{C.removeEventListener("mousemove",H),C.removeEventListener("mouseleave",R),m.current&&(window.cancelAnimationFrame(m.current),m.current=0)}},[N]);const M=x.useCallback(C=>{const z=C.currentTarget.getBoundingClientRect(),B=`${((C.clientX-z.left)/z.width*100).toFixed(1)}%`,H=`${((C.clientY-z.top)/z.height*100).toFixed(1)}%`;C.currentTarget.style.setProperty("--mx",B),C.currentTarget.style.setProperty("--my",H)},[]),D=x.useMemo(()=>[...Hc,...Hc],[]);return l.jsxs(l.Fragment,{children:[l.jsx("style",{children:Tm}),l.jsx("main",{className:`ad-shell ${f}`.trim(),children:l.jsxs("article",{className:"ad-card",id:"ad-card",ref:p,onMouseMove:M,"aria-label":"Рекламная карточка платформы SkillUp",children:[l.jsx("div",{className:"card-beam","aria-hidden":"true"}),l.jsx("div",{className:"card-glare","aria-hidden":"true"}),l.jsxs("header",{className:"card-rail",children:[l.jsxs("div",{className:"rail-brand",children:[l.jsx("button",{type:"button",className:"wordmark-btn",onClick:()=>E("/"),"aria-label":"SkillUp Главная",children:l.jsxs("span",{className:"wordmark",children:["Skill",l.jsx("span",{className:"wordmark-up",children:"Up"})]})}),l.jsxs("span",{className:"live-badge hide-xs",children:[l.jsx("span",{className:"live-dot","aria-hidden":"true"}),"IT & Дизайн"]})]}),l.jsx(Rm,{tabs:o,activeTab:g,onTabChange:b,ariaLabel:"Разделы рекламной карточки"}),l.jsxs("div",{className:"rail-actions",children:[l.jsx(zm,{}),l.jsx("a",{href:"/login",className:"btn btn-outline btn-xs hide-xs",children:"Войти"}),l.jsx("a",{href:"#/courses",onClick:C=>{C.preventDefault(),E("/courses")},className:"btn btn-primary btn-xs",children:"На сайт ↗"})]})]}),l.jsx("div",{className:"card-stage",role:"presentation",children:d}),l.jsx("div",{className:"card-marquee","aria-hidden":"true",children:l.jsx("div",{className:"marquee-track",children:D.map((C,z)=>l.jsxs("span",{children:[l.jsx("b",{children:"★"})," ",C]},z))})})]})})]})}const Tm=`
  /* ViewTransition circular reveal */
  ::view-transition-old(root),
  ::view-transition-new(root) {
    animation: none;
    mix-blend-mode: normal;
  }
  ::view-transition-new(root) {
    animation: su-theme-reveal .56s cubic-bezier(.22, 1, .36, 1) both;
  }
  @keyframes su-theme-reveal {
    from { clip-path: circle(0px at var(--tx, 50%) var(--ty, 0px)); }
    to   { clip-path: circle(150vmax at var(--tx, 50%) var(--ty, 0px)); }
  }

  /* Theme icon visibility */
  :root[data-theme="light"] .theme-moon { display: none; }
  :root[data-theme="dark"]  .theme-sun  { display: none; }

  /* ── Floating shell with halo ── */
  .ad-shell {
    position: relative;
    z-index: 1;
    margin: 0 auto;
    width: 100%;
    max-width: 1140px;
    min-width: 0;
    perspective: 1600px;
  }
  .ad-shell::before {
    content: "";
    position: absolute;
    inset: -3px;
    border-radius: 31px;
    background: conic-gradient(
      from 140deg at 50% 50%,
      rgba(47, 75, 255, .44),
      rgba(255, 228, 92, .45),
      rgba(216, 27, 122, .34),
      rgba(47, 75, 255, .44)
    );
    opacity: .34;
    filter: blur(18px);
    z-index: -1;
    transition: opacity .35s ease;
    animation: halo-breathe 7s ease-in-out infinite alternate;
  }
  .ad-shell:hover::before { opacity: .66; }
  @keyframes halo-breathe {
    from { transform: scale(.99); opacity: .28; }
    to   { transform: scale(1.012); opacity: .48; }
  }

  /* ── Card ── */
  .ad-card {
    position: relative;
    width: 100%;
    min-width: 0;
    border-radius: 28px;
    background: rgb(var(--card-bg));
    border: 1px solid rgb(var(--border));
    box-shadow: var(--card-shadow);
    overflow: hidden;
    overflow: clip;
    will-change: transform;
    transition: box-shadow .3s ease, border-color .3s ease;
    animation: card-enter .72s var(--spring-snappy, cubic-bezier(.22, 1, .36, 1)) backwards;
  }
  .ad-card:hover { border-color: rgb(var(--border-strong)); }
  @keyframes card-enter {
    from { opacity: 0; transform: translateY(26px) scale(.955); }
    to   { opacity: 1; transform: none; }
  }

  /* ── Specular border beam ── */
  .card-beam {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    padding: 1.5px;
    pointer-events: none;
    overflow: hidden;
    z-index: 5;
    -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    -webkit-mask-composite: xor;
    mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    mask-composite: exclude;
    opacity: .52;
    transition: opacity .3s ease;
  }
  .card-beam::before {
    content: "";
    position: absolute;
    inset: -45%;
    background: conic-gradient(
      from 0deg at 50% 50%,
      transparent 0deg,
      transparent 235deg,
      rgba(47, 75, 255, .85) 288deg,
      rgba(255, 228, 92, .95) 326deg,
      rgba(216, 27, 122, .65) 348deg,
      transparent 360deg
    );
    animation: beam-spin 8s linear infinite;
  }
  .ad-card:hover .card-beam { opacity: .92; }
  @keyframes beam-spin { to { transform: rotate(360deg); } }

  /* ── Cursor glare ── */
  .card-glare {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 4;
    opacity: 0;
    transition: opacity .28s ease;
    background: radial-gradient(460px circle at var(--mx, 50%) var(--my, 50%), rgba(47, 75, 255, .09), transparent 56%);
  }
  :root[data-theme="dark"] .card-glare {
    background: radial-gradient(500px circle at var(--mx, 50%) var(--my, 50%), rgba(152, 172, 255, .16), transparent 55%);
  }
  .ad-card:hover .card-glare { opacity: 1; }

  /* ── Top chrome rail ── */
  .card-rail {
    position: relative;
    z-index: 2;
    min-width: 0;
    max-width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 22px;
    border-bottom: 1px solid rgb(var(--border));
    background: rgb(var(--card-soft) / .78);
    backdrop-filter: blur(10px);
    flex-wrap: wrap;
  }
  .rail-brand {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }
  .wordmark-btn {
    background: transparent;
    border: none;
    padding: 0;
    margin: 0;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
  }

  /* ── Wordmark: Skill[Up] ── */
  .wordmark {
    display: inline-flex;
    align-items: baseline;
    gap: .12em;
    font-family: 'Unbounded', 'Golos Text', sans-serif;
    font-weight: 800;
    letter-spacing: -.04em;
    line-height: 1;
    font-size: 19px;
    color: rgb(var(--ink));
  }
  .wordmark-up {
    border-radius: .22em;
    background: var(--lemon, #FFE45C);
    color: var(--lemon-ink, #14152E);
    padding: .04em .22em .08em;
    display: inline-block;
    animation: badge-pop .72s .18s var(--spring-bouncy, cubic-bezier(.34, 1.56, .64, 1)) backwards;
  }
  @keyframes badge-pop {
    from { opacity: 0; transform: scale(.55) rotate(-14deg); }
    to   { opacity: 1; transform: none; }
  }

  /* ── Live badge ── */
  .live-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: .04em;
    text-transform: uppercase;
    padding: 4px 10px;
    border-radius: 999px;
    background: rgb(var(--ok-bg, 214 245 232));
    color: rgb(var(--ok-fg, 11 92 65));
  }
  .live-dot {
    width: 7px;
    height: 7px;
    border-radius: 999px;
    background: currentColor;
    animation: pulse-ring 1.8s ease-in-out infinite;
  }
  @keyframes pulse-ring {
    0%, 100% { opacity: 1; transform: scale(1); box-shadow: 0 0 0 0 rgba(143, 227, 190, .55); }
    50%      { opacity: .65; transform: scale(1.22); box-shadow: 0 0 0 6px rgba(143, 227, 190, 0); }
  }

  /* ── Spring tab switcher ── */
  .facet-tabs {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 3px;
    padding: 4px;
    border-radius: 13px;
    background: rgb(var(--card-bg));
    border: 1px solid rgb(var(--border));
    max-width: 100%;
    min-width: 0;
    scrollbar-width: none;
  }
  .facet-tabs::-webkit-scrollbar { display: none; }
  .facet-thumb {
    position: absolute;
    top: 4px;
    left: 4px;
    height: calc(100% - 8px);
    border-radius: 9px;
    background: rgb(var(--cobalt, 47 75 255));
    box-shadow: 0 6px 16px rgba(47, 75, 255, .32);
    transition: transform .40s var(--spring-glide, cubic-bezier(.22, 1, .36, 1)),
                width   .40s var(--spring-glide, cubic-bezier(.22, 1, .36, 1)),
                height  .25s ease;
    pointer-events: none;
    z-index: 0;
  }
  .facet-btn {
    position: relative;
    z-index: 1;
    border: 0;
    background: transparent;
    color: rgb(var(--muted));
    padding: 6px 12px;
    border-radius: 9px;
    font-size: 12.5px;
    font-weight: 700;
    cursor: pointer;
    transition: color .2s ease;
    white-space: nowrap;
  }
  .facet-btn:hover { color: rgb(var(--ink)); }
  .facet-btn[aria-selected="true"] { color: #ffffff; }

  /* ── Rail actions ── */
  .rail-actions {
    display: flex;
    align-items: center;
    gap: 7px;
  }
  .theme-toggle-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 5px;
    line-height: 0;
  }

  /* ── Buttons ── */
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    border-radius: 12px;
    border: 1px solid transparent;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
    text-decoration: none;
    transition: transform .14s var(--spring-bouncy, cubic-bezier(.34, 1.56, .64, 1)),
                background .18s ease,
                box-shadow .18s ease,
                border-color .18s ease;
    -webkit-user-select: none;
    user-select: none;
  }
  .btn:active { transform: scale(.93); }
  .btn-primary {
    background: rgb(var(--cobalt, 47 75 255));
    color: #ffffff;
    border-color: rgba(47, 75, 255, 0);
  }
  .btn-primary:hover {
    background: rgb(var(--cobalt-hover, 32 54 214));
  }
  .btn-outline {
    background: transparent;
    color: rgb(var(--ink));
    border-color: rgb(var(--border));
  }
  .btn-outline:hover {
    border-color: rgb(var(--border-strong));
    background: rgb(var(--card-soft));
  }
  .btn-xs {
    padding: 5px 11px;
    font-size: 12px;
    border-radius: 9px;
  }
  .btn-sm {
    padding: 7px 14px;
    font-size: 13px;
  }
  .btn-lg {
    padding: 11px 22px;
    font-size: 15px;
  }
  .btn-lemon {
    background: var(--lemon, #FFE45C);
    color: var(--lemon-ink, #14152E);
    border-color: transparent;
  }

  /* ── Card stage ── */
  .card-stage {
    position: relative;
    z-index: 1;
    min-height: 480px;
    padding: 22px;
  }

  /* ── Marquee strip ── */
  .card-marquee {
    position: relative;
    z-index: 2;
    max-width: 100%;
    min-width: 0;
    border-top: 1px solid rgb(var(--border));
    background: #14152E;
    color: #F2F3FC;
    padding: 8.5px 0;
    overflow: hidden;
    font-size: 12px;
    font-weight: 600;
    mask-image: linear-gradient(90deg, transparent, black 4%, black 96%, transparent);
    -webkit-mask-image: linear-gradient(90deg, transparent, black 4%, black 96%, transparent);
  }
  :root[data-theme="dark"] .card-marquee {
    background: #0B0D1F;
  }
  .marquee-track {
    display: flex;
    width: max-content;
    gap: 26px;
    animation: marquee-scroll 26s linear infinite;
  }
  .card-marquee:hover .marquee-track {
    animation-play-state: paused;
  }
  .marquee-track span {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    white-space: nowrap;
  }
  .marquee-track b {
    color: var(--lemon, #FFE45C);
  }
  @keyframes marquee-scroll {
    from { transform: translateX(0); }
    to   { transform: translateX(-50%); }
  }

  /* ── Responsive breakpoints ── */
  @media (max-width: 920px) {
    .card-stage { min-height: 0; padding: 18px; }
  }

  @media (max-width: 600px) {
    .ad-card { border-radius: 22px; }
    .card-rail { padding: 10px 12px; gap: 9px; }
    .card-stage { min-height: 0; padding: 14px 12px; }
    .facet-tabs { width: 100%; justify-content: space-between; overflow-x: auto; }
    .facet-btn { flex: 1 0 auto; text-align: center; padding: 6px 8px; font-size: 11.5px; }
    .hide-xs { display: none !important; }
  }

  @media (max-width: 440px) {
    .card-rail { flex-direction: column; align-items: stretch; gap: 8px; }
    .rail-brand { justify-content: space-between; }
    .rail-actions { justify-content: flex-end; width: 100%; }
  }

  @media (max-width: 375px) {
    .hide-xs { display: none !important; }
    .wordmark { font-size: 17px; }
    .card-rail { padding: 8px 10px; }
    .facet-btn { padding: 5px 6px; font-size: 11px; }
  }

  /* ── Height-constrained screens (e.g. 1280x720) ── */
  @media (max-height: 750px) {
    .ad-shell { margin: 8px auto; }
    .card-rail { padding: 8px 16px; }
    .card-stage { min-height: 400px; padding: 14px 18px; }
  }

  /* ── Reduced motion ── */
  @media (prefers-reduced-motion: reduce) {
    .ad-shell::before { animation: none; }
    .live-dot { animation: none; }
    .wordmark-up { animation: none; }
    .card-beam::before { animation: none; }
    .ad-card { animation: none; }
    .marquee-track { animation: none; transform: none; }
    ::view-transition-new(root) { animation: none; }
  }
`;function Pr(){return typeof window<"u"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches}const Ro=24,_m=()=>{const o=Pr(),[u,s]=x.useState(()=>Array.from({length:Ro},(b,N)=>.18+.62*Math.sin(N/(Ro-1)*Math.PI))),[d,f]=x.useState(258),p=x.useRef(null);x.useEffect(()=>{if(o)return;const b=performance.now(),N=4500,M=D=>{const z=(D-b)%N/N;f(258+z*5);const B=D*.0032;s(Array.from({length:Ro},(H,R)=>{const T=Math.sin(B*1.8+R*.45),q=Math.cos(B*2.6-R*.32),Y=.2+.65*Math.abs(T*.6+q*.4);return Math.min(1,Math.max(.12,Y))})),p.current=requestAnimationFrame(M)};return p.current=requestAnimationFrame(M),()=>{p.current!==null&&cancelAnimationFrame(p.current)}},[o]);const m=Math.floor(d),y=Math.floor(m/60).toString().padStart(2,"0"),w=(m%60).toString().padStart(2,"0"),E=Math.floor(d%1*10),g=Math.min(100,Math.max(0,(d-258)/5*100));return l.jsxs("div",{className:"scene-wrap scene-video","aria-label":"Плеер HLS с Whisper субтитрами",children:[l.jsxs("div",{className:"scene-badge-row",children:[l.jsxs("div",{className:"scene-live-tag",children:[l.jsx("span",{className:"live-dot-red","aria-hidden":"true"}),l.jsx("span",{children:"HLS AES-128"})]}),l.jsx("span",{className:"scene-codec-tag",children:"1080p60 · WebVTT"}),l.jsx("span",{className:"scene-pill-lemon",children:"Whisper AI v3"})]}),l.jsx("div",{className:"eq-container","aria-label":"Аудио-эквалайзер 24 полосы",role:"img",children:u.map((b,N)=>{const M=Math.round(b*100);return l.jsx("div",{className:"eq-bar-col",children:l.jsx("div",{className:"eq-bar-fill",style:{height:`${M}%`,background:N<8?"linear-gradient(180deg, #60A5FA 0%, #2F4BFF 100%)":N<18?"linear-gradient(180deg, #A78BFA 0%, #2F4BFF 100%)":"linear-gradient(180deg, #FFE45C 0%, #F59E0B 100%)"}})},N)})}),l.jsxs("div",{className:"scrubber-card",children:[l.jsxs("div",{className:"scrubber-labels",children:[l.jsxs("div",{className:"timecode-display",children:[l.jsx("span",{className:"tc-play-icon","aria-hidden":"true",children:"▶"}),l.jsxs("span",{className:"tc-value tabular",children:[y,":",w,".",E]})]}),l.jsx("span",{className:"tc-total tabular",children:"36:00.0"})]}),l.jsx("div",{className:"scrub-track",children:l.jsx("div",{className:"scrub-fill",style:{width:`${o?60:g}%`},children:l.jsx("span",{className:"scrub-thumb","aria-hidden":"true"})})})]}),l.jsxs("div",{className:"whisper-vtt-box","aria-live":"polite",children:[l.jsxs("div",{className:"vtt-meta",children:[l.jsx("span",{className:"vtt-track-id",children:"00:04:18.420 ➔ 00:04:23.100"}),l.jsx("span",{className:"vtt-lang",children:"RU · Auto-sync"})]}),l.jsxs("p",{className:"vtt-text",children:[l.jsx("span",{className:"vtt-mark",children:"▶ Whisper:"})," «f-строки подставляют значения прямо внутрь фигурных скобок…»"]})]})]})},Am=[{icon:"✓",title:"Выбор",desc:"1 или несколько ответов"},{icon:"✓",title:"Пары",desc:"Сопоставление терминов"},{icon:"✓",title:"Ввод текста",desc:"Эталонный regex-ответ"}],Im=()=>{const o=Pr(),[u,s]=x.useState(o?92:0),[d,f]=x.useState(o),[p,m]=x.useState(o?3:0),y=x.useRef(null);x.useEffect(()=>{if(o){s(92),f(!0),m(3);return}s(0),f(!1),m(0);const N=performance.now(),M=1200,D=setTimeout(()=>m(1),120),C=setTimeout(()=>m(2),260),z=setTimeout(()=>m(3),400),B=H=>{const R=H-N,T=Math.min(R/M,1),q=1-Math.pow(1-T,3),Y=Math.round(q*92);s(Y),T<1?y.current=requestAnimationFrame(B):f(!0)};return y.current=requestAnimationFrame(B),()=>{y.current!==null&&cancelAnimationFrame(y.current),clearTimeout(D),clearTimeout(C),clearTimeout(z)}},[o]);const w=50,E=9,g=2*Math.PI*w,b=g*(1-u/100);return l.jsxs("div",{className:"scene-wrap scene-quiz","aria-label":"Интерактивные тесты и XP прогресс",children:[l.jsxs("div",{className:"scene-badge-row",children:[l.jsx("span",{className:"scene-pill-lemon",children:"4 формата тестов"}),l.jsx("span",{className:"scene-codec-tag",children:"Антисписывание · Эталоны на сервере"})]}),l.jsxs("div",{className:"quiz-center-row",children:[l.jsxs("div",{className:"gauge-wrap","aria-label":`Прогресс тестов: ${u}%`,role:"img",children:[l.jsxs("svg",{className:"gauge-svg",width:"128",height:"128",viewBox:"0 0 128 128",children:[l.jsx("defs",{children:l.jsxs("linearGradient",{id:"xpGaugeGrad",x1:"0%",y1:"100%",x2:"100%",y2:"0%",children:[l.jsx("stop",{offset:"0%",stopColor:"#2F4BFF"}),l.jsx("stop",{offset:"50%",stopColor:"#A78BFA"}),l.jsx("stop",{offset:"100%",stopColor:"#FFE45C"})]})}),l.jsx("circle",{className:"gauge-track",cx:"64",cy:"64",r:w,strokeWidth:E}),l.jsx("circle",{className:"gauge-fill",cx:"64",cy:"64",r:w,strokeWidth:E,stroke:"url(#xpGaugeGrad)",strokeDasharray:g,strokeDashoffset:b,transform:"rotate(-90 64 64)"})]}),l.jsxs("div",{className:"gauge-content",children:[l.jsxs("span",{className:"gauge-val font-display tabular",children:[u,"%"]}),l.jsx("span",{className:"gauge-sub",children:"Точность"})]}),d&&l.jsx("div",{className:"xp-pop-badge font-display","aria-live":"polite",children:"+40 XP"})]}),l.jsx("div",{className:"quiz-chips-col",children:Am.map((N,M)=>{const D=M<p;return l.jsxs("div",{className:`quiz-chip-item ${D?"is-visible":""}`,style:{transitionDelay:`${M*80}ms`},children:[l.jsx("span",{className:"chip-check-icon",children:N.icon}),l.jsxs("div",{className:"chip-text-wrap",children:[l.jsx("span",{className:"chip-title",children:N.title}),l.jsx("span",{className:"chip-desc",children:N.desc})]})]},N.title)})})]}),l.jsxs("div",{className:"quiz-footer-note",children:[l.jsx("span",{className:"qf-dot","aria-hidden":"true"}),l.jsx("span",{children:"Мгновенный разбор ошибок и начисление опыта в профиль"})]})]})},$m=()=>{const o=Pr(),[u,s]=x.useState(o?2:0),[d,f]=x.useState(o?84:0);return x.useEffect(()=>{if(o){s(2),f(84);return}s(0),f(0);const p=setTimeout(()=>s(1),300),m=setTimeout(()=>s(2),900),y=setTimeout(()=>{const w=performance.now(),E=1e3,g=b=>{const N=Math.min((b-w)/E,1),M=1-Math.pow(1-N,3);f(Math.round(M*84)),N<1&&requestAnimationFrame(g)};requestAnimationFrame(g)},1200);return()=>{clearTimeout(p),clearTimeout(m),clearTimeout(y)}},[o]),l.jsxs("div",{className:"scene-wrap scene-webinar","aria-label":"Живой вебинар с интерактивом",children:[l.jsxs("div",{className:"scene-badge-row",children:[l.jsxs("div",{className:"scene-live-tag",children:[l.jsx("span",{className:"live-dot-red","aria-hidden":"true"}),l.jsx("span",{children:"ПРЯМОЙ ЭФИР"})]}),l.jsx("span",{className:"scene-pill-lemon",children:"500 / 500 мест"}),l.jsx("span",{className:"scene-codec-tag",children:"Jitsi + WebSocket"})]}),l.jsxs("div",{className:"webinar-chat-box","aria-label":"Чат вебинара","aria-live":"polite",children:[l.jsxs("div",{className:`chat-msg msg-student ${u>=1?"is-visible":""}`,children:[l.jsx("div",{className:"chat-avatar student-avatar",children:"АМ"}),l.jsxs("div",{className:"chat-bubble",children:[l.jsxs("div",{className:"chat-author",children:[l.jsx("span",{className:"author-name",children:"Алексей М."}),l.jsx("span",{className:"author-tag",children:"Студент"})]}),l.jsx("p",{className:"chat-text",children:"«f-строки работают быстрее обычного format() в цикле?»"})]})]}),l.jsxs("div",{className:`chat-msg msg-instructor ${u>=2?"is-visible":""}`,children:[l.jsx("div",{className:"chat-avatar instructor-avatar",children:"ИС"}),l.jsxs("div",{className:"chat-bubble instructor-bubble",children:[l.jsxs("div",{className:"chat-author",children:[l.jsx("span",{className:"author-name",children:"Илья С."}),l.jsx("span",{className:"author-tag pro-tag",children:"Преподаватель"})]}),l.jsx("p",{className:"chat-text",children:"«Да! CPython преобразует их в байт-код BUILD_STRING без накладных вызовов.»"})]})]})]}),l.jsxs("div",{className:"webinar-poll-card",children:[l.jsxs("div",{className:"poll-header",children:[l.jsx("span",{className:"poll-icon",children:"📊"}),l.jsx("span",{className:"poll-title",children:"Опрос: Готовы писать код прямо в браузере?"})]}),l.jsxs("div",{className:"poll-bar-track",children:[l.jsx("div",{className:"poll-bar-fill",style:{width:`${d}%`},children:l.jsxs("span",{className:"poll-bar-label font-display",children:["Да — ",d,"%"]})}),l.jsx("span",{className:"poll-bar-no",children:"Нет 16%"})]}),l.jsxs("div",{className:"poll-meta",children:[l.jsx("span",{children:"420 из 500 участников проголосовали"}),l.jsx("span",{className:"poll-badge-live",children:"Live"})]})]})]})},Qc=21,Dm=[[1,1,1,1,1,1,1,0,1,0,1,0,1,0,1,1,1,1,1,1,1],[1,0,0,0,0,0,1,0,0,1,0,1,0,0,1,0,0,0,0,0,1],[1,0,1,1,1,0,1,0,1,1,0,0,1,0,1,0,1,1,1,0,1],[1,0,1,1,1,0,1,0,0,0,1,1,0,0,1,0,1,1,1,0,1],[1,0,1,1,1,0,1,0,1,0,1,0,1,0,1,0,1,1,1,0,1],[1,0,0,0,0,0,1,0,0,1,0,1,0,0,1,0,0,0,0,0,1],[1,1,1,1,1,1,1,0,1,0,1,0,1,0,1,1,1,1,1,1,1],[0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0],[1,0,1,1,0,1,1,1,0,0,1,1,0,1,1,0,1,1,0,1,1],[0,1,0,0,1,0,0,1,1,0,1,0,1,0,0,1,0,0,1,0,0],[1,1,0,1,1,0,1,0,0,1,0,1,0,1,1,1,0,1,1,0,1],[0,0,1,0,0,1,0,1,1,0,1,0,1,0,0,0,1,0,0,1,0],[1,1,0,1,1,0,1,0,0,1,1,0,0,1,1,1,0,1,1,0,1],[0,0,0,0,0,0,0,0,1,0,0,1,1,0,0,0,0,0,0,0,0],[1,1,1,1,1,1,1,0,1,1,0,1,0,1,1,0,1,0,1,1,0],[1,0,0,0,0,0,1,0,0,0,1,0,1,0,0,1,1,0,0,1,1],[1,0,1,1,1,0,1,0,1,0,1,1,0,1,1,0,0,1,1,0,1],[1,0,1,1,1,0,1,0,0,1,0,0,1,0,0,1,0,1,0,1,0],[1,0,1,1,1,0,1,0,1,1,1,0,0,1,1,0,1,0,1,1,1],[1,0,0,0,0,0,1,0,0,0,1,1,1,0,0,1,1,0,0,1,0],[1,1,1,1,1,1,1,0,1,0,0,1,0,1,1,0,0,1,1,0,1]],Om=()=>{const o=Pr(),[u,s]=x.useState(o);return x.useEffect(()=>{if(o){s(!0);return}s(!1);const d=setTimeout(()=>{s(!0)},1200);return()=>clearTimeout(d)},[o]),l.jsxs("div",{className:"scene-wrap scene-cert","aria-label":"Проверка подлинности QR-сертификата",children:[l.jsxs("div",{className:"scene-badge-row",children:[l.jsx("span",{className:"scene-pill-lemon",children:"Официальный PDF-диплом"}),l.jsx("span",{className:"scene-codec-tag",children:"ID: SKILLUP-DEMO"})]}),l.jsxs("div",{className:"cert-card",children:[l.jsxs("div",{className:"qr-box-wrap","aria-label":"QR-код сертификата с лазерным сканированием",role:"img",children:[l.jsx("svg",{className:"qr-matrix-svg",viewBox:`0 0 ${Qc} ${Qc}`,shapeRendering:"crispEdges",children:Dm.map((d,f)=>d.map((p,m)=>p===1?l.jsx("rect",{x:m,y:f,width:1,height:1,fill:"#14152E"},`${f}-${m}`):null))}),!o&&l.jsx("div",{className:"qr-laser-bar","aria-hidden":"true"})]}),l.jsxs("div",{className:"cert-details",children:[l.jsx("div",{className:"cert-issuer",children:"SkillUp Academy · Диплом"}),l.jsx("div",{className:"cert-course font-display",children:"Python & Архитектура"}),l.jsx("div",{className:"cert-student",children:"Выдан: Константин Васильев"}),l.jsxs("div",{className:`cert-verify-badge ${u?"is-verified":""}`,"aria-live":"polite",children:[l.jsx("span",{className:"verify-check-icon",children:"✓"}),l.jsx("span",{className:"verify-label",children:"Подлинный"})]}),l.jsx("div",{className:"cert-hash-note",children:"Снимок ФИО и курса зафиксирован в реестре"})]})]}),l.jsx("div",{className:"cert-footer-tip",children:l.jsx("span",{children:"Любой HR проверяет диплом за секунду через камеру смартфона"})})]})},qc=[{label:"01 Видео",content:l.jsx(_m,{})},{label:"02 Квиз",content:l.jsx(Im,{})},{label:"03 Вебинар",content:l.jsx($m,{})},{label:"04 Диплом",content:l.jsx(Om,{})}],Xc=["01 Видео","02 Квиз","03 Вебинар","04 Диплом"],Bm=({scenes:o=qc,intervalMs:u=4500,ariaLabel:s="Анимированная презентация возможностей SkillUp",onSceneChange:d})=>{const[f,p]=x.useState(0),[m,y]=x.useState(!1),[w,E]=x.useState(!1),[g,b]=x.useState(0),N=(o&&o.length>0?o:qc).map((_,V)=>{if(_&&typeof _=="object"&&"content"in _){const G=_;return{label:G.label||Xc[V]||`0${V+1}`,content:G.content}}return{label:Xc[V]||`0${V+1}`,content:_}}),M=x.useRef(null),D=x.useRef(null),C=x.useRef([]),z=x.useRef(null),B=x.useRef(null),H=x.useRef(0),R=x.useRef(0),T=N.length,q=m||w,Y=x.useCallback(_=>{const V=C.current[_],G=D.current;if(!V||!G)return;const se=V.offsetLeft-3,U=V.offsetTop-3;G.style.width=V.offsetWidth+"px",G.style.height=V.offsetHeight+"px",G.style.transform=`translate3d(${se}px,${U}px,0)`},[]);x.useLayoutEffect(()=>{Y(f)},[f,Y]),x.useEffect(()=>{const _=new ResizeObserver(()=>Y(f));return M.current&&_.observe(M.current),()=>_.disconnect()},[f,Y]);const ne=x.useCallback(_=>{const V=(_%T+T)%T;p(V),b(se=>se+1),d==null||d(V);const G=B.current;G&&(G.style.animation="none",G.offsetWidth,G.style.animation="")},[T,d]);x.useEffect(()=>{if(!(q||Pr()))return z.current=setInterval(()=>{p(_=>{const V=(_+1)%T;b(se=>se+1),d==null||d(V);const G=B.current;return G&&(G.style.animation="none",G.offsetWidth,G.style.animation=""),V})},u),()=>{z.current&&clearInterval(z.current)}},[q,u,T,d]),x.useLayoutEffect(()=>{Y(f)},[f,Y]);const ue=x.useCallback(_=>{_.key==="ArrowRight"?(_.preventDefault(),ne(f+1)):_.key==="ArrowLeft"&&(_.preventDefault(),ne(f-1))},[f,ne]),Ee=x.useCallback(_=>{H.current=_.changedTouches[0].clientX,R.current=_.changedTouches[0].clientY},[]),de=x.useCallback(_=>{const V=_.changedTouches[0].clientX-H.current,G=_.changedTouches[0].clientY-R.current;Math.abs(V)>Math.abs(G)&&Math.abs(V)>40&&(V<0?ne(f+1):ne(f-1))},[f,ne]),Ve=x.useCallback(()=>{y(_=>!_)},[]),re=x.useCallback(()=>{Pr()||E(!0)},[]),me=x.useCallback(()=>{E(!1)},[]);return l.jsxs("div",{className:`reel-box${q?" is-paused":""}`,"aria-label":s,tabIndex:0,onKeyDown:ue,onMouseEnter:re,onMouseLeave:me,onTouchStart:Ee,onTouchEnd:de,children:[l.jsx("div",{className:"reel-dots-bg","aria-hidden":"true"}),l.jsx("div",{className:"reel-glow-orb","aria-hidden":"true"}),l.jsxs("div",{className:"reel-header",children:[l.jsxs("div",{className:"reel-nav",ref:M,role:"group","aria-label":"Слайды шоурила",children:[l.jsx("span",{className:"reel-thumb",ref:D,"aria-hidden":"true"}),N.map((_,V)=>l.jsx("button",{type:"button",ref:G=>{C.current[V]=G},className:`reel-step-btn${f===V?" is-active":""}`,"aria-pressed":f===V,onClick:()=>ne(V),children:_.label},V))]}),l.jsx("button",{type:"button",className:"reel-pause-btn","aria-label":m?"Возобновить автопрокрутку":"Пауза автопрокрутки",title:"Пауза / Плей",onClick:Ve,children:m?"▶":"❚❚"})]}),l.jsx("div",{className:"reel-viewport",children:N.map((_,V)=>V===f?l.jsx("div",{className:"reel-scene is-active","data-scene":V,role:"region","aria-label":_.label,children:_.content},g):null)}),l.jsx("div",{className:"reel-progress-bar","aria-hidden":"true",children:l.jsx("div",{className:"reel-progress-fill",ref:B,style:{"--reel-interval":`${u}ms`}})}),l.jsx("style",{children:Um})]})},Um=`
/* ─── Reel Container ─── */
.reel-box {
  position: relative;
  width: 100%;
  border-radius: 24px;
  background: #14152E;
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: 0 24px 64px rgba(20, 21, 46, 0.45), 0 4px 16px rgba(47, 75, 255, 0.18);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  user-select: none;
  outline: none;
  transition: border-color 0.25s ease, box-shadow 0.25s ease;
}
.reel-box:focus-visible {
  border-color: #FFE45C;
  box-shadow: 0 0 0 3px rgba(255, 228, 92, 0.35);
}

/* Ambient glow & dot grid */
.reel-dots-bg {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px);
  background-size: 18px 18px;
  opacity: 0.6;
  pointer-events: none;
  z-index: 0;
}
.reel-glow-orb {
  position: absolute;
  top: -40px;
  right: -40px;
  width: 220px;
  height: 220px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 228, 92, 0.18) 0%, rgba(47, 75, 255, 0.2) 60%, transparent 80%);
  filter: blur(28px);
  pointer-events: none;
  z-index: 0;
}

/* ─── Reel Header ─── */
.reel-header {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px 10px;
  gap: 12px;
}

/* Pill Navigation */
.reel-nav {
  position: relative;
  display: inline-flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 999px;
  padding: 3px;
  gap: 2px;
}
.reel-thumb {
  position: absolute;
  top: 3px;
  left: 3px;
  border-radius: 999px;
  background: var(--lemon, #FFE45C);
  box-shadow: 0 4px 12px rgba(255, 228, 92, 0.4);
  transition: transform 400ms var(--spring-glide, cubic-bezier(0.22, 1, 0.36, 1)), width 400ms var(--spring-glide, cubic-bezier(0.22, 1, 0.36, 1)), height 300ms ease;
  pointer-events: none;
  z-index: 1;
}
.reel-step-btn {
  position: relative;
  z-index: 2;
  border: none;
  background: transparent;
  padding: 6px 14px;
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.7);
  border-radius: 999px;
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.2s ease;
}
.reel-step-btn:hover {
  color: #fff;
}
.reel-step-btn.is-active {
  color: var(--lemon-ink, #14152E);
}

/* Pause Button */
.reel-pause-btn {
  border: 1px solid rgba(255, 255, 255, 0.15);
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.85);
  border-radius: 999px;
  width: 34px;
  height: 34px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  cursor: pointer;
  transition: background-color 0.2s ease, transform 0.25s var(--spring-bouncy, cubic-bezier(0.34, 1.56, 0.64, 1));
}
.reel-pause-btn:hover {
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
  transform: scale(1.08);
}

/* ─── Reel Viewport ─── */
.reel-viewport {
  position: relative;
  z-index: 1;
  min-height: 290px;
  padding: 6px 16px 14px;
  display: flex;
  align-items: stretch;
}
.reel-scene {
  width: 100%;
  animation: reel-scene-enter 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes reel-scene-enter {
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.985);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

/* ─── Reel Progress Bar ─── */
.reel-progress-bar {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 3.5px;
  background: rgba(255, 255, 255, 0.09);
  overflow: hidden;
}
.reel-progress-fill {
  height: 100%;
  width: 100%;
  transform-origin: left center;
  background: linear-gradient(90deg, #2F4BFF 0%, #A78BFA 50%, #FFE45C 100%);
  animation: reel-fill-anim var(--reel-interval, 4500ms) linear infinite;
}
.reel-box.is-paused .reel-progress-fill {
  animation-play-state: paused;
}
@keyframes reel-fill-anim {
  from { transform: scaleX(0); }
  to   { transform: scaleX(1); }
}

/* ─── Common Scene Wrapper & Badges ─── */
.scene-wrap {
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
  justify-content: space-between;
}
.scene-badge-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.scene-live-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(239, 68, 68, 0.16);
  border: 1px solid rgba(239, 68, 68, 0.4);
  color: #FCA5A5;
  font-size: 11px;
  font-weight: 800;
  padding: 3px 8px;
  border-radius: 999px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.live-dot-red {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #EF4444;
  box-shadow: 0 0 8px #EF4444;
  animation: pulse-dot 1.4s ease-in-out infinite;
}
@keyframes pulse-dot {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.4; transform: scale(0.8); }
}
.scene-codec-tag {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.6);
  background: rgba(255, 255, 255, 0.07);
  padding: 3px 8px;
  border-radius: 6px;
}
.scene-pill-lemon {
  font-size: 11px;
  font-weight: 800;
  background: var(--lemon, #FFE45C);
  color: var(--lemon-ink, #14152E);
  padding: 3px 8px;
  border-radius: 999px;
}

/* ─── SCENE 0: Equalizer & Whisper ─── */
.eq-container {
  display: flex;
  align-items: flex-end;
  gap: 3px;
  height: 76px;
  padding: 10px 14px;
  background: rgba(10, 11, 26, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
}
.eq-bar-col {
  flex: 1;
  height: 100%;
  display: flex;
  align-items: flex-end;
}
.eq-bar-fill {
  width: 100%;
  border-radius: 3px 3px 0 0;
  transition: height 0.07s linear;
  min-height: 4px;
}

.scrubber-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 12px;
  background: rgba(255, 255, 255, 0.04);
  border-radius: 10px;
}
.scrubber-labels {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 11.5px;
}
.timecode-display {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--lemon, #FFE45C);
  font-weight: 700;
}
.tc-play-icon {
  font-size: 10px;
}
.tc-total {
  color: rgba(255, 255, 255, 0.45);
}
.scrub-track {
  position: relative;
  width: 100%;
  height: 5px;
  background: rgba(255, 255, 255, 0.12);
  border-radius: 999px;
  overflow: visible;
}
.scrub-fill {
  position: relative;
  height: 100%;
  background: linear-gradient(90deg, #2F4BFF, #FFE45C);
  border-radius: 999px;
}
.scrub-thumb {
  position: absolute;
  right: -4px;
  top: -3.5px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #FFE45C;
  box-shadow: 0 0 6px rgba(255, 228, 92, 0.8);
}

.whisper-vtt-box {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  padding: 9px 12px;
}
.vtt-meta {
  display: flex;
  justify-content: space-between;
  font-size: 10.5px;
  color: rgba(255, 255, 255, 0.45);
  margin-bottom: 4px;
}
.vtt-text {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.45;
  color: #fff;
}
.vtt-mark {
  color: var(--lemon, #FFE45C);
  font-weight: 700;
  margin-right: 4px;
}

/* ─── SCENE 1: XP Ring & Check Chips ─── */
.quiz-center-row {
  display: flex;
  align-items: center;
  gap: 20px;
}
.gauge-wrap {
  position: relative;
  width: 128px;
  height: 128px;
  flex-shrink: 0;
}
.gauge-svg {
  transform: rotate(0deg);
}
.gauge-track {
  fill: none;
  stroke: rgba(255, 255, 255, 0.1);
}
.gauge-fill {
  fill: none;
  stroke-linecap: round;
  transition: stroke-dashoffset 0.1s linear;
}
.gauge-content {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.gauge-val {
  font-size: 26px;
  font-weight: 800;
  color: #fff;
  line-height: 1;
}
.gauge-sub {
  font-size: 10.5px;
  color: rgba(255, 255, 255, 0.55);
  margin-top: 2px;
}
.xp-pop-badge {
  position: absolute;
  top: -4px;
  right: -6px;
  background: var(--lemon, #FFE45C);
  color: var(--lemon-ink, #14152E);
  font-size: 12px;
  font-weight: 800;
  padding: 3px 8px;
  border-radius: 999px;
  box-shadow: 0 4px 14px rgba(255, 228, 92, 0.45);
  animation: badge-pop-anim 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}
@keyframes badge-pop-anim {
  from {
    opacity: 0;
    transform: scale(0.3) rotate(-12deg);
  }
  to {
    opacity: 1;
    transform: scale(1) rotate(0deg);
  }
}

.quiz-chips-col {
  display: flex;
  flex-direction: column;
  gap: 7px;
  flex: 1;
}
.quiz-chip-item {
  display: flex;
  align-items: center;
  gap: 9px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-radius: 10px;
  padding: 6px 10px;
  opacity: 0;
  transform: translateX(10px);
  transition: opacity 0.35s ease, transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}
.quiz-chip-item.is-visible {
  opacity: 1;
  transform: translateX(0);
}
.chip-check-icon {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: rgba(16, 185, 129, 0.2);
  color: #34D399;
  border: 1px solid rgba(16, 185, 129, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 800;
  flex-shrink: 0;
}
.chip-text-wrap {
  display: flex;
  flex-direction: column;
}
.chip-title {
  font-size: 12px;
  font-weight: 700;
  color: #fff;
}
.chip-desc {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.5);
}
.quiz-footer-note {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.6);
  padding-top: 4px;
}
.qf-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #34D399;
}

/* ─── SCENE 2: Webinar & Cascading Chat ─── */
.webinar-chat-box {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 112px;
}
.chat-msg {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  opacity: 0;
  transform: translateY(12px);
  transition: opacity 0.38s ease, transform 0.38s cubic-bezier(0.22, 1, 0.36, 1);
}
.chat-msg.is-visible {
  opacity: 1;
  transform: translateY(0);
}
.chat-avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 800;
  flex-shrink: 0;
}
.student-avatar {
  background: rgba(47, 75, 255, 0.35);
  color: #93C5FD;
  border: 1px solid rgba(47, 75, 255, 0.5);
}
.instructor-avatar {
  background: var(--lemon, #FFE45C);
  color: var(--lemon-ink, #14152E);
}
.chat-bubble {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  padding: 7px 11px;
  flex: 1;
}
.instructor-bubble {
  background: rgba(255, 228, 92, 0.08);
  border-color: rgba(255, 228, 92, 0.25);
}
.chat-author {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 2px;
}
.author-name {
  font-size: 11px;
  font-weight: 700;
  color: #fff;
}
.author-tag {
  font-size: 9.5px;
  padding: 1px 5px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.6);
}
.pro-tag {
  background: var(--lemon, #FFE45C);
  color: var(--lemon-ink, #14152E);
  font-weight: 800;
}
.chat-text {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.4;
  color: rgba(255, 255, 255, 0.9);
}

.webinar-poll-card {
  background: rgba(10, 11, 26, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  padding: 9px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.poll-header {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  font-weight: 700;
  color: #fff;
}
.poll-bar-track {
  position: relative;
  width: 100%;
  height: 24px;
  background: rgba(255, 255, 255, 0.08);
  border-radius: 6px;
  overflow: hidden;
  display: flex;
  align-items: center;
}
.poll-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, #10B981 0%, #34D399 70%, #FFE45C 100%);
  border-radius: 6px 0 0 6px;
  display: flex;
  align-items: center;
  padding-left: 8px;
  transition: width 0.12s linear;
}
.poll-bar-label {
  font-size: 11px;
  font-weight: 800;
  color: #14152E;
  white-space: nowrap;
}
.poll-bar-no {
  margin-left: auto;
  padding-right: 8px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.5);
}
.poll-meta {
  display: flex;
  justify-content: space-between;
  font-size: 10px;
  color: rgba(255, 255, 255, 0.5);
}
.poll-badge-live {
  color: #34D399;
  font-weight: 700;
}

/* ─── SCENE 3: QR Certificate ─── */
.cert-card {
  display: flex;
  gap: 16px;
  align-items: center;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 14px;
  padding: 12px 14px;
  position: relative;
  overflow: hidden;
}
.qr-box-wrap {
  position: relative;
  width: 104px;
  height: 104px;
  background: #fff;
  border-radius: 8px;
  padding: 6px;
  flex-shrink: 0;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
  overflow: hidden;
}
.qr-matrix-svg {
  width: 100%;
  height: 100%;
}
.qr-laser-bar {
  position: absolute;
  left: 0;
  right: 0;
  height: 2.5px;
  background: #EF4444;
  box-shadow: 0 0 10px 3px rgba(239, 68, 68, 0.85);
  animation: laser-sweep 2.2s ease-in-out infinite alternate;
}
@keyframes laser-sweep {
  0%   { top: 4px; opacity: 0.8; }
  100% { top: calc(100% - 6px); opacity: 1; }
}

.cert-details {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
}
.cert-issuer {
  font-size: 10.5px;
  color: rgba(255, 255, 255, 0.5);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.cert-course {
  font-size: 13.5px;
  font-weight: 800;
  color: #fff;
  line-height: 1.25;
}
.cert-student {
  font-size: 11.5px;
  color: rgba(255, 255, 255, 0.8);
}
.cert-verify-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: rgba(16, 185, 129, 0.16);
  border: 1px solid rgba(16, 185, 129, 0.45);
  color: #34D399;
  padding: 3px 9px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 800;
  width: fit-content;
  margin-top: 4px;
  opacity: 0;
  transform: scale(0.85);
  transition: opacity 0.35s ease, transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.cert-verify-badge.is-verified {
  opacity: 1;
  transform: scale(1);
}
.verify-check-icon {
  font-size: 12px;
}
.cert-hash-note {
  font-size: 9.5px;
  color: rgba(255, 255, 255, 0.45);
  margin-top: 2px;
}
.cert-footer-tip {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.6);
  text-align: center;
  padding-top: 2px;
}

/* ─── Reduced Motion Overrides ─── */
@media (prefers-reduced-motion: reduce) {
  .reel-thumb,
  .reel-scene,
  .reel-progress-fill,
  .eq-bar-fill,
  .gauge-fill,
  .quiz-chip-item,
  .chat-msg,
  .poll-bar-fill,
  .qr-laser-bar,
  .cert-verify-badge {
    animation: none !important;
    transition: none !important;
  }
  .quiz-chip-item,
  .chat-msg,
  .cert-verify-badge {
    opacity: 1 !important;
    transform: none !important;
  }
}
`,Wm=[{id:"formats",dataCount:"4",targetNumber:4,label:"формата автотестов"},{id:"webinar",dataCount:"500",targetNumber:500,label:"мест на вебинаре"},{id:"labs",dataCount:"4",targetNumber:4,label:"браузерных тренажёра"},{id:"qr",dataCount:"QR",label:"проверка диплома",isQr:!0}];function Vm(o,u=880){const[s,d]=x.useState(0);return x.useEffect(()=>{if(typeof window<"u"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches){d(o);return}let p=null,m;const y=w=>{p===null&&(p=w);const E=w-p,g=Math.min(1,E/u),b=1-Math.pow(1-g,3);d(Math.round(o*b)),g<1&&(m=requestAnimationFrame(y))};return m=requestAnimationFrame(y),()=>{m&&cancelAnimationFrame(m)}},[o,u]),s}const Hm=({stat:o})=>{const u=Vm(o.targetNumber??0,880),s=o.isQr?"QR":u;return l.jsxs("div",{className:"stat-pill",style:Ae.statPill,children:[l.jsx("strong",{className:"tabular","data-count":o.dataCount,style:Ae.statStrong,children:s}),l.jsx("span",{style:Ae.statSpan,children:o.label})]})},zo=({variant:o,to:u,gotoLabel:s,className:d="",children:f})=>{const p=Qt(),m=x.useRef(null),y=x.useCallback(b=>{if(typeof window<"u"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;const N=m.current;if(!N)return;const M=N.getBoundingClientRect(),D=((b.clientX-M.left)/M.width-.5)*14,C=((b.clientY-M.top)/M.height-.5)*10;N.style.transform=`translate3d(${D.toFixed(1)}px, ${C.toFixed(1)}px, 0)`},[]),w=x.useCallback(()=>{const b=m.current;b&&(b.style.transform="")},[]),E=x.useCallback(()=>{p(u)},[p,u]),g=o==="primary"?Ae.btnPrimary:o==="lemon"?Ae.btnLemon:Ae.btnOutline;return l.jsx("button",{ref:m,type:"button",className:`btn ${g.className} ${d}`,"data-magnetic":!0,"data-goto":s,style:{...Ae.btnBase,...g.style},onMouseMove:y,onMouseLeave:w,onClick:E,children:f})},Qm=()=>l.jsxs("div",{className:"promo-copy",style:Ae.promoCopy,children:[l.jsxs("div",{className:"kinetic-kicker",style:Ae.kicker,children:[l.jsx("span",{className:"pill pill-pk",style:Ae.pillPk,children:"Интерактивная LMS-платформа"}),l.jsx("span",{className:"pill pill-soft",style:Ae.pillSoft,children:"Бесплатный старт"})]}),l.jsxs("h1",{className:"ad-h1",style:Ae.adH1,"aria-label":"Профессия в IT через практику, а не лекции",children:[l.jsx("span",{className:"line-mask",style:Ae.lineMask,children:l.jsx("span",{className:"line-rise d1",style:Ae.lineRiseD1,children:"Профессия в IT"})}),l.jsx("span",{className:"line-mask",style:Ae.lineMask,children:l.jsxs("span",{className:"line-rise d2",style:Ae.lineRiseD2,children:["через ",l.jsx("span",{className:"hl-wipe",style:Ae.hlWipe,children:"практику"}),","]})}),l.jsx("span",{className:"line-mask",style:Ae.lineMask,children:l.jsx("span",{className:"line-rise d3",style:Ae.lineRiseD3,children:"а не лекции."})})]}),l.jsx("p",{className:"ad-sub",style:Ae.adSub,children:"Защищённое видео с субтитрами, 4 формата автотестов, тренажёры кода и UI, вебинары до 500 мест и официальный QR-диплом — в одном окне."}),l.jsx("div",{className:"stat-strip","aria-label":"Платформа в цифрах",style:Ae.statStrip,children:Wm.map(o=>l.jsx(Hm,{stat:o},o.id))}),l.jsxs("div",{className:"ad-cta-row",style:Ae.ctaRow,children:[l.jsx(zo,{variant:"primary",to:"/demo",gotoLabel:"demo",className:"btn-primary btn-lg btn-sheen",children:"Попробовать бесплатно →"}),l.jsx(zo,{variant:"lemon",to:"/apply",gotoLabel:"apply",className:"btn-lemon btn-lg",children:"Подобрать курс"}),l.jsx(zo,{variant:"outline",to:"/demo",gotoLabel:"demo",className:"btn-outline btn-lg",children:"Мини-тест"})]}),l.jsx("style",{children:Xm})]}),qm=()=>l.jsxs("section",{className:"facet-panel promo-split",id:"panel-promo",role:"tabpanel","aria-labelledby":"tab-promo","data-panel":"promo",style:Ae.promoSplit,children:[l.jsx(Qm,{}),l.jsx(Bm,{})]}),Ae={promoSplit:{display:"grid",gridTemplateColumns:"minmax(0, 1.08fr) minmax(0, 0.92fr)",gap:"24px",alignItems:"stretch",width:"100%"},promoCopy:{padding:"12px 6px 12px 12px",display:"flex",flexDirection:"column",justifyContent:"center",gap:"4px",minWidth:0},kicker:{display:"flex",flexWrap:"wrap",gap:"8px",marginBottom:"8px"},pillPk:{display:"inline-flex",alignItems:"center",gap:"6px",padding:"5px 11px",borderRadius:"999px",fontSize:"12px",fontWeight:700,background:"rgb(var(--pink-soft, 253 231 242))",color:"rgb(var(--pink, 216 27 122))"},pillSoft:{display:"inline-flex",alignItems:"center",gap:"6px",padding:"5px 11px",borderRadius:"999px",fontSize:"12px",fontWeight:700,background:"rgb(var(--surface-soft, 245 247 253))",color:"rgb(var(--muted, 91 94 120))",border:"1px solid rgb(var(--border, 218 223 240))"},adH1:{margin:"6px 0 0",fontFamily:"'Unbounded', 'Golos Text', system-ui, sans-serif",fontSize:"clamp(1.52rem, 2.7vw, 2.28rem)",fontWeight:800,lineHeight:1.12,letterSpacing:"-0.03em",color:"rgb(var(--ink, 20 21 46))"},lineMask:{display:"block",overflow:"hidden",paddingBottom:"3px"},lineRiseD1:{display:"inline-block",animationDelay:"0.08s"},lineRiseD2:{display:"inline-block",animationDelay:"0.18s"},lineRiseD3:{display:"inline-block",animationDelay:"0.28s"},hlWipe:{position:"relative",display:"inline-block",padding:"0 0.22em 0.04em",color:"var(--lemon-ink, #14152E)",zIndex:1},adSub:{margin:"11px 0 0",color:"rgb(var(--muted, 91 94 120))",fontSize:"0.94rem",maxWidth:"475px",lineHeight:1.5,overflowWrap:"anywhere"},statStrip:{marginTop:"15px",display:"grid",gridTemplateColumns:"repeat(4, minmax(0, 1fr))",gap:"8px"},statPill:{padding:"9px 10px",borderRadius:"13px",background:"rgb(var(--card-soft, 243 246 254))",border:"1px solid rgb(var(--border, 214 221 240))"},statStrong:{display:"block",fontFamily:"'Unbounded', 'Golos Text', system-ui, sans-serif",fontSize:"1.12rem",lineHeight:1.1,color:"rgb(var(--link, 47 75 255))",fontVariantNumeric:"tabular-nums"},statSpan:{display:"block",marginTop:"3px",fontSize:"11px",color:"rgb(var(--muted, 91 94 120))",lineHeight:1.24},ctaRow:{marginTop:"18px",display:"flex",flexWrap:"wrap",alignItems:"center",gap:"9px"},btnBase:{display:"inline-flex",alignItems:"center",justifyContent:"center",gap:"8px",borderRadius:"14px",fontWeight:700,cursor:"pointer",whiteSpace:"nowrap",padding:"11px 18px",fontSize:"13.5px",fontFamily:"inherit",transition:"transform 0.15s ease, background-color 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease",willChange:"transform"},btnPrimary:{className:"btn-primary",style:{background:"rgb(var(--cobalt, 47 75 255))",color:"#FFFFFF",border:"1px solid transparent",boxShadow:"0 10px 24px rgba(47, 75, 255, 0.26)"}},btnLemon:{className:"btn-lemon",style:{background:"var(--lemon, #FFE45C)",color:"var(--lemon-ink, #14152E)",border:"1px solid transparent",boxShadow:"0 6px 18px rgba(255, 228, 92, 0.35)"}},btnOutline:{className:"btn-outline",style:{background:"rgb(var(--surface, 255 255 255))",color:"rgb(var(--ink, 20 21 46))",border:"1px solid rgb(var(--border-strong, 184 194 224))"}}},Xm=`
/* Line-mask & Line-rise kinetic animations */
.line-mask {
  display: block;
  overflow: hidden;
  padding-bottom: 3px;
}

.line-rise {
  display: inline-block;
  animation: hero-line-rise .72s var(--spring-snappy, cubic-bezier(.2,.8,.2,1)) backwards;
}

.line-rise.d1 { animation-delay: .08s; }
.line-rise.d2 { animation-delay: .18s; }
.line-rise.d3 { animation-delay: .28s; }

@keyframes hero-line-rise {
  from { opacity: 0; transform: translateY(108%) rotate(1.5deg); }
  to { opacity: 1; transform: none; }
}

/* Lemon highlight wipe on 'практику' */
.hl-wipe {
  position: relative;
  display: inline-block;
  padding: 0 .22em .04em;
  color: var(--lemon-ink, #14152E);
  z-index: 1;
}

.hl-wipe::before {
  content: "";
  position: absolute;
  inset: 2px 0 0;
  background: var(--lemon, #FFE45C);
  border-radius: 10px;
  z-index: -1;
  transform-origin: left;
  animation: hero-wipe-x .72s .36s var(--spring-bouncy, cubic-bezier(.175,.885,.32,1.275)) backwards;
}

@keyframes hero-wipe-x {
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
}

/* Subheader slide-up animation */
.ad-sub {
  animation: hero-slide-up .64s .32s var(--spring-snappy, cubic-bezier(.2,.8,.2,1)) backwards;
}

@keyframes hero-slide-up {
  from { opacity: 0; transform: translateY(16px) scale(.98); }
  to { opacity: 1; transform: none; }
}

/* Stat pill pop & hover physics */
.stat-pill {
  transition: transform .35s var(--spring-bouncy, cubic-bezier(.175,.885,.32,1.275)), border-color .2s ease, box-shadow .25s ease;
  animation: hero-stat-pop .65s var(--spring-bouncy, cubic-bezier(.175,.885,.32,1.275)) backwards;
}

.stat-pill:nth-child(1) { animation-delay: .36s; }
.stat-pill:nth-child(2) { animation-delay: .43s; }
.stat-pill:nth-child(3) { animation-delay: .50s; }
.stat-pill:nth-child(4) { animation-delay: .57s; }

@keyframes hero-stat-pop {
  from { opacity: 0; transform: translateY(18px) scale(.92); }
  to { opacity: 1; transform: none; }
}

.stat-pill:hover {
  transform: translateY(-4px) scale(1.03);
  border-color: rgb(var(--link, 47 75 255));
  box-shadow: 0 12px 24px rgba(47, 75, 255, .14);
}

/* CTA row entry animation */
.ad-cta-row {
  animation: hero-slide-up .68s .52s var(--spring-snappy, cubic-bezier(.2,.8,.2,1)) backwards;
}

/* Button hover feedback */
.btn:hover:not(:disabled) {
  filter: brightness(1.05);
}

.btn:active:not(:disabled) {
  transform: translateY(1px);
}

/* Primary button shimmer */
.btn-sheen {
  position: relative;
  overflow: hidden;
}

.btn-sheen::after {
  content: "";
  position: absolute;
  top: -50%;
  left: -60%;
  width: 40%;
  height: 200%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.28), transparent);
  transform: rotate(25deg);
  animation: hero-btn-sheen 4.2s infinite ease-in-out;
}

@keyframes hero-btn-sheen {
  0%, 75% { left: -60%; }
  100% { left: 140%; }
}

/* Responsive queries */
@media (max-width: 980px) {
  .promo-split {
    grid-template-columns: 1fr !important;
  }
}

@media (max-width: 640px) {
  .stat-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  }
}

/* Prefers-reduced-motion safety */
@media (prefers-reduced-motion: reduce) {
  .line-rise,
  .hl-wipe::before,
  .ad-sub,
  .stat-pill,
  .ad-cta-row,
  .btn-sheen::after {
    animation: none !important;
    transform: none !important;
    transition: none !important;
  }
}
`;function zl(o,u,s){let f=0,p=0;const m=[0];let y=0,w=0;const E=(N,M)=>(-o*(N-1)-u*M)/s;for(let N=0;N<300;N++){const M=p,D=E(f,p),C=p+.5*.008*D,z=E(f+.5*.008*M,p+.5*.008*D),B=p+.5*.008*z,H=E(f+.5*.008*C,p+.5*.008*z),R=p+.008*H,T=E(f+.008*B,p+.008*H);if(f+=.008/6*(M+2*C+2*B+R),p+=.008/6*(D+2*z+2*H+T),w+=.008,m.push(f),Math.abs(1-f)<.002&&Math.abs(p)<.005){if(y+=1,y>6)break}else y=0}m[m.length-1]=1;const g=34,b=[];for(let N=0;N<=g;N++){const M=N/g*(m.length-1),D=Math.floor(M),C=M-D,z=m[D]+(m[Math.min(m.length-1,D+1)]-m[D])*C;b.push(z.toFixed(4))}return{durationMs:Math.round(w*1e3),easing:`linear(${b.join(",")})`}}const $o={snappy:zl(360,28,1),bouncy:zl(400,19,.9),gentle:zl(190,24,1.1),glide:zl(420,42,1)},Ym={snappy:"cubic-bezier(.22, 1, .36, 1)",bouncy:"cubic-bezier(.34, 1.56, .64, 1)",gentle:"cubic-bezier(.2, .85, .3, 1)",glide:"cubic-bezier(.22, 1, .36, 1)"};function Km(){var o;try{return typeof window<"u"&&typeof((o=window.CSS)==null?void 0:o.supports)=="function"&&window.CSS.supports("animation-timing-function","linear(0, 1)")}catch{return!1}}function Rr(){var o;try{return typeof window<"u"&&((o=window.matchMedia)==null?void 0:o.call(window,"(prefers-reduced-motion: reduce)").matches)}catch{return!1}}function Gm(){if(!(typeof document>"u")&&Km())try{const o=document.documentElement;Object.keys($o).forEach(u=>{o.style.setProperty(`--spring-${u}`,$o[u].easing)})}catch{}}typeof window<"u"&&Gm();function bi(o,u,s){if(Rr())return;let d;if(!o)return;typeof o=="string"?d=Array.from(document.querySelectorAll(o)):o instanceof Element?d=[o]:d=Array.from(o);const f=s??{},p=f.spring??"snappy",m=$o[p],y=f.duration??m.durationMs,w=f.stagger??0,E=f.fill??"both";d.forEach((g,b)=>{if(!(g instanceof HTMLElement)&&!(g instanceof SVGElement)||typeof g.animate!="function")return;const N=(f.delay??0)+b*w;try{g.animate(u,{duration:y,delay:N,easing:m.easing,fill:E})}catch{g.animate(u,{duration:y,delay:N,easing:Ym[p],fill:E})}})}function an(o){o&&(Rr()||typeof o.animate=="function"&&o.animate([{transform:"translateX(0)"},{transform:"translateX(-7px)"},{transform:"translateX(6px)"},{transform:"translateX(-4px)"},{transform:"translateX(3px)"},{transform:"translateX(0)"}],{duration:360,easing:"ease-out"}))}let Ll=20,Fr=0,Yc=0;function Do(o){const u=o.getBoundingClientRect();return{x:u.left+u.width/2,y:u.top+u.height/2}}function Jm(o,u=12){if(typeof document>"u"||Rr()||typeof document.createElement("span").animate!="function")return;const s="getBoundingClientRect"in o?Do(o):o,d=u||12;for(let f=0;f<d;f++){const p=document.createElement("span");p.setAttribute("aria-hidden","true"),p.style.cssText="position:fixed;left:0;top:0;width:7px;height:7px;border-radius:50%;background:#ffd84d;box-shadow:0 0 6px rgba(255,216,77,0.8),0 0 0 1px #14152e;pointer-events:none;z-index:9999;will-change:transform,opacity;",document.body.appendChild(p);const m=f/d*Math.PI*2+(Math.random()*.4-.2),y=32+Math.random()*36,w=550+Math.random()*250,E=p.animate([{transform:`translate3d(${s.x}px, ${s.y}px, 0) scale(1)`,opacity:1},{transform:`translate3d(${s.x+Math.cos(m)*y}px, ${s.y+Math.sin(m)*y}px, 0) scale(0.2)`,opacity:0}],{duration:w,easing:"ease-out"}),g=()=>{p.remove()};E.onfinish=g,E.oncancel=g}}function md(o,u,s="+40 XP"){if(!o||!u||typeof document>"u"||Rr()||typeof o.animate!="function")return Promise.resolve();const d=Do(o),f=Do(u),p=24,m={x:Math.min(Math.max(f.x,p),Math.max(p,window.innerWidth-p)),y:Math.min(Math.max(f.y,p),Math.max(p,window.innerHeight-p))};Jm(d,8);const y=document.createElement("span");y.textContent=s,y.setAttribute("aria-hidden","true"),y.style.cssText="position:fixed;left:0;top:0;z-index:9999;font-weight:900;font-size:15px;line-height:1;padding:5px 12px;border-radius:999px;background:#14152e;color:#ffd84d;box-shadow:0 4px 16px rgba(20,21,46,0.38),0 0 0 1px rgba(255,216,77,0.45);pointer-events:none;white-space:nowrap;will-change:transform,opacity;",document.body.appendChild(y);const w=(y.offsetWidth||56)/2,E=(y.offsetHeight||26)/2,g={x:(d.x+m.x)/2+(m.x<d.x?-30:30),y:Math.min(d.y,m.y)-65},b=(N,M)=>`translate3d(${N.x-w}px, ${N.y-E}px, 0) scale(${M})`;return new Promise(N=>{const M=y.animate([{transform:b(d,.4),opacity:0},{transform:b({x:d.x,y:d.y-28},1.35),opacity:1,offset:.18},{transform:b(g,1.1),opacity:1,offset:.55},{transform:b(m,.55),opacity:.9}],{duration:1050,easing:"cubic-bezier(.3, .7, .4, 1)"}),D=()=>{y.remove(),N()};M.onfinish=D,M.oncancel=D})}function Dl(o,u){var b,N;const s=(u==null?void 0:u.runToken)??++Yc,d=(u==null?void 0:u.pillEl)??(typeof document<"u"?document.getElementById("td-xp"):null),f=(u==null?void 0:u.numEl)??(typeof document<"u"?document.getElementById("td-xp-num"):null),p=(u==null?void 0:u.barEl)??(typeof document<"u"?document.getElementById("td-bar"):null);Fr&&typeof window<"u"&&(window.cancelAnimationFrame(Fr),Fr=0);const m=(u==null?void 0:u.currentXp)??Ll,y=Math.min(100,Math.max(0,o));if(d&&!Rr()&&(d.classList.remove("xp-bump"),typeof d.offsetWidth=="number"&&d.offsetWidth,d.classList.add("xp-bump"),typeof d.animate=="function"))try{d.animate([{transform:"scale(1)"},{transform:"scale(1.28)"},{transform:"scale(1)"}],{duration:450,easing:"cubic-bezier(.34, 1.56, .64, 1)"})}catch{}if(p&&(p.style.width=`${y}%`,p.classList.toggle("is-full",y>=100)),Rr()||typeof window>"u"||!window.requestAnimationFrame)return Ll=y,f&&(f.textContent=String(y)),(b=u==null?void 0:u.onUpdate)==null||b.call(u,y),(N=u==null?void 0:u.onComplete)==null||N.call(u,y),s;const w=(u==null?void 0:u.duration)??500,E=performance.now(),g=M=>{var z,B,H;if(s!==Yc)return;const D=Math.min(1,(M-E)/w),C=Math.round(m+(y-m)*D);Ll=C,f&&(f.textContent=String(C)),(z=u==null?void 0:u.onUpdate)==null||z.call(u,C),D<1?Fr=window.requestAnimationFrame(g):(Ll=y,f&&(f.textContent=String(y)),(B=u==null?void 0:u.onUpdate)==null||B.call(u,y),(H=u==null?void 0:u.onComplete)==null||H.call(u,y),Fr=0)};return Fr=window.requestAnimationFrame(g),s}const Zm=x.forwardRef(function({xp:u,id:s="td-xp",numId:d="td-xp-num",className:f="",numRef:p},m){return l.jsxs("span",{id:s,ref:m,className:`pill pill-lm tabular xp-pill ${f}`.trim(),title:"Ваш XP",style:{transformOrigin:"center"},children:[l.jsx("svg",{width:"14",height:"14",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.4",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",style:{flexShrink:0},children:l.jsx("path",{d:"M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"})}),l.jsx("span",{id:d,ref:p,children:u})," XP"]})}),eh=x.forwardRef(function({xp:u,maxXp:s=100,id:d="td-bar",className:f=""},p){const m=Math.min(100,Math.max(0,Math.round(u/s*100))),y=m>=100;return l.jsx("div",{className:`xp-meter ${f}`.trim(),role:"progressbar","aria-valuenow":u,"aria-valuemin":0,"aria-valuemax":s,"aria-label":"Прогресс набранного опыта XP",children:l.jsx("div",{id:d,ref:p,className:`xp-meter-fill ${y?"is-full":""}`.trim(),style:{width:`${m}%`}})})}),th=x.forwardRef(function({xp:u,maxXp:s=100,title:d="Пройдите быстрый тест-драйв",subtitle:f="Ответьте на 2 вопроса из разных треков платформы — опыт прилетит прямо в счётчик.",tagLabel:p="Живая проверка навыков",showInfo:m=!0,className:y="",onMaxReached:w,pillRef:E,numRef:g,barRef:b},N){const M=x.useRef(null),D=x.useRef(null),C=x.useRef(null),z=E||M,B=g||D,H=b||C,[R,T]=x.useState(u),q=x.useRef(u);return x.useImperativeHandle(N,()=>({pillElement:z.current,numElement:B.current,barElement:H.current})),x.useEffect(()=>{if(q.current!==u){const Y=q.current;q.current=u,Dl(u,{pillEl:z.current,numEl:B.current,barEl:H.current,currentXp:Y,onUpdate:ne=>T(ne),onComplete:ne=>{T(ne),ne>=s&&w&&w()}})}},[u,s,w,z,B,H]),l.jsxs("div",{className:`xp-meter-wrap ${y}`.trim(),children:[l.jsxs("div",{className:"xp-meter-header",children:[p&&l.jsx("span",{className:"pill",children:p}),l.jsx(Zm,{xp:R,ref:z,numRef:B})]}),m&&l.jsxs("div",{children:[d&&l.jsx("h2",{className:"font-display",style:{margin:0,fontSize:"1.18rem",letterSpacing:"-0.02em",fontWeight:700},children:d}),f&&l.jsx("p",{style:{margin:"5px 0 10px",fontSize:"13px",color:"rgb(var(--muted))",lineHeight:1.45},children:f})]}),l.jsx(eh,{xp:u,maxXp:s,ref:H})]})}),nh=[{id:"1",titlePrefix:"1. Python: что вернёт ",code:"len([1, 2, 3, 4])",titleSuffix:"?",options:[{id:"1-a",label:"3 — индексы начинаются с нуля",letter:"A",isCorrect:!1},{id:"1-b",label:"4 - общее число элементов списка",letter:"B",isCorrect:!0}]},{id:"2",titlePrefix:"2. UI/UX: минимальный контраст обычного текста по ",code:"WCAG AA",titleSuffix:"?",options:[{id:"2-a",label:"4.5:1 - стандарт читаемости",letter:"A",isCorrect:!0},{id:"2-b",label:"1.5:1 — достаточно на белом фоне",letter:"B",isCorrect:!1}]}],Kc="Выберите варианты — сервер на платформе проверяет тесты так же, не раскрывая эталон клиенту.",rh=({questions:o=nh,onCorrect:u,onIncorrect:s,onReset:d,xpTarget:f="#td-xp",pointsPerQuestion:p=50,className:m="",style:y})=>{const[w,E]=x.useState({}),[g,b]=x.useState({}),[N,M]=x.useState(Kc),[D,C]=x.useState("normal"),z=x.useRef(null),B=Object.keys(w).length>0,H=x.useCallback((T,q,Y)=>{const ne=T.currentTarget,ue=q.id,Ee=!!g[ue];if(E(de=>({...de,[ue]:Y.id})),Y.isCorrect){if(b(de=>{const Ve={...de,[ue]:!0},re=Object.values(Ve).filter(Boolean).length,me=o.length;return re>=me?M("Отлично! Все вопросы решены правильно — 100 XP набрано!"):M(`Верно! +${p} XP начислено — ответьте на второй вопрос.`),Ve}),C("ok"),!Ee){u&&u(ne,p);try{let de=null;typeof f=="string"?de=document.querySelector(f):f instanceof Element&&(de=f),!de&&typeof document<"u"&&(de=document.getElementById("td-xp")),de&&md(ne,de,`+${p} XP`)}catch{}}}else b(de=>({...de,[ue]:!1})),M("Неверно — попробуйте другой вариант."),C("error"),an(ne),s&&s(ne)},[g,o.length,p,u,s,f]),R=x.useCallback(()=>{E({}),b({}),M(Kc),C("normal"),d&&d()},[d]);return l.jsxs("div",{ref:z,className:`quiz-card ${m}`.trim(),style:y,id:"td-questions-container",children:[l.jsx("div",{className:"quiz-questions-list",id:"td-questions",children:o.map(T=>{const q=w[T.id];return l.jsxs("div",{className:"quiz-question-block","data-question-id":T.id,children:[l.jsxs("h3",{className:"quiz-question-title",children:[T.titlePrefix,T.code&&l.jsx("code",{className:"quiz-question-code",children:T.code}),T.titleSuffix]}),l.jsx("div",{className:"quiz-options-group",role:"group","aria-label":T.titlePrefix,children:T.options.map(Y=>{const ne=q===Y.id;let ue="",Ee=Y.letter;return ne&&(Y.isCorrect?(ue="is-ok",Ee="✓"):(ue="is-no",Ee="✕")),l.jsxs("button",{type:"button",className:`quiz-choice ${ue}`.trim(),"data-q":T.id,"data-ok":Y.isCorrect?"1":"0","aria-pressed":ne,onClick:de=>H(de,T,Y),children:[l.jsx("span",{className:"quiz-choice-text",children:Y.label}),l.jsx("span",{className:"quiz-choice-badge","aria-hidden":"true",children:Ee})]},Y.id)})})]},T.id)})}),l.jsxs("div",{className:"quiz-footer",children:[l.jsx("div",{id:"td-status",className:`quiz-status ${D==="ok"?"is-ok-msg":D==="error"?"is-no-msg":""}`.trim(),"aria-live":"polite",children:N}),B&&l.jsxs("button",{type:"button",id:"td-reset",className:"quiz-reset-btn",onClick:R,"aria-label":"Сбросить ответы квиза",children:[l.jsxs("svg",{width:"13",height:"13",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:[l.jsx("path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"}),l.jsx("path",{d:"M3 3v5h5"})]}),"Сбросить"]})]})]})},Gc=[{id:"code-order",number:1,title:"Порядок кода",tag:"Python · Алгоритмы",subtitle:"Соберите алгоритм Python из перепутанных строк.",desc:"Переставьте логические блоки функции фильтрации в правильном порядке вызова и возврата.",xp:25,icon:"def",accentColor:"#FFE45C"},{id:"bug-hunt",number:2,title:"Охота на баг",tag:"JS · Дебаг",subtitle:"Найдите скрытую логическую ошибку в функции JS.",desc:"Найдите строку, где вместо строгого сравнения происходит непреднамеренное присваивание.",xp:25,icon:"</>",accentColor:"#60A5FA"},{id:"wcag-contrast",id_alias:"wcag",number:3,title:"WCAG-контраст",tag:"UI/UX · Доступность",subtitle:"Подберите пару цветов под стандарт AA.",desc:"Проверьте цветовой контраст текста и фона. Достигните минимального коэффициента 4.5:1 для обычного текста.",xp:25,icon:"4.5:1",accentColor:"#34D399"},{id:"brackets-balance",id_alias:"brackets",number:4,title:"Баланс скобок",tag:"Стек · Синтаксис",subtitle:"Проверка вложенного синтаксиса через стек.",desc:"Пошаговый тренажёр валидации вложенных круглых, квадратных и фигурных скобок с LIFO-структурой.",xp:25,icon:"{ }",accentColor:"#F472B6"}],ih=({onXpEarned:o,onOpenRegister:u,onOpenCourses:s,className:d="",style:f={}})=>{const p=Qt(),[m,y]=x.useState(0),[w,E]=x.useState({}),g=x.useMemo(()=>[{id:"c",text:"    return [x for x in nums if x > 0]",correctIdx:2},{id:"a",text:"def filter_positives(nums):",correctIdx:0},{id:"b",text:'    """Фильтрует только положительные числа"""',correctIdx:1}],[]),[b,N]=x.useState(g),M=x.useMemo(()=>b.every((_,V)=>_.correctIdx===V),[b]),[D,C]=x.useState(null),z=x.useMemo(()=>[{id:1,fg:"#888888",bg:"#FFFFFF",ratio:"3.5:1",pass:!1,label:"Серый на белом (Недостаточно)"},{id:2,fg:"#2F4BFF",bg:"#FFFFFF",ratio:"4.6:1",pass:!0,label:"Кобальт на белом (AA Pass ✓)"},{id:3,fg:"#14152E",bg:"#FFE45C",ratio:"12.6:1",pass:!0,label:"Чернила на лимоне (AAA Pass ✓)"}],[]),[B,H]=x.useState(0),R=x.useMemo(()=>["{","[","(",")","]","}"],[]),[T,q]=x.useState(0),Y=x.useCallback((_,V)=>{w[_]||(E(G=>({...G,[_]:!0})),o&&o(25,V))},[w,o]),ne=(_,V,G)=>{G.stopPropagation();const se=V==="up"?_-1:_+1;if(se<0||se>=b.length)return;const U=[...b],J=U[_];U[_]=U[se],U[se]=J,N(U),U.every((Q,S)=>Q.correctIdx===S)&&Y(0,G.currentTarget)},ue=(_,V)=>{C(_),_===2&&Y(1,V.currentTarget)},Ee=(_,V)=>{H(_),z[_].pass&&Y(2,V.currentTarget)},de=_=>{const V=(T+1)%(R.length+1);q(V),V===R.length&&Y(3,_.currentTarget)},Ve=x.useMemo(()=>{const _=[];for(let V=0;V<T;V++){const G=R[V];G==="{"||G==="["||G==="("?_.push(G):_.pop()}return _},[T,R]),re=()=>{u?u():p("/apply")},me=()=>{s?s():p("/courses")};return l.jsxs("div",{className:`labs-showcase-card ${d}`,style:{...lh,...f},"aria-label":"Витрина интерактивных тренажёров",role:"region",children:[l.jsxs("div",{style:ah,children:[l.jsxs("div",{style:oh,children:[l.jsx("span",{className:"pill pill-lm",style:Jc,children:"4 встроенных тренажёра"}),l.jsxs("span",{style:sh,children:[l.jsx("svg",{width:"13",height:"13",viewBox:"0 0 24 24",fill:"none",stroke:"#FFE45C",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:l.jsx("polygon",{points:"13 2 3 14 12 14 11 22 21 10 12 10 13 2"})}),"+25 XP за каждый"]})]}),l.jsx("h2",{className:"font-display",style:uh,children:"Практика вместо переписывания"}),l.jsxs("p",{style:ch,children:["За каждую лабораторию начисляется ",l.jsx("strong",{children:"+25 XP"}),", а прогресс двигает ранг от «Новичка» до «Легенды». Попробуйте прямо сейчас:"]})]}),l.jsx("div",{className:"labs-tiles-grid",style:dh,role:"tablist","aria-label":"Список интерактивных тренажёров",children:Gc.map((_,V)=>{const G=m===V,se=w[V];return l.jsxs("div",{tabIndex:0,role:"tab","aria-selected":G,"aria-controls":`lab-panel-${V}`,id:`lab-tab-${V}`,className:`lab-tile ${G?"lab-tile-active":""}`,style:{...fh,...G?ph:{},...se?mh:{}},onClick:()=>y(G?null:V),onKeyDown:U=>{(U.key==="Enter"||U.key===" ")&&(U.preventDefault(),y(G?null:V))},children:[l.jsxs("div",{style:hh,children:[l.jsxs("div",{style:gh,children:[l.jsx("span",{style:xh,children:_.icon}),l.jsx("strong",{style:vh,children:_.title})]}),l.jsx("span",{style:{...yh,...se?bh:{}},title:se?"Лаборатория пройдена (+25 XP)":"Награда за решение",children:se?"✓ 25 XP":`+${_.xp} XP`})]}),l.jsx("div",{style:wh,children:_.subtitle}),l.jsxs("div",{style:kh,children:[l.jsx("span",{style:Sh,children:_.tag}),l.jsx("span",{style:jh,children:G?"Свернуть ▲":"Тест-драйв ▶"})]})]},_.title)})}),m!==null&&l.jsxs("div",{id:`lab-panel-${m}`,role:"tabpanel","aria-labelledby":`lab-tab-${m}`,className:"lab-sandbox-panel",style:Ch,children:[l.jsxs("div",{style:Nh,children:[l.jsxs("div",{style:{display:"flex",alignItems:"center",gap:8},children:[l.jsxs("span",{style:{...Jc,fontSize:"11px",padding:"2px 8px"},children:["Мини-лаборатория #",m+1]}),l.jsx("strong",{style:{fontSize:"13px",color:"#fff"},children:Gc[m].title})]}),l.jsx("button",{type:"button",onClick:()=>y(null),style:Eh,"aria-label":"Закрыть предпросмотр тренажёра",children:"✕"})]}),m===0&&l.jsxs("div",{style:Ml,children:[l.jsx("div",{style:Tl,children:"Переставьте строки кода так, чтобы функция принимала список и возвращала только положительные числа:"}),l.jsx("div",{style:{display:"grid",gap:6,margin:"8px 0"},children:b.map((_,V)=>l.jsxs("div",{style:{...Fh,borderLeft:_.correctIdx===V?"3px solid #34D399":"3px solid #F59E0B"},children:[l.jsx("code",{style:Ph,children:_.text}),l.jsxs("div",{style:{display:"flex",gap:4},children:[l.jsx("button",{type:"button",disabled:V===0,onClick:G=>ne(V,"up",G),style:Zc,"aria-label":"Переместить строку вверх",children:"▲"}),l.jsx("button",{type:"button",disabled:V===b.length-1,onClick:G=>ne(V,"down",G),style:Zc,"aria-label":"Переместить строку вниз",children:"▼"})]})]},_.id))}),l.jsx("div",{style:Il,children:M?l.jsx("div",{style:$l,children:"✓ Алгоритм собран верно! Синтаксис Python и отступы корректны (+25 XP)."}):l.jsxs("div",{style:gi,children:["Подсказка: сначала идёт объявление ",l.jsx("code",{children:"def"}),", затем docstring, затем ",l.jsx("code",{children:"return"}),"."]})})]}),m===1&&l.jsxs("div",{style:Ml,children:[l.jsx("div",{style:Tl,children:"Кликните по строке с критической ошибкой, нарушающей безопасность:"}),l.jsxs("div",{style:{display:"grid",gap:4,margin:"8px 0",fontFamily:"monospace",fontSize:"12px"},children:[l.jsxs("div",{style:{..._l,...D===1?Lo:{}},onClick:_=>ue(1,_),children:[l.jsx("span",{style:Al,children:"1"}),l.jsx("span",{children:"function verifyRole(user) {"})]}),l.jsxs("div",{style:{..._l,...D===2?Rh:{}},onClick:_=>ue(2,_),children:[l.jsx("span",{style:Al,children:"2"}),l.jsxs("span",{children:["  if (user.role = 'admin') { ",l.jsx("span",{style:{opacity:.6},children:"// <-- Кликните для проверки"})]})]}),l.jsxs("div",{style:{..._l,...D===3?Lo:{}},onClick:_=>ue(3,_),children:[l.jsx("span",{style:Al,children:"3"}),l.jsx("span",{children:"    return 'Доступ разрешён';"})]}),l.jsxs("div",{style:{..._l,...D===4?Lo:{}},onClick:_=>ue(4,_),children:[l.jsx("span",{style:Al,children:"4"}),l.jsx("span",{children:"  }"})]})]}),l.jsx("div",{style:Il,children:D===2?l.jsxs("div",{style:$l,children:["✓ Точно! Одинарное равно ",l.jsx("code",{children:"="})," перезаписывает роль, делая условие всегда истинным. Нужно ",l.jsx("code",{children:"==="})," (+25 XP)."]}):D!==null?l.jsx("div",{style:gi,children:"В этой строке ошибки нет. Обратите внимание на оператор сравнения внутри условия."}):l.jsx("div",{style:gi,children:"Нажмите на строку, в которой допущена логическая ошибка."})})]}),m===2&&l.jsxs("div",{style:Ml,children:[l.jsx("div",{style:Tl,children:"Выберите цветовую пару, проходящую международный критерий WCAG AA (контраст ≥ 4.5:1):"}),l.jsx("div",{style:{display:"grid",gap:6,margin:"8px 0"},children:z.map((_,V)=>l.jsxs("button",{type:"button",onClick:G=>Ee(V,G),style:{...zh,border:B===V?"2px solid #FFE45C":"1px solid rgba(255,255,255,0.15)"},children:[l.jsxs("div",{style:{display:"flex",alignItems:"center",gap:10},children:[l.jsx("span",{style:{display:"inline-block",width:48,height:24,borderRadius:6,background:_.bg,color:_.fg,fontWeight:700,fontSize:"11px",lineHeight:"24px",textAlign:"center",border:"1px solid rgba(255,255,255,0.2)"},children:"Aa"}),l.jsx("span",{style:{fontSize:"12px",color:"#fff"},children:_.label})]}),l.jsx("span",{style:{padding:"2px 8px",borderRadius:999,fontSize:"11px",fontWeight:700,background:_.pass?"rgba(52, 211, 153, 0.2)":"rgba(239, 68, 68, 0.2)",color:_.pass?"#34D399":"#F87171",border:`1px solid ${_.pass?"rgba(52,211,153,0.4)":"rgba(239,68,68,0.4)"}`},children:_.ratio})]},_.id))}),l.jsx("div",{style:Il,children:z[B].pass?l.jsxs("div",{style:$l,children:["✓ Отличный выбор! Коэффициент ",z[B].ratio," гарантирует читаемость для людей с ослабленным зрением (+25 XP)."]}):l.jsxs("div",{style:gi,children:["Контраст ",z[B].ratio," ниже нормы 4.5:1. Текст будет трудно разобрать при солнечном свете."]})})]}),m===3&&l.jsxs("div",{style:Ml,children:[l.jsxs("div",{style:Tl,children:["Трассировка скобочной структуры ",l.jsx("code",{children:"{ [ ( ) ] }"}),":"]}),l.jsxs("div",{style:Lh,children:[l.jsxs("div",{style:{display:"flex",gap:6,alignItems:"center"},children:[l.jsx("span",{style:{fontSize:"12px",opacity:.8},children:"Символы:"}),R.map((_,V)=>l.jsx("span",{style:{padding:"3px 8px",borderRadius:6,fontFamily:"monospace",fontSize:"13px",fontWeight:700,background:V===T-1?"#FFE45C":V<T?"rgba(255,255,255,0.2)":"rgba(255,255,255,0.06)",color:V===T-1?"#14152E":"#fff",transition:"all 0.2s ease"},children:_},V))]}),l.jsxs("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10},children:[l.jsxs("div",{style:{display:"flex",alignItems:"center",gap:8},children:[l.jsx("span",{style:{fontSize:"12px",opacity:.8},children:"Состояние стека:"}),l.jsx("span",{style:Mh,children:Ve.length===0?"∅ (пуст)":Ve.join(" ")})]}),l.jsx("button",{type:"button",onClick:de,style:Th,children:T===R.length?"Сбросить ↺":"Шаг проверки ▶"})]})]}),l.jsx("div",{style:Il,children:T===R.length?l.jsx("div",{style:$l,children:"✓ Проверка завершена! Стек пуст, скобки идеально сбалансированы. Сложность алгоритма O(N) (+25 XP)."}):l.jsx("div",{style:gi,children:"Нажимайте «Шаг проверки», чтобы проследить заталкивание (Push) открывающих и снятие (Pop) закрывающих скобок."})})]})]}),l.jsxs("div",{style:_h,children:[l.jsxs("button",{type:"button",onClick:re,className:"btn btn-lemon",style:Ah,"data-magnetic":!0,children:[l.jsx("span",{children:"Открыть тренажёры"}),l.jsxs("svg",{width:"15",height:"15",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:[l.jsx("line",{x1:"5",y1:"12",x2:"19",y2:"12"}),l.jsx("polyline",{points:"12 5 19 12 12 19"})]})]}),l.jsx("button",{type:"button",onClick:me,className:"btn btn-outline",style:Ih,"data-magnetic":!0,children:"Смотреть курсы"})]}),l.jsx("style",{children:`
        .labs-showcase-card {
          position: relative;
          overflow: hidden;
        }

        .labs-showcase-card::before {
          content: '';
          position: absolute;
          inset: 0;
          background: radial-gradient(circle at 85% 15%, rgba(255, 228, 92, 0.08) 0%, transparent 55%),
                      radial-gradient(circle at 10% 90%, rgba(47, 75, 255, 0.15) 0%, transparent 60%);
          pointer-events: none;
        }

        .lab-tile {
          cursor: pointer;
          user-select: none;
          transition: transform 0.32s cubic-bezier(0.34, 1.56, 0.64, 1),
                      background-color 0.2s ease,
                      border-color 0.2s ease,
                      box-shadow 0.25s ease;
          outline: none;
        }

        .lab-tile:hover {
          transform: translateY(-4px) scale(1.02);
          background: rgba(255, 255, 255, 0.15) !important;
          border-color: rgba(255, 228, 92, 0.45) !important;
          box-shadow: 0 12px 28px rgba(0, 0, 0, 0.28), 0 0 18px rgba(255, 228, 92, 0.12);
        }

        .lab-tile:focus-visible {
          border-color: #FFE45C !important;
          box-shadow: 0 0 0 3px rgba(255, 228, 92, 0.35);
        }

        .lab-tile:active {
          transform: translateY(-1px) scale(0.99);
        }

        .btn-lemon:hover {
          filter: brightness(0.96);
          box-shadow: 0 12px 26px rgba(255, 228, 92, 0.32);
        }

        @media (max-width: 640px) {
          .labs-tiles-grid {
            grid-template-columns: 1fr !important;
          }
          .labs-showcase-card {
            padding: 18px 16px !important;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .lab-tile {
            transition: none !important;
            transform: none !important;
          }
          .lab-tile:hover {
            transform: none !important;
          }
        }
      `})]})},lh={background:"linear-gradient(155deg, #14152E 0%, #1A2268 45%, #2434A6 100%)",color:"#FFFFFF",borderRadius:24,border:"1px solid rgba(255, 255, 255, 0.16)",padding:"24px 26px",display:"flex",flexDirection:"column",justifyContent:"space-between",gap:18,boxShadow:"0 24px 60px rgba(20, 21, 46, 0.24), 0 4px 16px rgba(47, 75, 255, 0.12)",minHeight:480,position:"relative"},ah={display:"flex",flexDirection:"column",gap:6},oh={display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:8},Jc={display:"inline-flex",alignItems:"center",padding:"4px 11px",borderRadius:999,fontSize:"11.5px",fontWeight:700,background:"#FFE45C",color:"#14152E",letterSpacing:"0.01em"},sh={display:"inline-flex",alignItems:"center",gap:5,padding:"3px 9px",borderRadius:999,fontSize:"11.5px",fontWeight:700,background:"rgba(255, 228, 92, 0.16)",color:"#FFE45C",border:"1px solid rgba(255, 228, 92, 0.3)"},uh={margin:"6px 0 0",fontSize:"clamp(1.15rem, 2vw, 1.35rem)",fontWeight:800,lineHeight:1.25,color:"#FFFFFF"},ch={margin:"2px 0 0",fontSize:"13px",opacity:.88,lineHeight:1.45},dh={display:"grid",gridTemplateColumns:"repeat(2, minmax(0, 1fr))",gap:10},fh={minWidth:0,padding:"12px 14px",borderRadius:14,background:"rgba(255, 255, 255, 0.08)",border:"1px solid rgba(255, 255, 255, 0.11)",display:"flex",flexDirection:"column",justifyContent:"space-between",gap:8},ph={background:"rgba(255, 255, 255, 0.14)",borderColor:"rgba(255, 228, 92, 0.65)",boxShadow:"0 0 16px rgba(255, 228, 92, 0.18)"},mh={borderColor:"rgba(52, 211, 153, 0.55)"},hh={display:"flex",alignItems:"center",justifyContent:"space-between",gap:6},gh={display:"flex",alignItems:"center",gap:6},xh={fontFamily:"monospace",fontSize:"10.5px",fontWeight:700,background:"rgba(255, 255, 255, 0.14)",color:"#FFE45C",padding:"2px 5px",borderRadius:5},vh={color:"#FFE45C",fontSize:"13px",fontWeight:700,letterSpacing:"-0.01em"},yh={fontSize:"11px",fontWeight:700,color:"#FFE45C",background:"rgba(255, 228, 92, 0.14)",border:"1px solid rgba(255, 228, 92, 0.28)",borderRadius:999,padding:"2px 7px",whiteSpace:"nowrap"},bh={color:"#34D399",background:"rgba(52, 211, 153, 0.18)",borderColor:"rgba(52, 211, 153, 0.4)"},wh={fontSize:"11.5px",opacity:.86,lineHeight:1.38},kh={display:"flex",alignItems:"center",justifyContent:"space-between",marginTop:2},Sh={fontSize:"10.5px",color:"rgba(255, 255, 255, 0.65)"},jh={fontSize:"11px",fontWeight:600,color:"#FFE45C",opacity:.9},Ch={background:"rgba(10, 12, 32, 0.75)",border:"1px solid rgba(255, 228, 92, 0.35)",borderRadius:16,padding:"14px 16px",display:"flex",flexDirection:"column",gap:10,backdropFilter:"blur(10px)"},Nh={display:"flex",alignItems:"center",justifyContent:"space-between",paddingBottom:6,borderBottom:"1px solid rgba(255, 255, 255, 0.1)"},Eh={background:"transparent",border:"none",color:"rgba(255, 255, 255, 0.6)",fontSize:"13px",cursor:"pointer",padding:"2px 6px"},Ml={display:"flex",flexDirection:"column",gap:8},Tl={fontSize:"12.5px",color:"#FFFFFF",opacity:.92},Fh={background:"rgba(255, 255, 255, 0.08)",padding:"7px 10px",borderRadius:8,display:"flex",alignItems:"center",justifyContent:"space-between",gap:8},Ph={fontFamily:"monospace",fontSize:"11.5px",color:"#FFE45C"},Zc={background:"rgba(255, 255, 255, 0.14)",border:"1px solid rgba(255, 255, 255, 0.2)",color:"#fff",borderRadius:4,width:22,height:22,fontSize:"9px",display:"inline-flex",alignItems:"center",justifyContent:"center",cursor:"pointer"},_l={padding:"5px 8px",borderRadius:6,background:"rgba(255, 255, 255, 0.05)",cursor:"pointer",display:"flex",alignItems:"center",gap:8,transition:"background 0.15s ease"},Lo={background:"rgba(239, 68, 68, 0.2)",border:"1px solid rgba(239, 68, 68, 0.5)"},Rh={background:"rgba(52, 211, 153, 0.22)",border:"1px solid #34D399"},Al={color:"rgba(255, 255, 255, 0.35)",width:14,fontSize:"11px"},zh={display:"flex",alignItems:"center",justifyContent:"space-between",padding:"7px 10px",borderRadius:8,background:"rgba(255, 255, 255, 0.06)",cursor:"pointer",textAlign:"left"},Lh={display:"flex",flexDirection:"column",gap:10,background:"rgba(255, 255, 255, 0.05)",padding:"10px 12px",borderRadius:10},Mh={fontFamily:"monospace",fontSize:"12px",fontWeight:700,color:"#FFE45C",background:"rgba(255, 255, 255, 0.12)",padding:"2px 8px",borderRadius:6},Th={background:"#FFE45C",color:"#14152E",border:"none",borderRadius:8,padding:"5px 11px",fontSize:"11.5px",fontWeight:700,cursor:"pointer"},Il={minHeight:22,marginTop:2},$l={fontSize:"11.5px",color:"#34D399",fontWeight:600},gi={fontSize:"11.5px",color:"rgba(255, 255, 255, 0.75)"},_h={display:"flex",gap:10,flexWrap:"wrap",marginTop:4},Ah={display:"inline-flex",alignItems:"center",gap:8,background:"#FFE45C",color:"#14152E",borderRadius:13,padding:"11px 18px",fontSize:"13.5px",fontWeight:700,cursor:"pointer",border:"none",transition:"transform 0.15s ease, box-shadow 0.15s ease"},Ih={display:"inline-flex",alignItems:"center",background:"rgba(255, 255, 255, 0.12)",color:"#FFFFFF",border:"1px solid rgba(255, 255, 255, 0.28)",borderRadius:13,padding:"11px 18px",fontSize:"13.5px",fontWeight:600,cursor:"pointer",transition:"background 0.15s ease, border-color 0.15s ease"},$h=()=>{const[o,u]=x.useState(0),s=x.useRef(null),d=x.useRef(null),f=x.useCallback((y,w)=>{u(E=>{const g=Math.min(100,E+w);return Dl(g,{pillEl:s.current??document.getElementById("td-xp"),barEl:d.current??document.getElementById("td-bar")}),g})},[]),p=x.useCallback(()=>{u(0),Dl(0,{pillEl:s.current??document.getElementById("td-xp"),barEl:d.current??document.getElementById("td-bar")})},[]),m=x.useCallback((y,w)=>{const E=s.current??document.getElementById("td-xp");if(E&&w)try{md(w,E,`+${y} XP`)}catch{}u(g=>{const b=Math.min(100,g+y);return Dl(b,{pillEl:s.current??document.getElementById("td-xp"),barEl:d.current??document.getElementById("td-bar")}),b})},[]);return l.jsx("div",{className:"demo-page-root","aria-label":"Интерактивный тест-драйв SkillUp",children:l.jsxs("div",{className:"demo-grid",children:[l.jsxs("section",{className:"demo-left-card","aria-label":"Интерактивная проверка знаний и счётчик XP",children:[l.jsxs("div",{className:"demo-left-header",children:[l.jsxs("div",{className:"demo-left-tagline",children:[l.jsx("span",{className:"pill pill-lm",children:"Интерактив прямо сейчас"}),l.jsx("span",{style:{fontSize:"12px",fontWeight:600,color:"rgb(var(--muted, 91 94 120))"},children:"2 вопроса · до +100 XP"})]}),l.jsx("h1",{className:"demo-title font-display",children:"Умные тесты и тренажёры вместо скучного зубрежа"}),l.jsx("p",{className:"demo-subtitle",children:"Проверьте свои знания в боевых задачах. Опыт начисляется в реальном времени, а эталон хранится на сервере платформы без раскрытия клиенту."})]}),l.jsx(th,{xp:o,maxXp:100,showInfo:!1,pillRef:s,barRef:d}),l.jsx("hr",{className:"demo-divider"}),l.jsx(rh,{onCorrect:f,onReset:p,pointsPerQuestion:50,xpTarget:s.current??"#td-xp"}),l.jsxs("div",{className:"demo-features-strip","aria-label":"Преимущества тренажёров",children:[l.jsxs("div",{className:"demo-feature-chip",children:[l.jsx("svg",{width:"13",height:"13",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:l.jsx("polyline",{points:"20 6 9 17 4 12"})}),l.jsx("span",{children:"Мгновенная проверка"})]}),l.jsxs("div",{className:"demo-feature-chip",children:[l.jsx("svg",{width:"13",height:"13",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:l.jsx("polyline",{points:"20 6 9 17 4 12"})}),l.jsx("span",{children:"4 формата задач"})]}),l.jsxs("div",{className:"demo-feature-chip",children:[l.jsx("svg",{width:"13",height:"13",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:l.jsx("polyline",{points:"20 6 9 17 4 12"})}),l.jsx("span",{children:"Без списываний"})]})]})]}),l.jsx("section",{className:"demo-right-col","aria-label":"Витрина браузерных тренажёров",children:l.jsx(ih,{onXpEarned:m})})]})})},Tn=[{id:"demo-python",title:"Python для начинающих",track:0,description:"Переменные, циклы, функции и файлы на практике. Автоматизация рутины и создание консольных утилит.",modulesCount:2,lessonsCount:4,studentsCount:240,rating:{count:34,average:4.9},teacher:{id:"teacher-1",fullName:"Иван Преподаватель",bio:"Senior Python Developer, 8 лет в разработке и обучении начинающих специалистов."},createdAt:"2026-09-01T10:00:00Z",modules:[{id:"mod-py-1",title:"Модуль 1. Основы синтаксиса",orderNum:1,lessons:[{id:"les-py-1",title:"Переменные, типы данных и ввод/вывод",duration:"24:10",orderNum:1},{id:"les-py-2",title:"Ветвления if/elif/else и циклы for/while",duration:"31:45",orderNum:2}]},{id:"mod-py-2",title:"Модуль 2. Функции и работа с файлами",orderNum:2,lessons:[{id:"les-py-3",title:"Объявление функций, параметры и return",duration:"28:20",orderNum:3},{id:"les-py-4",title:"Списки, словари и менеджер контекста with open()",duration:"35:02",orderNum:4}]}],reviews:[{id:"rev-py-1",rating:5,text:"Отличный курс для старта! Никакой нудной теории: пишешь код прямо в тренажёре, а наставник разбирает частые ошибки.",author:"Дмитрий С.",createdAt:"2026-10-18T14:20:00Z"}]},{id:"demo-figma",title:"UI/UX и Figma",track:1,description:"Композиция, WCAG-контраст, адаптивные сетки, Auto Layout, варианты компонентов и интерактивные прототипы.",modulesCount:2,lessonsCount:3,studentsCount:185,rating:{count:28,average:4.9},teacher:{id:"teacher-2",fullName:"Елена Миронова",bio:"Lead Product Designer, автор дизайн-систем и практических курсов по веб-доступности."},createdAt:"2026-09-05T12:00:00Z",modules:[{id:"mod-fg-1",title:"Модуль 1. Визуальный язык и правила восприятия",orderNum:1,lessons:[{id:"les-fg-1",title:"Принципы композиции, иерархия и 8pt сетка",duration:"19:30",orderNum:1},{id:"les-fg-2",title:"Цвет, типографика и стандарт контраста WCAG AA (4.5:1)",duration:"26:15",orderNum:2}]},{id:"mod-fg-2",title:"Модуль 2. Интерактивные прототипы в Figma",orderNum:2,lessons:[{id:"les-fg-3",title:"Auto Layout, свойства компонентов и микроанимации Smart Animate",duration:"41:00",orderNum:3}]}],reviews:[{id:"rev-fg-1",rating:5,text:"Очень сильный блок по Auto Layout и WCAG-контрасту. Сразу применила на работе, макеты стали в разы аккуратнее!",author:"София В.",createdAt:"2026-10-22T09:15:00Z"}]},{id:"demo-sql",title:"SQL и базы данных",track:0,description:"Реляционная модель, выборки, фильтрация, JOIN-запросы, группировка GROUP BY, агрегации и основы индексов.",modulesCount:2,lessonsCount:4,studentsCount:210,rating:{count:25,average:4.8},teacher:{id:"teacher-3",fullName:"Антон Соколов",bio:"Database Architect, эксперт по архитектуре и оптимизации сложных запросов PostgreSQL."},createdAt:"2026-09-10T11:00:00Z",modules:[{id:"mod-sql-1",title:"Модуль 1. Основы SQL-запросов",orderNum:1,lessons:[{id:"les-sql-1",title:"Таблицы, типы данных, SELECT, WHERE и ORDER BY",duration:"22:15",orderNum:1},{id:"les-sql-2",title:"Агрегатные функции COUNT, SUM, AVG и GROUP BY / HAVING",duration:"27:40",orderNum:2}]},{id:"mod-sql-2",title:"Модуль 2. Связи между таблицами",orderNum:2,lessons:[{id:"les-sql-3",title:"Соединения таблиц: INNER, LEFT и FULL OUTER JOIN",duration:"33:10",orderNum:3},{id:"les-sql-4",title:"Подзапросы, транзакции и оптимизация через индексы",duration:"30:50",orderNum:4}]}],reviews:[{id:"rev-sql-1",rating:5,text:"Наконец-то кристально понял разницу между INNER и LEFT JOIN. Лабораторные задания заставляют подумать головой.",author:"Игорь П.",createdAt:"2026-10-25T16:45:00Z"}]},{id:"demo-js",title:"JavaScript и React",track:0,description:"Современный JavaScript (ES6+), функции, промисы, React-компоненты, хуки useState/useEffect и работа с REST API.",modulesCount:2,lessonsCount:3,studentsCount:295,rating:{count:42,average:5},teacher:{id:"teacher-4",fullName:"Дмитрий Карпов",bio:"Frontend Team Lead, специалист по архитектуре React-приложений и дизайн-системам."},createdAt:"2026-09-12T15:00:00Z",modules:[{id:"mod-js-1",title:"Модуль 1. Современный JavaScript",orderNum:1,lessons:[{id:"les-js-1",title:"Синтаксис ES6+, деструктуризация, замыкания и Async/Await",duration:"33:20",orderNum:1}]},{id:"mod-js-2",title:"Модуль 2. Разработка интерфейсов на React",orderNum:2,lessons:[{id:"les-js-2",title:"Компоненты, JSX, props, состояние и события",duration:"29:40",orderNum:2},{id:"les-js-3",title:"Хуки useEffect, useMemo, кастомные хуки и загрузка данных",duration:"38:15",orderNum:3}]}],reviews:[{id:"rev-js-1",rating:5,text:"После тренажёров кода и живого разбора с наставником собрала первый проект на React.",author:"Анна К.",createdAt:"2026-10-29T11:00:00Z"}]},{id:"demo-git",title:"Git и командная разработка",track:0,description:"Ветки, коммиты, разрешение merge-конфликтов, Pull Requests, GitHub и правила ведения опрятного репозитория.",modulesCount:2,lessonsCount:3,studentsCount:170,rating:{count:19,average:4.8},teacher:{id:"teacher-1",fullName:"Иван Преподаватель",bio:"Senior Python Developer, 8 лет в разработке и обучении начинающих специалистов."},createdAt:"2026-09-15T09:30:00Z",modules:[{id:"mod-git-1",title:"Модуль 1. Локальный контроль версий",orderNum:1,lessons:[{id:"les-git-1",title:"Инициализация репозитория, коммиты, diff и log",duration:"21:00",orderNum:1},{id:"les-git-2",title:"Ветки, переключение checkout/switch и слияние merge",duration:"25:30",orderNum:2}]},{id:"mod-git-2",title:"Модуль 2. Командные процессы и GitHub",orderNum:2,lessons:[{id:"les-git-3",title:"Remote-репозитории, создание PR, ревью и разрешение конфликтов",duration:"32:10",orderNum:3}]}],reviews:[{id:"rev-git-1",rating:5,text:"Коротко, наглядно и без лишней воды. Интерактивная практика разрешения конфликтов — то что нужно перед командным проектом!",author:"Артем Д.",createdAt:"2026-11-01T17:30:00Z"}]}],hd=[{id:"rev-1",rating:5,text:"После тренажёров кода и живого разбора с наставником собрала первый проект на React.",author:"Анна К.",course:{id:"demo-js",title:"JavaScript и React"},createdAt:"2026-10-29"},{id:"rev-2",rating:5,text:"Интерактивные тесты и мгновенная обратная связь экономят недели блужданий по документации. Получил оффер через 2 месяца!",author:"Михаил Т.",course:{id:"demo-python",title:"Python для начинающих"},createdAt:"2026-11-05"},{id:"rev-3",rating:5,text:"Очень сильный блок по Figma и доступности (WCAG). Диплом с проверяемым QR-кодом сразу добавила в портфолио.",author:"София В.",course:{id:"demo-figma",title:"UI/UX и Figma"},createdAt:"2026-11-12"}],Dh={name:"Образовательный центр «SkillUp»",email:"info@skillup.ru",phone:"+7 (000) 000-00-00",address:"Москва, ул. Цифровая, д. 42 (онлайн-кампус)",hours:"Пн–Пт, 10:00–19:00 (МСК)"},Oh={valid:!0,student:"Мария Студентова",course:"Python для начинающих",issuedAt:"2026-10-15 14:30"};function Bh(){const o=Math.floor(Math.random()*16)+3,u=Math.floor(Math.random()*8)+2,s=Math.floor(Math.random()*3);let d="",f=0;switch(s){case 0:d=`${o} + ${u}`,f=o+u;break;case 1:d=`${o} − ${u}`,f=o-u;break;default:d=`${u} × ${o}`,f=u*o;break}const p=Math.random().toString(36).substring(2,10),m=Date.now()+300*1e3,y=btoa(String(f));return{token:`demo.${p}.${m}.${y}`,question:`Сколько будет ${d}?`}}function ed(o,u){if(!u||o===void 0||o===null)return!1;const s=String(o).trim();if(!s)return!1;if(u.startsWith("demo.")){const d=u.split(".");if(d.length>=4){const f=Number(d[2]);if(Number.isFinite(f)&&Date.now()>f)return!1;try{const p=atob(d[3]);return s===p}catch{return!1}}}return/^-?\d+$/.test(s)}function gd(o){const u=String((o==null?void 0:o.title)||"").toLowerCase();return u.includes("figma")||u.includes("ux")||Number(o==null?void 0:o.track)===1?"img/cover-figma.svg":u.includes("git")?"img/cover-git.svg":u.includes("sql")?"img/cover-sql.svg":"img/cover-default.svg"}const Mo={},Uh=typeof import.meta<"u"&&(Mo==null?void 0:Mo.VITE_API_URL)||"";function Wh(){return typeof window>"u"?!1:window.location.protocol==="file:"}async function rr(o,u,s=3e3){if(Wh())return{ok:!1,error:"Offline / file protocol"};const d=new AbortController,f=setTimeout(()=>d.abort(),s);try{const p=`${Uh}${o}`,m=await fetch(p,{...u,signal:d.signal,headers:{Accept:"application/json",...(u==null?void 0:u.headers)||{}}});clearTimeout(f);const y=m.headers.get("content-type")||"";if(!y.includes("application/json"))return{ok:!1,status:m.status,error:`Invalid content-type: ${y}`};const w=await m.json().catch(()=>null);return m.ok?{ok:!0,status:m.status,data:w}:{ok:!1,status:m.status,data:w,error:(w==null?void 0:w.error)||`HTTP error ${m.status}`}}catch(p){return clearTimeout(f),{ok:!1,error:p instanceof Error?p.message:String(p)}}}async function xd(o){const u=o?`?search=${encodeURIComponent(o.trim())}`:"",s=await rr(`/v1/public/courses${u}`);if(s.ok&&Array.isArray(s.data)&&s.data.length>0)return s.data;let d=Tn;if(o&&o.trim()){const f=o.trim().toLowerCase();d=d.filter(p=>(p.title||"").toLowerCase().includes(f)||(p.description||"").toLowerCase().includes(f))}return d}async function Vh(o){if(!o)return null;const u=await rr(`/v1/public/courses/${encodeURIComponent(o)}`);if(u.ok&&u.data&&u.data.id)return u.data;const s=o.trim().toLowerCase();return Tn.find(f=>f.id.toLowerCase()===s||s.includes(f.id.replace("demo-","")))||null}async function Hh(){const o=await rr("/v1/public/reviews?limit=1");return o.ok&&Array.isArray(o.data)&&o.data.length>0?o.data[0]:hd[0]||null}async function Qh(){const o=await rr("/v1/public/contacts");return o.ok&&o.data&&o.data.email?o.data:Dh}async function qh(){const o=await rr("/v1/public/captcha");return o.ok&&o.data&&o.data.token&&o.data.question?o.data:Bh()}async function Xh(o){var p,m;const u=String(o.name||"").trim(),s=String(o.email||"").trim(),d=String(o.captchaAnswer??"").trim();if(!u)return{ok:!1,error:"Укажите ваше имя"};if(!s||!s.includes("@"))return{ok:!1,error:"Укажите корректный email адрес"};if(!d)return{ok:!1,error:"Решите проверочный пример"};if(o.captchaToken.startsWith("demo.")||o.captchaToken==="demo")return ed(d,o.captchaToken)?{ok:!0,message:"Демо-проверка пройдена! Заявка успешно сохранена локально."}:{ok:!1,error:"Неверный ответ на проверочный вопрос"};const f=await rr("/v1/public/applications",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(o)});return f.ok&&((p=f.data)!=null&&p.ok)?{ok:!0,message:"Заявка отправлена! Мы свяжемся с вами в течение рабочего дня."}:f.status&&f.status<500&&((m=f.data)!=null&&m.error)?{ok:!1,error:f.data.error}:ed(d,o.captchaToken)||/^-?\d+$/.test(d)?{ok:!0,message:"Демо-режим: сервер временно недоступен, ваша заявка принята локально."}:{ok:!1,error:f.error||"Не удалось отправить заявку. Проверьте соединение с сетью."}}async function Yh(o){var d;const u=String(o||"").trim();if(!u)return{valid:!1,error:"Введите код проверки сертификата"};if(u.toUpperCase()==="SKILLUP-DEMO")return Oh;const s=await rr(`/v1/certificates/verify/${encodeURIComponent(u)}`);return s.ok&&s.data&&s.data.valid?s.data:s.status===404||s.data&&!s.data.valid?{valid:!1,error:((d=s.data)==null?void 0:d.error)||"Сертификат с таким кодом не найден."}:{valid:!1,error:"Сервер проверки недоступен. Для проверки введите демо-код SKILLUP-DEMO."}}function vd({course:o}){const u=Number(o.track)===1,s=o.title||"Курс SkillUp",d=`grad-${o.id||(u?"design":"code")}-${Math.random().toString(36).slice(2,6)}`;return l.jsxs("svg",{viewBox:"0 0 800 450",className:"ad-course-cover-svg",role:"img","aria-label":s,xmlns:"http://www.w3.org/2000/svg",children:[l.jsxs("defs",{children:[l.jsx("linearGradient",{id:d,x1:"0%",y1:"0%",x2:"100%",y2:"100%",children:u?l.jsxs(l.Fragment,{children:[l.jsx("stop",{offset:"0%",stopColor:"#1A1238"}),l.jsx("stop",{offset:"45%",stopColor:"#2E165B"}),l.jsx("stop",{offset:"100%",stopColor:"#D81B7B"})]}):l.jsxs(l.Fragment,{children:[l.jsx("stop",{offset:"0%",stopColor:"#0E1126"}),l.jsx("stop",{offset:"45%",stopColor:"#172266"}),l.jsx("stop",{offset:"100%",stopColor:"#2F4BFF"})]})}),l.jsx("pattern",{id:`grid-${d}`,width:"40",height:"40",patternUnits:"userSpaceOnUse",children:l.jsx("path",{d:"M 40 0 L 0 0 0 40",fill:"none",stroke:"rgba(255,255,255,0.06)",strokeWidth:"1"})})]}),l.jsx("rect",{width:"800",height:"450",fill:`url(#${d})`}),l.jsx("rect",{width:"800",height:"450",fill:`url(#grid-${d})`}),l.jsx("circle",{cx:u?710:120,cy:u?90:380,r:"160",fill:u?"#D81B7B":"#2F4BFF",opacity:"0.35",filter:"blur(40px)"}),l.jsx("circle",{cx:u?620:660,cy:u?130:110,r:"95",fill:"#FFE45C",opacity:"0.45"}),u?l.jsxs("g",{transform:"translate(560, 220)",children:[l.jsx("rect",{x:"-80",y:"-80",width:"160",height:"160",rx:"36",fill:"rgba(255,255,255,0.06)",stroke:"rgba(255,255,255,0.2)",strokeWidth:"2"}),l.jsx("circle",{cx:"0",cy:"0",r:"44",fill:"#D81B7B",opacity:"0.8"}),l.jsx("path",{d:"M -22 -14 L 22 -14 L 0 24 Z",fill:"#FFE45C"}),l.jsx("circle",{cx:"-42",cy:"-42",r:"6",fill:"#FFF"}),l.jsx("circle",{cx:"42",cy:"-42",r:"6",fill:"#FFF"}),l.jsx("circle",{cx:"42",cy:"42",r:"6",fill:"#FFF"}),l.jsx("circle",{cx:"-42",cy:"42",r:"6",fill:"#FFF"})]}):l.jsxs("g",{transform:"translate(560, 220)",children:[l.jsx("rect",{x:"-90",y:"-70",width:"180",height:"140",rx:"20",fill:"rgba(20,21,46,0.85)",stroke:"rgba(47,75,255,0.5)",strokeWidth:"2"}),l.jsx("circle",{cx:"-60",cy:"-45",r:"5",fill:"#FF5F56"}),l.jsx("circle",{cx:"-45",cy:"-45",r:"5",fill:"#FFBD2E"}),l.jsx("circle",{cx:"-30",cy:"-45",r:"5",fill:"#27C93F"}),l.jsx("path",{d:"M -45 -5 L -20 15 L -45 35",fill:"none",stroke:"#FFE45C",strokeWidth:"4",strokeLinecap:"round",strokeLinejoin:"round"}),l.jsx("line",{x1:"-10",y1:"35",x2:"25",y2:"35",stroke:"#FFFFFF",strokeWidth:"4",strokeLinecap:"round",opacity:"0.8"})]}),l.jsxs("g",{transform:"translate(70, 160)",children:[l.jsx("rect",{x:"0",y:"0",width:"140",height:"26",rx:"13",fill:"rgba(255,255,255,0.14)"}),l.jsx("text",{x:"14",y:"17",fill:"#FFFFFF",fontSize:"12",fontWeight:"700",fontFamily:"sans-serif",letterSpacing:"0.8",children:u?"✦ UI/UX LAB":"</> DEV LAB"}),l.jsx("text",{x:"0",y:"70",fill:"#FFFFFF",fontSize:"26",fontWeight:"800",fontFamily:"sans-serif",children:s.length>28?s.slice(0,26)+"…":s}),l.jsx("rect",{x:"0",y:"98",width:"190",height:"6",rx:"3",fill:"#FFE45C"})]})]})}function Kh({course:o,onSelect:u,className:s=""}){var D,C,z,B;const d=Qt(),[f,p]=x.useState(!1),m=Number(o.track)===1,y=gd(o),w=x.useCallback((H,R)=>{const T=H.currentTarget;bi(T,[{transform:"scale(1)"},{transform:"scale(0.94)"},{transform:"scale(1.04)"},{transform:"scale(1)"}],{duration:280,spring:"bouncy"}),R()},[]),E=H=>{H.target.closest("button, a")||d(`/courses/${encodeURIComponent(o.id)}`)},g=H=>{H.stopPropagation(),w(H,()=>{d(`/courses/${encodeURIComponent(o.id)}`)})},b=H=>{H.stopPropagation(),w(H,()=>{u&&u(o),d(`/apply?course=${encodeURIComponent(o.id)}`)})},N=((D=o.rating)==null?void 0:D.average)!==null&&((C=o.rating)==null?void 0:C.average)!==void 0?o.rating.average.toFixed(1):null,M=((z=o.rating)==null?void 0:z.count)??0;return l.jsxs("article",{className:`ad-course ${s}`,onClick:E,tabIndex:0,role:"region","aria-label":`Курс ${o.title}`,onKeyDown:H=>{(H.key==="Enter"||H.key===" ")&&d(`/courses/${encodeURIComponent(o.id)}`)},children:[l.jsxs("div",{className:"ad-course-cover",children:[f?l.jsx(vd,{course:o}):l.jsx("img",{src:y,alt:o.title,loading:"lazy",onError:()=>p(!0)}),l.jsxs("span",{className:`pill ${m?"pill-pk":"pill-lm"} ad-course-badge`,"aria-label":`Направление: ${m?"Дизайн":"Разработка"}`,children:[l.jsx("span",{className:"badge-indicator-dot"}),m?"Дизайн":"Разработка"]})]}),l.jsxs("div",{className:"ad-course-body",children:[l.jsx("h3",{className:"ad-course-title",title:o.title,children:o.title}),l.jsx("p",{className:"ad-course-desc",title:o.description,children:o.description||"Уроки, интерактивные практические задания и диплом."}),l.jsxs("div",{className:"ad-course-meta",children:[l.jsxs("span",{children:[o.lessonsCount??0," ур."]}),l.jsx("span",{className:"meta-sep",children:"·"}),l.jsx("span",{children:((B=o.teacher)==null?void 0:B.fullName)||"Преподаватель SkillUp"}),N&&l.jsxs(l.Fragment,{children:[l.jsx("span",{className:"meta-sep",children:"·"}),l.jsxs("span",{className:"rating-span","aria-label":`Рейтинг ${N}`,children:["★ ",N,M>0&&l.jsxs("span",{className:"rating-count",children:[" (",M,")"]})]})]}),o.studentsCount?l.jsxs(l.Fragment,{children:[l.jsx("span",{className:"meta-sep",children:"·"}),l.jsxs("span",{children:[o.studentsCount," уч."]})]}):null]}),l.jsxs("div",{className:"ad-course-btns",children:[l.jsx("button",{type:"button",className:"btn btn-outline btn-sm ad-btn-details",onClick:g,"aria-label":`Подробнее о курсе ${o.title}`,children:"Подробнее"}),l.jsx("button",{type:"button",className:"btn btn-primary btn-sm ad-btn-apply",onClick:b,"aria-label":`Выбрать курс ${o.title} и перейти к заявке`,children:"Выбрать →"})]})]}),l.jsx("style",{children:`
        .ad-course {
          border: 1px solid rgb(var(--border));
          border-radius: 20px;
          background: rgb(var(--surface-soft));
          overflow: hidden;
          display: flex;
          flex-direction: column;
          cursor: pointer;
          position: relative;
          transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1),
                      border-color 0.2s ease,
                      box-shadow 0.24s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .ad-course:hover {
          transform: translateY(-4px);
          border-color: rgb(var(--link));
          box-shadow: var(--shadow-tile, 0 12px 32px rgba(20, 21, 46, 0.08));
        }
        .ad-course:focus-visible {
          outline: 3px solid rgb(var(--link));
          outline-offset: 2px;
        }
        .ad-course-cover {
          position: relative;
          aspect-ratio: 16 / 8.5;
          overflow: hidden;
          background: #14152E;
        }
        .ad-course-cover img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          transition: transform 0.4s ease;
        }
        .ad-course:hover .ad-course-cover img {
          transform: scale(1.03);
        }
        .ad-course-cover-svg {
          width: 100%;
          height: 100%;
          display: block;
          object-fit: cover;
        }
        .ad-course-badge {
          position: absolute;
          left: 12px;
          top: 12px;
          z-index: 2;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }
        .badge-indicator-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: currentColor;
          display: inline-block;
          margin-right: 4px;
        }
        .ad-course-body {
          padding: 16px 18px 18px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          flex: 1;
        }
        .ad-course-title {
          margin: 0;
          font-family: var(--font-brand, 'Unbounded', sans-serif);
          font-size: 0.98rem;
          font-weight: 700;
          line-height: 1.3;
          color: rgb(var(--ink));
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .ad-course-desc {
          margin: 0;
          font-size: 13.5px;
          line-height: 1.45;
          color: rgb(var(--muted));
          flex: 1;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .ad-course-meta {
          font-size: 12.5px;
          color: rgb(var(--muted));
          padding-top: 10px;
          border-top: 1px solid rgb(var(--border));
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 4px;
        }
        .meta-sep {
          opacity: 0.5;
        }
        .rating-span {
          color: #E6A700;
          font-weight: 700;
        }
        .rating-count {
          color: rgb(var(--muted));
          font-weight: 400;
        }
        .ad-course-btns {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
          margin-top: 6px;
        }
        .btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          border-radius: 12px;
          border: 1px solid transparent;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          text-decoration: none;
          user-select: none;
          transition: transform 0.15s ease, background-color 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
        }
        .btn-sm {
          padding: 8px 12px;
          font-size: 13px;
          border-radius: 10px;
        }
        .btn-outline {
          background: rgb(var(--surface));
          color: rgb(var(--ink));
          border-color: rgb(var(--border-strong));
        }
        .btn-outline:hover {
          border-color: rgb(var(--link));
          color: rgb(var(--link));
        }
        .btn-primary {
          background: rgb(var(--cobalt));
          color: #ffffff;
          box-shadow: 0 6px 18px rgba(47, 75, 255, 0.28);
        }
        .btn-primary:hover {
          background: rgb(var(--cobalt-hover));
        }
        .pill {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 4px 10px;
          border-radius: var(--radius-pill, 999px);
          font-size: 11.5px;
          font-weight: 700;
          white-space: nowrap;
        }
        .pill-lm {
          background: var(--lemon, #FFE45C);
          color: var(--lemon-ink, #14152E);
        }
        .pill-pk {
          background: rgb(var(--pink-soft, 253 231 242));
          color: rgb(var(--pink, 216 27 122));
        }
        @media (max-width: 480px) {
          .ad-course-btns {
            grid-template-columns: 1fr;
          }
        }
      `})]})}function yd(){var D,C,z,B,H;const{id:o}=ud(),u=Qt(),[s,d]=x.useState(null),[f,p]=x.useState(!0),[m,y]=x.useState(!1);x.useEffect(()=>{let R=!0;if(p(!0),!o){d(Tn[0]),p(!1);return}return Vh(o).then(T=>{if(R)if(T)d(T);else{const q=Tn.find(Y=>Y.id.toLowerCase()===o.toLowerCase()||Y.id.includes(o)||o.includes(Y.id.replace("demo-","")));d(q||null)}}).catch(()=>{if(!R)return;const T=Tn.find(q=>q.id.toLowerCase()===o.toLowerCase()||q.id.includes(o)||o.includes(q.id.replace("demo-","")));d(T||null)}).finally(()=>{R&&p(!1)}),()=>{R=!1}},[o]);const w=x.useCallback((R,T)=>{const q=R.currentTarget;bi(q,[{transform:"scale(1)"},{transform:"scale(0.93)"},{transform:"scale(1.05)"},{transform:"scale(1)"}],{duration:280,spring:"bouncy"}),T()},[]),E=R=>{s&&w(R,()=>{u(`/apply?course=${encodeURIComponent(s.id)}`)})},g=R=>{R.preventDefault(),w(R,()=>{u("/courses")})};if(f)return l.jsxs("div",{className:"course-detail-page",children:[l.jsxs("div",{className:"detail-loading-box",children:[l.jsx("div",{className:"detail-skeleton-top"}),l.jsx("div",{className:"detail-skeleton-hero"}),l.jsxs("div",{className:"detail-skeleton-grid",children:[l.jsx("div",{className:"detail-skeleton-col-main"}),l.jsx("div",{className:"detail-skeleton-col-side"})]})]}),l.jsx("style",{children:`
          .course-detail-page {
            width: 100%;
            padding-bottom: 30px;
          }
          .detail-loading-box {
            display: flex;
            flex-direction: column;
            gap: 20px;
          }
          .detail-skeleton-top {
            width: 140px;
            height: 24px;
            border-radius: 6px;
            background: rgba(20,21,46,0.08);
          }
          .detail-skeleton-hero {
            height: 240px;
            border-radius: 28px;
            background: linear-gradient(90deg, rgba(20,21,46,0.06) 25%, rgba(20,21,46,0.12) 50%, rgba(20,21,46,0.06) 75%);
            background-size: 200% 100%;
            animation: detail-pulse 1.5s infinite;
          }
          .detail-skeleton-grid {
            display: grid;
            grid-template-columns: 2fr 1fr;
            gap: 20px;
          }
          .detail-skeleton-col-main {
            height: 380px;
            border-radius: 24px;
            background: rgba(20,21,46,0.06);
          }
          .detail-skeleton-col-side {
            height: 380px;
            border-radius: 24px;
            background: rgba(20,21,46,0.06);
          }
          @keyframes detail-pulse {
            0% { background-position: 200% 0; }
            100% { background-position: -200% 0; }
          }
        `})]});if(!s)return l.jsxs("div",{className:"course-detail-page",children:[l.jsxs("div",{className:"course-not-found-card",children:[l.jsx("div",{className:"not-found-emoji",children:"📂"}),l.jsx("h2",{className:"not-found-title",children:"Курс не найден"}),l.jsxs("p",{className:"not-found-desc",children:["Курс с идентификатором «",o,"» не существует или был перемещён в архив."]}),l.jsx(Nm,{to:"/courses",className:"btn btn-primary btn-md",children:"← Вернуться ко всем курсам"})]}),l.jsx("style",{children:`
          .course-not-found-card {
            border-radius: var(--radius-card, 28px);
            background: rgb(var(--surface));
            border: 1px solid rgb(var(--border));
            padding: 60px 24px;
            text-align: center;
            display: flex;
            flex-direction: column;
            align-items: center;
          }
          .not-found-emoji {
            font-size: 48px;
            margin-bottom: 16px;
          }
          .not-found-title {
            font-family: var(--font-brand, 'Unbounded', sans-serif);
            font-size: 1.5rem;
            margin: 0 0 10px;
            color: rgb(var(--ink));
          }
          .not-found-desc {
            color: rgb(var(--muted));
            font-size: 15px;
            margin: 0 0 24px;
            max-width: 480px;
          }
        `})]});const b=Number(s.track)===1,N=gd(s),M=s.reviews&&s.reviews.length>0?s.reviews:hd.filter(R=>{var T;return!((T=R.course)!=null&&T.title)||R.course.title.toLowerCase().includes(s.title.toLowerCase())||s.title.toLowerCase().includes(R.course.title.toLowerCase())});return l.jsxs("div",{className:"course-detail-page",children:[l.jsx("div",{className:"detail-top-nav",children:l.jsxs("a",{href:"#/courses",onClick:g,className:"back-link",children:[l.jsx("span",{className:"back-arrow",children:"←"})," Все курсы каталога"]})}),l.jsxs("section",{className:"detail-hero-card","aria-label":"Информация о программе",children:[l.jsxs("div",{className:"detail-hero-cover-wrap",children:[m?l.jsx(vd,{course:s}):l.jsx("img",{src:N,alt:s.title,className:"detail-hero-cover-img",onError:()=>y(!0)}),l.jsx("span",{className:`pill ${b?"pill-pk":"pill-lm"} detail-hero-badge`,children:b?"Дизайн & Прототипирование":"Разработка & Код"})]}),l.jsxs("div",{className:"detail-hero-info",children:[l.jsxs("div",{className:"hero-tags-strip",children:[l.jsxs("span",{className:"pill pill-soft",children:[s.modulesCount||((D=s.modules)==null?void 0:D.length)||2," модуля"]}),l.jsxs("span",{className:"pill pill-soft",children:[s.lessonsCount??4," уроков"]}),((C=s.rating)==null?void 0:C.average)&&l.jsxs("span",{className:"pill pill-soft rating-pill",children:["★ ",s.rating.average.toFixed(1)," (",s.rating.count," отзывов)"]}),s.studentsCount?l.jsxs("span",{className:"pill pill-soft",children:[s.studentsCount," студентов"]}):null]}),l.jsx("h1",{className:"detail-hero-title",children:s.title}),l.jsx("p",{className:"detail-hero-description",children:s.description||"Полный практический курс: теория в сжатом виде, интерактивные браузерные тренажёры, домашние задания с проверкой наставником и официальный диплом."}),l.jsxs("div",{className:"detail-hero-actions",children:[l.jsx("button",{type:"button",className:"btn btn-primary btn-md hero-apply-btn",onClick:E,"aria-label":`Записаться на курс ${s.title}`,children:"Записаться на курс →"}),l.jsx("a",{href:"#/demo",className:"btn btn-outline btn-md","aria-label":"Попробовать демо тренажёра",children:"Попробовать тренажёр"})]})]})]}),l.jsxs("div",{className:"detail-content-grid",children:[l.jsxs("div",{className:"detail-main-column",children:[l.jsxs("section",{className:"detail-section-card","aria-label":"Программа обучения",children:[l.jsx("h2",{className:"section-heading",children:"Программа курса"}),l.jsx("p",{className:"section-subheading",children:"Пошаговый план от первых строк до самостоятельного проекта в портфолио."}),l.jsx("div",{className:"modules-list",children:s.modules&&s.modules.length>0?s.modules.map((R,T)=>l.jsxs("div",{className:"module-item",children:[l.jsxs("div",{className:"module-header",children:[l.jsxs("span",{className:"module-number",children:["0",T+1]}),l.jsx("h3",{className:"module-title",children:R.title})]}),R.lessons&&R.lessons.length>0&&l.jsx("ul",{className:"lessons-list",children:R.lessons.map((q,Y)=>l.jsxs("li",{className:"lesson-item",children:[l.jsx("span",{className:"lesson-check",children:"✓"}),l.jsx("span",{className:"lesson-name",children:q.title}),q.duration&&l.jsx("span",{className:"lesson-duration",children:q.duration})]},q.id||Y))})]},R.id||T)):l.jsxs(l.Fragment,{children:[l.jsxs("div",{className:"module-item",children:[l.jsxs("div",{className:"module-header",children:[l.jsx("span",{className:"module-number",children:"01"}),l.jsx("h3",{className:"module-title",children:"Основы и архитектура темы"})]}),l.jsxs("ul",{className:"lessons-list",children:[l.jsxs("li",{className:"lesson-item",children:[l.jsx("span",{className:"lesson-check",children:"✓"}),l.jsx("span",{className:"lesson-name",children:"Введение в инструмент и настройка рабочего окружения"}),l.jsx("span",{className:"lesson-duration",children:"24:10"})]}),l.jsxs("li",{className:"lesson-item",children:[l.jsx("span",{className:"lesson-check",children:"✓"}),l.jsx("span",{className:"lesson-name",children:"Базовые концепции, переменные и структуры данных"}),l.jsx("span",{className:"lesson-duration",children:"31:45"})]})]})]}),l.jsxs("div",{className:"module-item",children:[l.jsxs("div",{className:"module-header",children:[l.jsx("span",{className:"module-number",children:"02"}),l.jsx("h3",{className:"module-title",children:"Практика и выпускной проект"})]}),l.jsxs("ul",{className:"lessons-list",children:[l.jsxs("li",{className:"lesson-item",children:[l.jsx("span",{className:"lesson-check",children:"✓"}),l.jsx("span",{className:"lesson-name",children:"Решение реальных кейсов в браузерном тренажёре"}),l.jsx("span",{className:"lesson-duration",children:"28:20"})]}),l.jsxs("li",{className:"lesson-item",children:[l.jsx("span",{className:"lesson-check",children:"✓"}),l.jsx("span",{className:"lesson-name",children:"Финальная сборка проекта и подготовка к QR-сертификации"}),l.jsx("span",{className:"lesson-duration",children:"35:00"})]})]})]})]})})]}),l.jsxs("section",{className:"detail-section-card features-banner",children:[l.jsx("h3",{className:"features-title",children:"Что входит в стоимость обучения"}),l.jsxs("div",{className:"features-grid",children:[l.jsxs("div",{className:"feature-tile",children:[l.jsx("span",{className:"feature-icon",children:"⚡"}),l.jsx("span",{className:"feature-text",children:"4 браузерных тренажёра с мгновенной проверкой кода"})]}),l.jsxs("div",{className:"feature-tile",children:[l.jsx("span",{className:"feature-icon",children:"💬"}),l.jsx("span",{className:"feature-text",children:"Живые вебинары и персональный чат с ментором"})]}),l.jsxs("div",{className:"feature-tile",children:[l.jsx("span",{className:"feature-icon",children:"🛡️"}),l.jsx("span",{className:"feature-text",children:"Именной диплом с QR-верификацией подлинности"})]}),l.jsxs("div",{className:"feature-tile",children:[l.jsx("span",{className:"feature-icon",children:"📁"}),l.jsx("span",{className:"feature-text",children:"Готовый проект в портфолио на GitHub или Figma"})]})]})]}),M.length>0&&l.jsxs("section",{className:"detail-section-card","aria-label":"Отзывы студентов",children:[l.jsx("h2",{className:"section-heading",children:"Отзывы выпускников"}),l.jsx("div",{className:"reviews-list",children:M.map((R,T)=>l.jsxs("div",{className:"review-card",children:[l.jsxs("div",{className:"review-header",children:[l.jsx("span",{className:"review-author",children:R.author}),l.jsx("span",{className:"review-stars",children:"★★★★★"})]}),l.jsx("p",{className:"review-text",children:R.text}),R.createdAt&&l.jsxs("span",{className:"review-date",children:["Выпуск ",R.createdAt.split("T")[0]]})]},R.id||T))})]})]}),l.jsxs("aside",{className:"detail-sidebar-column",children:[l.jsxs("div",{className:"sidebar-card teacher-card",children:[l.jsx("span",{className:"sidebar-card-label",children:"Преподаватель курса"}),l.jsxs("div",{className:"teacher-info-block",children:[l.jsx("div",{className:"teacher-avatar",children:(z=s.teacher)!=null&&z.fullName?s.teacher.fullName.split(" ").map(R=>R[0]).join("").slice(0,2):"SU"}),l.jsxs("div",{children:[l.jsx("h4",{className:"teacher-name",children:((B=s.teacher)==null?void 0:B.fullName)||"Иван Преподаватель"}),l.jsx("p",{className:"teacher-bio",children:((H=s.teacher)==null?void 0:H.bio)||"Эксперт с 8-летним стажем в IT-индустрии, автор практических программ обучения."})]})]})]}),l.jsxs("div",{className:"sidebar-card diploma-assurance-card",children:[l.jsxs("div",{className:"diploma-icon-row",children:[l.jsx("span",{className:"diploma-icon",children:"🎓"}),l.jsx("span",{className:"pill pill-ok",children:"QR-верификация"})]}),l.jsx("h4",{className:"diploma-card-title",children:"Именной сертификат"}),l.jsx("p",{className:"diploma-card-desc",children:"После сдачи финального задания вы получаете диплом с уникальным QR-кодом, подлинность которого работодатель может подтвердить онлайн за 2 секунды."}),l.jsx("a",{href:"#/apply",className:"diploma-verify-link",children:"Проверить образец диплома →"})]}),l.jsxs("div",{className:"sidebar-card cta-sidebar-card",children:[l.jsx("h4",{className:"cta-card-title",children:"Готовы приступить?"}),l.jsx("p",{className:"cta-card-text",children:"Заполните короткую заявку: подберём удобный темп, откроем личный кабинет и тестовые задания."}),l.jsx("button",{type:"button",className:"btn btn-primary btn-md cta-submit-btn",onClick:E,children:"Подать заявку на курс"})]})]})]}),l.jsx("style",{children:`
        .course-detail-page {
          width: 100%;
          animation: slide-up 0.4s var(--spring-snappy, ease-out);
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        .detail-top-nav {
          display: flex;
          align-items: center;
        }
        .back-link {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          color: rgb(var(--link));
          font-weight: 700;
          font-size: 14px;
          text-decoration: none;
          transition: transform 0.2s ease;
        }
        .back-link:hover {
          transform: translateX(-3px);
        }
        .back-arrow {
          font-size: 16px;
        }
        /* Hero Card */
        .detail-hero-card {
          border-radius: var(--radius-card, 28px);
          background: rgb(var(--surface));
          border: 1px solid rgb(var(--border));
          box-shadow: var(--shadow-poster, 0 28px 70px rgba(20, 21, 46, 0.1));
          overflow: hidden;
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr);
        }
        .detail-hero-cover-wrap {
          position: relative;
          background: #14152E;
          aspect-ratio: 16 / 10;
          overflow: hidden;
        }
        .detail-hero-cover-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .detail-hero-badge {
          position: absolute;
          left: 18px;
          top: 18px;
          z-index: 2;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
        }
        .detail-hero-info {
          padding: 32px 36px;
          display: flex;
          flex-direction: column;
          justify-content: center;
          gap: 14px;
        }
        .hero-tags-strip {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .rating-pill {
          color: #E6A700;
          font-weight: 700;
        }
        .detail-hero-title {
          font-family: var(--font-brand, 'Unbounded', sans-serif);
          font-size: clamp(1.4rem, 2.6vw, 2rem);
          font-weight: 800;
          line-height: 1.2;
          margin: 0;
          color: rgb(var(--ink));
        }
        .detail-hero-description {
          font-size: 14.5px;
          color: rgb(var(--muted));
          line-height: 1.5;
          margin: 0;
        }
        .detail-hero-actions {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-top: 6px;
          flex-wrap: wrap;
        }
        .hero-apply-btn {
          min-width: 180px;
        }
        /* Content Grid */
        .detail-content-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.8fr) minmax(0, 1fr);
          gap: 24px;
        }
        .detail-main-column {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        .detail-sidebar-column {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .detail-section-card {
          border-radius: var(--radius-card, 28px);
          background: rgb(var(--surface));
          border: 1px solid rgb(var(--border));
          padding: 28px 32px;
        }
        .section-heading {
          font-family: var(--font-brand, 'Unbounded', sans-serif);
          font-size: 1.3rem;
          font-weight: 700;
          margin: 0 0 6px;
          color: rgb(var(--ink));
        }
        .section-subheading {
          margin: 0 0 20px;
          font-size: 14px;
          color: rgb(var(--muted));
        }
        /* Modules */
        .modules-list {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .module-item {
          border: 1px solid rgb(var(--border));
          background: rgb(var(--surface-soft));
          border-radius: 18px;
          padding: 20px 22px;
        }
        .module-header {
          display: flex;
          align-items: center;
          gap: 14px;
          margin-bottom: 14px;
        }
        .module-number {
          font-family: var(--font-brand, 'Unbounded', sans-serif);
          font-size: 13px;
          font-weight: 800;
          color: rgb(var(--link));
          background: rgb(var(--cobalt-soft, 232 237 255));
          padding: 4px 10px;
          border-radius: 8px;
        }
        .module-title {
          font-family: var(--font-brand, 'Unbounded', sans-serif);
          font-size: 1.05rem;
          font-weight: 700;
          margin: 0;
          color: rgb(var(--ink));
        }
        .lessons-list {
          list-style: none;
          margin: 0;
          padding: 0;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .lesson-item {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 13.5px;
          color: rgb(var(--ink));
          padding: 6px 0;
          border-bottom: 1px solid rgba(0, 0, 0, 0.04);
        }
        .lesson-check {
          color: rgb(var(--ok-fg, 11 92 65));
          font-weight: 800;
        }
        .lesson-name {
          flex: 1;
        }
        .lesson-duration {
          color: rgb(var(--subtle));
          font-size: 12px;
          font-variant-numeric: tabular-nums;
        }
        /* Features Banner */
        .features-banner {
          background: rgb(var(--surface-soft));
        }
        .features-title {
          font-family: var(--font-brand, 'Unbounded', sans-serif);
          font-size: 1.1rem;
          margin: 0 0 16px;
        }
        .features-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 14px;
        }
        .feature-tile {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          background: rgb(var(--surface));
          padding: 14px 16px;
          border-radius: 14px;
          border: 1px solid rgb(var(--border));
        }
        .feature-icon {
          font-size: 20px;
          flex-shrink: 0;
        }
        .feature-text {
          font-size: 13px;
          line-height: 1.4;
          color: rgb(var(--ink));
        }
        /* Reviews */
        .reviews-list {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        .review-card {
          border: 1px solid rgb(var(--border));
          background: rgb(var(--surface-soft));
          border-radius: 16px;
          padding: 16px 18px;
        }
        .review-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
        }
        .review-author {
          font-weight: 700;
          font-size: 13.5px;
          color: rgb(var(--ink));
        }
        .review-stars {
          color: #E6A700;
          letter-spacing: 2px;
          font-size: 12px;
        }
        .review-text {
          margin: 0 0 6px;
          font-size: 13px;
          color: rgb(var(--muted));
          line-height: 1.45;
        }
        .review-date {
          font-size: 11.5px;
          color: rgb(var(--subtle));
        }
        /* Sidebar Cards */
        .sidebar-card {
          border-radius: 20px;
          background: rgb(var(--surface));
          border: 1px solid rgb(var(--border));
          padding: 22px 24px;
        }
        .sidebar-card-label {
          font-size: 11.5px;
          text-transform: uppercase;
          font-weight: 800;
          letter-spacing: 0.6px;
          color: rgb(var(--subtle));
          display: block;
          margin-bottom: 12px;
        }
        .teacher-info-block {
          display: flex;
          gap: 14px;
          align-items: flex-start;
        }
        .teacher-avatar {
          width: 48px;
          height: 48px;
          border-radius: 14px;
          background: rgb(var(--cobalt));
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: var(--font-brand, 'Unbounded', sans-serif);
          font-weight: 800;
          font-size: 15px;
          flex-shrink: 0;
        }
        .teacher-name {
          margin: 0 0 4px;
          font-size: 14.5px;
          font-weight: 700;
          color: rgb(var(--ink));
        }
        .teacher-bio {
          margin: 0;
          font-size: 12.5px;
          color: rgb(var(--muted));
          line-height: 1.4;
        }
        .diploma-assurance-card {
          background: rgb(var(--surface-soft));
        }
        .diploma-icon-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 10px;
        }
        .diploma-icon {
          font-size: 26px;
        }
        .diploma-card-title {
          font-family: var(--font-brand, 'Unbounded', sans-serif);
          font-size: 1rem;
          margin: 0 0 6px;
          color: rgb(var(--ink));
        }
        .diploma-card-desc {
          margin: 0 0 12px;
          font-size: 12.5px;
          color: rgb(var(--muted));
          line-height: 1.45;
        }
        .diploma-verify-link {
          font-size: 12.5px;
          color: rgb(var(--link));
          font-weight: 700;
          text-decoration: none;
        }
        .cta-sidebar-card {
          background: linear-gradient(145deg, #14152E 0%, #1E2554 100%);
          border-color: rgba(47, 75, 255, 0.35);
          color: #ffffff;
        }
        .cta-card-title {
          font-family: var(--font-brand, 'Unbounded', sans-serif);
          font-size: 1.1rem;
          margin: 0 0 8px;
          color: #ffffff;
        }
        .cta-card-text {
          margin: 0 0 16px;
          font-size: 13px;
          color: rgba(255, 255, 255, 0.75);
          line-height: 1.45;
        }
        .cta-submit-btn {
          width: 100%;
          background: var(--lemon, #FFE45C);
          color: var(--lemon-ink, #14152E);
          box-shadow: 0 6px 20px rgba(255, 228, 92, 0.28);
        }
        .cta-submit-btn:hover {
          filter: brightness(0.95);
        }
        @media (max-width: 900px) {
          .detail-hero-card {
            grid-template-columns: 1fr;
          }
          .detail-content-grid {
            grid-template-columns: 1fr;
          }
          .features-grid {
            grid-template-columns: 1fr;
          }
        }
      `})]})}const xi=3;function Gh(){const{id:o}=ud();if(o)return l.jsx(yd,{});const[u,s]=x.useState(Tn),[d,f]=x.useState(!0),[p,m]=x.useState("all"),[y,w]=x.useState(""),[E,g]=x.useState(1);x.useEffect(()=>{let R=!0;return f(!0),xd().then(T=>{R&&(Array.isArray(T)&&T.length>0?s(T):s(Tn))}).catch(()=>{R&&s(Tn)}).finally(()=>{R&&f(!1)}),()=>{R=!1}},[]);const b=x.useMemo(()=>{const R=y.trim().toLowerCase();return u.filter(T=>{var ne;const q=p==="all"||Number(T.track)===Number(p),Y=!R||(T.title||"").toLowerCase().includes(R)||(T.description||"").toLowerCase().includes(R)||(((ne=T.teacher)==null?void 0:ne.fullName)||"").toLowerCase().includes(R);return q&&Y})},[u,p,y]);x.useEffect(()=>{g(1)},[p,y]);const N=Math.max(1,Math.ceil(b.length/xi)),M=Math.min(E,N),D=x.useMemo(()=>{const R=(M-1)*xi;return b.slice(R,R+xi)},[b,M]),C=x.useCallback(R=>{bi(R,[{transform:"scale(1)"},{transform:"scale(0.92)"},{transform:"scale(1.06)"},{transform:"scale(1)"}],{duration:280,spring:"bouncy"})},[]),z=(R,T)=>{C(T.currentTarget),m(R)},B=(R,T)=>{C(T.currentTarget),g(R);const q=document.getElementById("catalog-showcase-head");q&&q.scrollIntoView({behavior:"smooth",block:"start"})},H=()=>{m("all"),w(""),g(1)};return l.jsxs("div",{className:"courses-page-container",children:[l.jsxs("section",{id:"catalog-showcase-head",className:"showcase-card","aria-label":"Карточки программ обучения",children:[l.jsxs("div",{className:"showcase-head",children:[l.jsxs("div",{className:"showcase-title-block",children:[l.jsx("span",{className:"pill pill-catalog-badge",children:"Живой каталог SkillUp"}),l.jsx("h2",{className:"showcase-title",children:"Выберите курс со старта"}),l.jsx("p",{className:"showcase-subtitle",children:"Интерактивная практика в тренажёрах, автотесты в браузере и именной диплом с QR-верификацией."})]}),l.jsxs("div",{className:"filter-bar",role:"toolbar","aria-label":"Фильтры курсов",children:[l.jsxs("div",{className:"track-pills-group",role:"group","aria-label":"Фильтрация по направлению",children:[l.jsx("button",{type:"button",className:`filter-pill ${p==="all"?"is-active":""}`,onClick:R=>z("all",R),"aria-pressed":p==="all",children:"Все"}),l.jsx("button",{type:"button",className:`filter-pill ${p===0?"is-active":""}`,onClick:R=>z(0,R),"aria-pressed":p===0,children:"Разработка"}),l.jsx("button",{type:"button",className:`filter-pill ${p===1?"is-active":""}`,onClick:R=>z(1,R),"aria-pressed":p===1,children:"Дизайн"})]}),l.jsxs("div",{className:"search-wrap",children:[l.jsxs("svg",{className:"search-icon",viewBox:"0 0 20 20",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:[l.jsx("circle",{cx:"8.5",cy:"8.5",r:"5.5"}),l.jsx("line",{x1:"12.5",y1:"12.5",x2:"17",y2:"17"})]}),l.jsx("input",{type:"search",id:"course-search",className:"input course-search-input",placeholder:"Поиск курса…",value:y,onChange:R=>w(R.target.value),"aria-label":"Поиск курса по названию или описанию"}),y&&l.jsx("button",{type:"button",className:"search-clear-btn",onClick:()=>w(""),"aria-label":"Очистить поиск",children:"✕"})]})]})]}),l.jsx("div",{id:"course-cards",className:"courses-grid","aria-busy":d,"aria-live":"polite",children:d?Array.from({length:3}).map((R,T)=>l.jsxs("div",{className:"course-card-skeleton","aria-hidden":"true",children:[l.jsx("div",{className:"skeleton-cover"}),l.jsxs("div",{className:"skeleton-body",children:[l.jsx("div",{className:"skeleton-line skeleton-title"}),l.jsx("div",{className:"skeleton-line skeleton-desc"}),l.jsx("div",{className:"skeleton-line skeleton-meta"}),l.jsxs("div",{className:"skeleton-btns",children:[l.jsx("div",{className:"skeleton-btn"}),l.jsx("div",{className:"skeleton-btn"})]})]})]},T)):D.length>0?D.map(R=>l.jsx(Kh,{course:R},R.id)):l.jsxs("div",{className:"courses-empty-state",children:[l.jsx("div",{className:"empty-icon-box",children:"🔍"}),l.jsx("h3",{className:"empty-title",children:"Курсов не найдено"}),l.jsxs("p",{className:"empty-desc",children:["По текущему запросу «",y||(p===0?"Разработка":"Дизайн"),"» ничего не найдено. Попробуйте изменить поисковые слова или сбросить фильтры."]}),l.jsx("button",{type:"button",className:"btn btn-outline btn-sm empty-reset-btn",onClick:H,children:"Сбросить фильтры"})]})}),!d&&b.length>0&&l.jsxs("div",{className:"pagination-bar",role:"navigation","aria-label":"Постраничная навигация по каталогу",children:[l.jsxs("div",{className:"pagination-info",children:["Показано ",(M-1)*xi+1,"–",Math.min(M*xi,b.length)," из"," ",b.length," курсов"]}),l.jsxs("div",{className:"pagination-controls",children:[l.jsx("button",{type:"button",className:"btn btn-outline btn-sm page-nav-btn",disabled:M<=1,onClick:R=>B(M-1,R),"aria-label":"Предыдущая страница каталога",children:"← Назад"}),l.jsx("div",{className:"page-numbers-list",children:Array.from({length:N},(R,T)=>{const q=T+1,Y=q===M;return l.jsx("button",{type:"button",className:`page-num-btn ${Y?"is-active":""}`,onClick:ne=>B(q,ne),"aria-label":`Страница ${q}`,"aria-current":Y?"page":void 0,children:q},q)})}),l.jsx("button",{type:"button",className:"btn btn-outline btn-sm page-nav-btn",disabled:M>=N,onClick:R=>B(M+1,R),"aria-label":"Следующая страница каталога",children:"Вперёд →"})]})]})]}),l.jsx("style",{children:`
        .courses-page-container {
          width: 100%;
          animation: slide-up 0.4s var(--spring-snappy, ease-out);
        }
        .showcase-card {
          border-radius: var(--radius-card, 28px);
          background: rgb(var(--surface));
          border: 1px solid rgb(var(--border));
          box-shadow: var(--shadow-poster, 0 28px 70px rgba(20, 21, 46, 0.1));
          padding: 32px 36px 40px;
          display: flex;
          flex-direction: column;
          gap: 28px;
        }
        .showcase-head {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 20px;
          padding-bottom: 20px;
          border-bottom: 1px solid rgb(var(--border));
        }
        .showcase-title-block {
          max-width: 580px;
        }
        .pill-catalog-badge {
          background: rgb(var(--cobalt-soft, 232 237 255));
          color: rgb(var(--link, 47 75 255));
          font-weight: 700;
          font-size: 12px;
          padding: 5px 12px;
        }
        .showcase-title {
          font-family: var(--font-brand, 'Unbounded', sans-serif);
          font-size: clamp(1.35rem, 2.5vw, 1.85rem);
          font-weight: 800;
          line-height: 1.25;
          margin: 10px 0 6px;
          color: rgb(var(--ink));
        }
        .showcase-subtitle {
          margin: 0;
          font-size: 14.5px;
          color: rgb(var(--muted));
          line-height: 1.45;
        }
        .filter-bar {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }
        .track-pills-group {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: rgb(var(--surface-soft));
          padding: 4px;
          border-radius: var(--radius-pill, 999px);
          border: 1px solid rgb(var(--border));
        }
        .filter-pill {
          padding: 7px 16px;
          border-radius: var(--radius-pill, 999px);
          border: 1px solid transparent;
          background: transparent;
          color: rgb(var(--muted));
          font-size: 13.5px;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          transition: background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease;
        }
        .filter-pill:hover {
          color: rgb(var(--ink));
        }
        .filter-pill.is-active {
          background: rgb(var(--cobalt));
          color: #ffffff;
          box-shadow: 0 4px 12px rgba(47, 75, 255, 0.3);
        }
        .search-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }
        .search-icon {
          position: absolute;
          left: 12px;
          width: 16px;
          height: 16px;
          color: rgb(var(--subtle));
          pointer-events: none;
        }
        .course-search-input {
          width: 240px;
          padding: 8px 32px 8px 34px;
          border-radius: 12px;
          border: 1px solid rgb(var(--border));
          background: rgb(var(--surface-soft));
          font-size: 13.5px;
          color: rgb(var(--ink));
          transition: border-color 0.2s ease, box-shadow 0.2s ease, width 0.2s ease;
        }
        .course-search-input:focus {
          outline: none;
          border-color: rgb(var(--link));
          background: rgb(var(--surface));
          box-shadow: 0 0 0 3px rgb(var(--cobalt-soft, 232 237 255));
          width: 270px;
        }
        .course-search-input::placeholder {
          color: rgb(var(--subtle));
        }
        .search-clear-btn {
          position: absolute;
          right: 10px;
          background: none;
          border: none;
          color: rgb(var(--subtle));
          font-size: 13px;
          cursor: pointer;
          padding: 2px 4px;
        }
        .search-clear-btn:hover {
          color: rgb(var(--ink));
        }
        .courses-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 20px;
        }
        .courses-empty-state {
          grid-column: 1 / -1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 56px 20px;
          text-align: center;
          background: rgb(var(--surface-soft));
          border-radius: 20px;
          border: 1px dashed rgb(var(--border-strong));
        }
        .empty-icon-box {
          font-size: 32px;
          margin-bottom: 12px;
          opacity: 0.8;
        }
        .empty-title {
          font-family: var(--font-brand, 'Unbounded', sans-serif);
          font-size: 1.15rem;
          margin: 0 0 8px;
          color: rgb(var(--ink));
        }
        .empty-desc {
          margin: 0 0 20px;
          max-width: 440px;
          font-size: 14px;
          color: rgb(var(--muted));
          line-height: 1.5;
        }
        .empty-reset-btn {
          min-width: 160px;
        }
        .pagination-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 16px;
          padding-top: 16px;
          border-top: 1px solid rgb(var(--border));
        }
        .pagination-info {
          font-size: 13.5px;
          color: rgb(var(--muted));
          font-weight: 500;
        }
        .pagination-controls {
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }
        .page-numbers-list {
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .page-num-btn {
          width: 36px;
          height: 36px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 10px;
          border: 1px solid rgb(var(--border));
          background: rgb(var(--surface-soft));
          color: rgb(var(--ink));
          font-size: 13.5px;
          font-weight: 700;
          cursor: pointer;
          transition: background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease;
        }
        .page-num-btn:hover {
          border-color: rgb(var(--link));
          color: rgb(var(--link));
        }
        .page-num-btn.is-active {
          background: rgb(var(--cobalt));
          border-color: rgb(var(--cobalt));
          color: #ffffff;
          box-shadow: 0 4px 12px rgba(47, 75, 255, 0.28);
        }
        .page-nav-btn {
          padding: 8px 14px;
        }
        /* Skeletons */
        .course-card-skeleton {
          border-radius: 20px;
          border: 1px solid rgb(var(--border));
          background: rgb(var(--surface-soft));
          overflow: hidden;
          display: flex;
          flex-direction: column;
        }
        .skeleton-cover {
          aspect-ratio: 16 / 8.5;
          background: linear-gradient(90deg, rgba(20,21,46,0.06) 25%, rgba(20,21,46,0.12) 50%, rgba(20,21,46,0.06) 75%);
          background-size: 200% 100%;
          animation: skeleton-pulse 1.5s infinite;
        }
        .skeleton-body {
          padding: 16px 18px 18px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .skeleton-line {
          border-radius: 6px;
          background: linear-gradient(90deg, rgba(20,21,46,0.05) 25%, rgba(20,21,46,0.1) 50%, rgba(20,21,46,0.05) 75%);
          background-size: 200% 100%;
          animation: skeleton-pulse 1.5s infinite;
        }
        .skeleton-title {
          width: 75%;
          height: 20px;
        }
        .skeleton-desc {
          width: 95%;
          height: 38px;
        }
        .skeleton-meta {
          width: 60%;
          height: 14px;
          margin-top: 4px;
        }
        .skeleton-btns {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
          margin-top: 4px;
        }
        .skeleton-btn {
          height: 34px;
          border-radius: 10px;
          background: linear-gradient(90deg, rgba(20,21,46,0.05) 25%, rgba(20,21,46,0.1) 50%, rgba(20,21,46,0.05) 75%);
          background-size: 200% 100%;
          animation: skeleton-pulse 1.5s infinite;
        }
        @keyframes skeleton-pulse {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        @media (max-width: 1024px) {
          .courses-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 680px) {
          .showcase-card {
            padding: 20px 18px 24px;
          }
          .courses-grid {
            grid-template-columns: 1fr;
          }
          .showcase-head {
            flex-direction: column;
            align-items: stretch;
          }
          .filter-bar {
            flex-direction: column;
            align-items: stretch;
          }
          .track-pills-group {
            display: flex;
            justify-content: space-between;
          }
          .filter-pill {
            flex: 1;
            text-align: center;
          }
          .search-wrap {
            width: 100%;
          }
          .course-search-input {
            width: 100% !important;
          }
          .pagination-bar {
            flex-direction: column;
            align-items: center;
          }
        }
      `})]})}const Jh=`
.apply-page-container {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: 18px 24px 36px;
  animation: slide-up 0.4s var(--spring-glide) both;
}

.apply-split {
  display: grid;
  grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.05fr);
  gap: 22px;
  align-items: stretch;
}

@media (max-width: 920px) {
  .apply-split {
    grid-template-columns: minmax(0, 1fr);
    gap: 18px;
  }
  .apply-page-container {
    padding: 12px 14px 28px;
  }
}

/* ─── Left Promo & Trust Card ────────────────────────────────────────────── */
.apply-trust-card {
  background: linear-gradient(155deg, #14152E 0%, #20339E 55%, #2436B8 100%);
  color: #FFFFFF;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 20px;
  padding: 26px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 20px;
  box-shadow: 0 16px 40px rgba(20, 21, 46, 0.22);
  position: relative;
  overflow: hidden;
}

.apply-trust-card::before {
  content: '';
  position: absolute;
  top: -50px;
  right: -50px;
  width: 180px;
  height: 180px;
  background: radial-gradient(circle, rgba(255, 228, 92, 0.12) 0%, transparent 70%);
  pointer-events: none;
}

.trust-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.trust-badge-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.pill-trust {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 11px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.02em;
  background: rgba(143, 227, 190, 0.18);
  color: #8FE3BE;
  border: 1px solid rgba(143, 227, 190, 0.35);
}

.trust-title {
  font-family: var(--font-brand, 'Unbounded', sans-serif);
  font-size: clamp(1.2rem, 2.2vw, 1.45rem);
  font-weight: 700;
  line-height: 1.25;
  margin: 0;
  color: #FFFFFF;
}

.trust-subtitle {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.82);
  margin: 0;
  line-height: 1.45;
}

/* ─── QR Verification Block ─────────────────────────────────────────────── */
.verify-box {
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 14px;
  padding: 14px;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.verify-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.verify-label {
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--lemon, #FFE45C);
  display: flex;
  align-items: center;
  gap: 6px;
}

.verify-input-group {
  display: flex;
  gap: 8px;
  align-items: center;
}

@media (max-width: 480px) {
  .verify-input-group {
    flex-direction: column;
    align-items: stretch;
  }
}

.input-verify {
  flex: 1;
  min-width: 0;
  background: #FFFFFF !important;
  color: #14152E !important;
  border: 1px solid rgba(255, 255, 255, 0.3) !important;
  border-radius: 9px;
  padding: 8.5px 12px;
  font-size: 13px;
  font-weight: 500;
  outline: none;
  transition: box-shadow 0.18s ease;
}

.input-verify::placeholder {
  color: #7B819E;
}

.input-verify:focus {
  box-shadow: 0 0 0 3px rgba(255, 228, 92, 0.45);
}

.btn-verify {
  background: var(--lemon, #FFE45C);
  color: var(--lemon-ink, #14152E);
  font-weight: 700;
  font-size: 12.5px;
  padding: 8.5px 14px;
  border-radius: 9px;
  border: none;
  cursor: pointer;
  white-space: nowrap;
  transition: transform 0.14s ease, filter 0.14s ease;
  flex-shrink: 0;
}

.btn-verify:hover:not(:disabled) {
  filter: brightness(1.06);
  transform: translateY(-1px);
}

.btn-verify:active:not(:disabled) {
  transform: translateY(0);
}

.btn-verify:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.verify-status {
  margin: 8px 0 0;
  font-size: 12px;
  line-height: 1.4;
  min-height: 18px;
  word-break: break-word;
}

.badge-valid {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 8px;
  background: rgba(143, 227, 190, 0.2);
  border: 1px solid rgba(143, 227, 190, 0.45);
  color: #8FE3BE;
  font-weight: 600;
  font-size: 12px;
  width: 100%;
}

.badge-valid svg {
  flex-shrink: 0;
}

.badge-invalid {
  color: #FDA4AF;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 5px;
}

/* ─── Quote & Review Box ─────────────────────────────────────────────────── */
.quote-box {
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 14px;
  padding: 13px 15px;
  font-size: 12.5px;
  line-height: 1.45;
  color: rgba(255, 255, 255, 0.94);
}

.quote-stars {
  color: var(--lemon, #FFE45C);
  font-weight: 700;
  margin-bottom: 4px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.quote-author {
  color: rgba(255, 255, 255, 0.75);
  font-weight: 500;
}

.quote-text {
  font-style: italic;
  margin: 0;
}

/* ─── Contacts Block ─────────────────────────────────────────────────────── */
.contacts-block {
  background: rgba(0, 0, 0, 0.15);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 14px;
  padding: 13px 15px;
  font-size: 12.5px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: rgba(255, 255, 255, 0.9);
}

.contact-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.contact-key {
  color: var(--lemon, #FFE45C);
  font-weight: 700;
  min-width: 62px;
}

.contact-link {
  color: #FFFFFF;
  text-decoration: underline;
  text-underline-offset: 3px;
  transition: opacity 0.15s ease;
}

.contact-link:hover {
  opacity: 0.82;
}

.contacts-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 4px;
}

.btn-pill-ghost {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: rgba(255, 255, 255, 0.12);
  color: #FFFFFF;
  font-size: 11.5px;
  font-weight: 600;
  padding: 5px 11px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  cursor: pointer;
  text-decoration: none;
  transition: background 0.15s ease, transform 0.14s ease;
}

.btn-pill-ghost:hover {
  background: rgba(255, 255, 255, 0.2);
  transform: translateY(-1px);
}

/* ─── Right Application Form Card ────────────────────────────────────────── */
.apply-form-card {
  background: rgb(var(--card-bg, 255 255 255));
  border: 1px solid rgb(var(--border, 214 221 240));
  border-radius: 20px;
  padding: 28px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  box-shadow: 0 16px 40px rgba(20, 21, 46, 0.08);
}

@media (max-width: 640px) {
  .apply-form-card {
    padding: 20px 16px;
  }
}

.form-header {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.form-title {
  font-family: var(--font-brand, 'Unbounded', sans-serif);
  font-size: clamp(1.15rem, 2vw, 1.35rem);
  font-weight: 700;
  color: rgb(var(--ink, 20 21 46));
  margin: 0;
}

.form-subtitle {
  font-size: 12.5px;
  color: rgb(var(--muted, 84 89 118));
  margin: 0;
}

.form-row-2 {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 10px;
}

@media (max-width: 640px) {
  .form-row-2 {
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
  }
}

.app-input {
  width: 100%;
  min-width: 0;
  border-radius: 10px;
  border: 1px solid rgb(var(--border-strong, 184 194 224));
  background: rgb(var(--card-bg, 255 255 255));
  color: rgb(var(--ink, 20 21 46));
  padding: 9.5px 12px;
  font-size: 13.5px;
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
  font-family: inherit;
}

.app-input::placeholder {
  color: rgb(var(--subtle, 132 138 168));
}

.app-input:focus {
  outline: none;
  border-color: rgb(var(--link, 47 75 255));
  box-shadow: 0 0 0 3px rgba(47, 75, 255, 0.18);
}

select.app-input {
  cursor: pointer;
  appearance: auto;
}

textarea.app-input {
  resize: vertical;
  min-height: 64px;
}

/* ─── Captcha Box ────────────────────────────────────────────────────────── */
.captcha-container {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  padding: 9px 12px;
  border-radius: 12px;
  background: rgb(var(--surface-soft, 245 247 253));
  border: 1px solid rgb(var(--border, 214 221 240));
}

.captcha-question {
  font-size: 13px;
  font-weight: 700;
  color: rgb(var(--ink, 20 21 46));
  min-width: 130px;
}

.captcha-input {
  width: 90px;
  padding: 7px 10px;
  font-size: 13px;
  text-align: center;
  font-weight: 700;
}

.btn-captcha-refresh {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: transparent;
  border: 1px solid rgb(var(--border-strong, 184 194 224));
  color: rgb(var(--muted, 84 89 118));
  cursor: pointer;
  transition: all 0.16s ease;
}

.btn-captcha-refresh:hover {
  background: rgb(var(--card-bg, 255 255 255));
  color: rgb(var(--ink, 20 21 46));
  border-color: rgb(var(--link, 47 75 255));
  transform: rotate(35deg);
}

.btn-captcha-refresh:active {
  transform: rotate(180deg);
}

/* ─── Submit Button ──────────────────────────────────────────────────────── */
.btn-submit-app {
  background: rgb(var(--cobalt, 47 75 255));
  color: #FFFFFF;
  font-family: var(--font-brand, 'Unbounded', sans-serif);
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: 0.02em;
  padding: 12px 20px;
  border-radius: 12px;
  border: none;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: background 0.18s ease, transform 0.14s ease, box-shadow 0.18s ease;
  box-shadow: 0 4px 14px rgba(47, 75, 255, 0.28);
}

.btn-submit-app:hover:not(:disabled) {
  background: rgb(var(--cobalt-hover, 32 54 214));
  transform: translateY(-1.5px);
  box-shadow: 0 6px 20px rgba(47, 75, 255, 0.38);
}

.btn-submit-app:active:not(:disabled) {
  transform: translateY(0);
}

.btn-submit-app:disabled {
  opacity: 0.65;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

/* ─── Submission Status ──────────────────────────────────────────────────── */
.form-status-msg {
  margin: 0;
  font-size: 13px;
  line-height: 1.45;
  min-height: 19px;
  font-weight: 500;
  transition: opacity 0.2s ease;
}

.form-status-msg.is-ok {
  color: rgb(var(--ok-fg, 11 92 65));
}

.form-status-msg.is-err {
  color: rgb(var(--err-fg, 194 38 75));
}
`;function Zh({initialCode:o="",onVerified:u}){const[s,d]=x.useState(o),[f,p]=x.useState(!1),[m,y]=x.useState(null),[w,E]=x.useState(""),g=x.useRef(null),b=x.useRef(null),N=x.useRef(""),M=x.useCallback(async C=>{const z=String(C??s).trim();if(!z){E("Введите код проверки с диплома."),y(null),an(g.current);return}p(!0),E(""),y(null);try{const B=await Yh(z);B.valid?(y(B),E(""),u==null||u(B),b.current&&bi(b.current,[{opacity:0,transform:"scale(0.94) translateY(4px)"},{opacity:1,transform:"scale(1) translateY(0)"}],{spring:"bouncy"})):(y(null),E(B.error||"Сертификат с таким кодом не найден."),an(g.current))}catch{y(null),E("Ошибка проверки: нет связи с сервером."),an(g.current)}finally{p(!1)}},[s,u]);x.useEffect(()=>{o&&o!==N.current&&(N.current=o,d(o),M(o))},[o,M]);const D=C=>{C.preventDefault(),M()};return l.jsxs("div",{className:"verify-box",children:[l.jsx("div",{className:"verify-header",children:l.jsxs("span",{className:"verify-label",children:[l.jsxs("svg",{width:"15",height:"15",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:[l.jsx("rect",{x:"3",y:"3",width:"7",height:"7"}),l.jsx("rect",{x:"14",y:"3",width:"7",height:"7"}),l.jsx("rect",{x:"14",y:"14",width:"7",height:"7"}),l.jsx("rect",{x:"3",y:"14",width:"7",height:"7"})]}),"Проверка QR-диплома"]})}),l.jsxs("form",{id:"verify-form",onSubmit:D,noValidate:!0,children:[l.jsxs("div",{className:"verify-input-group",children:[l.jsx("input",{ref:g,type:"text",id:"verify-code",className:"input-verify",placeholder:"Код сертификата (напр. SKILLUP-DEMO)",maxLength:32,value:s,onChange:C=>d(C.target.value),disabled:f,"aria-label":"Код проверки сертификата",autoComplete:"off",spellCheck:"false"}),l.jsx("button",{type:"submit",id:"verify-btn",className:"btn-verify",disabled:f,children:f?"Проверяем…":"Проверить"})]}),l.jsxs("div",{ref:b,id:"verify-result",className:"verify-status",role:"status","aria-live":"polite",children:[w&&l.jsxs("span",{className:"badge-invalid",children:[l.jsxs("svg",{width:"14",height:"14",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:[l.jsx("circle",{cx:"12",cy:"12",r:"10"}),l.jsx("line",{x1:"12",y1:"8",x2:"12",y2:"12"}),l.jsx("line",{x1:"12",y1:"16",x2:"12.01",y2:"16"})]}),w]}),(m==null?void 0:m.valid)&&l.jsxs("div",{className:"badge-valid",children:[l.jsxs("svg",{width:"16",height:"16",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:[l.jsx("path",{d:"M22 11.08V12a10 10 0 1 1-5.93-9.14"}),l.jsx("polyline",{points:"22 4 12 14.01 9 11.01"})]}),l.jsxs("span",{children:[l.jsx("strong",{children:"✓ Подлинный диплом:"})," ",m.student||"Студент"," — «",m.course||"Курс","»",m.issuedAt?` (${new Date(m.issuedAt).toLocaleDateString("ru-RU")})`:""]})]})]})]})]})}function e0({initialCode:o}){var m;const[u,s]=x.useState(null),[d,f]=x.useState(null),p=Qt();return x.useEffect(()=>{let y=!0;return Hh().then(w=>{y&&w&&s(w)}),Qh().then(w=>{y&&w&&f(w)}),()=>{y=!1}},[]),l.jsxs("div",{className:"apply-trust-card",children:[l.jsxs("div",{className:"trust-section",children:[l.jsx("div",{className:"trust-badge-row",children:l.jsxs("span",{className:"pill-trust",children:[l.jsx("svg",{width:"12",height:"12",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:l.jsx("polyline",{points:"20 6 9 17 4 12"})}),"Прозрачность и доверие"]})}),l.jsx("h2",{className:"trust-title",children:"Проверьте диплом и контакты центра"}),l.jsx("p",{className:"trust-subtitle",children:"Каждый выпускник получает сертификат с уникальным QR-кодом и защитой от подделки. Любой работодатель может мгновенно подтвердить квалификацию."}),l.jsx(Zh,{initialCode:o})]}),u&&l.jsxs("div",{id:"quote-box",className:"quote-box",children:[l.jsxs("div",{className:"quote-stars",children:["★".repeat(Math.max(1,Math.min(5,u.rating||5))),l.jsxs("span",{className:"quote-author",children:["· ",u.author]}),((m=u.course)==null?void 0:m.title)&&l.jsxs("span",{style:{opacity:.8},children:["(",u.course.title,")"]})]}),l.jsxs("p",{className:"quote-text",children:["«",u.text,"»"]})]}),l.jsxs("div",{className:"contacts-block",children:[l.jsxs("div",{className:"contact-row",children:[l.jsx("span",{className:"contact-key",children:"Email:"}),l.jsx("a",{id:"contact-email",className:"contact-link",href:`mailto:${(d==null?void 0:d.email)||"info@skillup.ru"}`,children:(d==null?void 0:d.email)||"info@skillup.ru"})]}),l.jsxs("div",{className:"contact-row",children:[l.jsx("span",{className:"contact-key",children:"Телефон:"}),l.jsx("a",{id:"contact-phone",className:"contact-link",href:`tel:${((d==null?void 0:d.phone)||"+70000000000").replace(/[^+\d]/g,"")}`,children:(d==null?void 0:d.phone)||"+7 (000) 000-00-00"})]}),l.jsxs("div",{id:"contact-hours",className:"contact-row",style:{opacity:.85},children:[l.jsx("span",{className:"contact-key",children:"Режим:"}),l.jsx("span",{children:(d==null?void 0:d.hours)||"Пн–Пт, 10:00–19:00 (МСК)"})]}),(d==null?void 0:d.address)&&d.address!=="Адрес уточняется"&&l.jsxs("div",{id:"contact-address",className:"contact-row",style:{opacity:.85},children:[l.jsx("span",{className:"contact-key",children:"Адрес:"}),l.jsx("span",{children:d.address})]}),l.jsxs("div",{className:"contacts-actions",children:[l.jsx("button",{type:"button",className:"btn-pill-ghost",onClick:()=>p("/courses"),"aria-label":"Перейти к списку курсов",children:"Каталог программ →"}),l.jsx("button",{type:"button",className:"btn-pill-ghost",onClick:()=>p("/demo"),"aria-label":"Перейти к тест-драйву",children:"Тест-драйв с XP →"})]})]})]})}function t0({initialCourseId:o=""}){const[u,s]=x.useState([]),[d,f]=x.useState(o),[p,m]=x.useState(""),[y,w]=x.useState(""),[E,g]=x.useState(""),[b,N]=x.useState(""),[M,D]=x.useState({token:"",question:"Загрузка…"}),[C,z]=x.useState(""),[B,H]=x.useState(!1),[R,T]=x.useState(null),q=x.useRef(null),Y=x.useRef(null),ne=x.useRef(null),ue=x.useRef(null),Ee=x.useRef(null);x.useEffect(()=>{let re=!0;return xd().then(me=>{re&&me&&s(me)}),()=>{re=!1}},[]),x.useEffect(()=>{if(o&&u.length>0){const re=u.find(me=>me.id.toLowerCase()===o.toLowerCase()||me.id.replace("demo-","").toLowerCase()===o.toLowerCase()||me.title.toLowerCase().includes(o.toLowerCase()));f(re?re.id:o)}else o&&f(o)},[o,u]);const de=x.useCallback(async()=>{D(re=>({...re,question:"Загрузка…"})),z("");try{const re=await qh();D(re)}catch{D({token:"demo",question:"Сколько будет 3 + 5? (демо)"})}},[]);x.useEffect(()=>{de()},[de]);const Ve=async re=>{var G,se,U;re.preventDefault(),T(null);const me=p.trim(),_=y.trim(),V=C.trim();if(!me){T({text:"Укажите ваше имя.",ok:!1}),an(Y.current),(G=Y.current)==null||G.focus();return}if(!_||!_.includes("@")||_.length<5){T({text:"Укажите корректный email адрес.",ok:!1}),an(ne.current),(se=ne.current)==null||se.focus();return}if(!V){T({text:"Решите проверочный пример.",ok:!1}),an(ue.current),(U=ue.current)==null||U.focus();return}H(!0);try{const J=await Xh({name:me,email:_,phone:E.trim()||void 0,message:b.trim()||void 0,courseId:d||null,captchaToken:M.token,captchaAnswer:V});J.ok?(T({text:J.message||"Заявка принята! Подберём курс и свяжемся с вами в течение рабочего дня.",ok:!0}),m(""),w(""),g(""),N(""),z(""),Ee.current&&bi(Ee.current,[{opacity:0,transform:"translateY(6px)"},{opacity:1,transform:"translateY(0)"}],{spring:"bouncy"}),de()):(T({text:J.error||"Не удалось отправить заявку.",ok:!1}),an(q.current),de())}catch{T({text:"Ошибка отправки: проверьте подключение к сети.",ok:!1}),an(q.current),de()}finally{H(!1)}};return l.jsxs("form",{ref:q,id:"apply-form",className:"apply-form-card",onSubmit:Ve,noValidate:!0,children:[l.jsxs("div",{className:"form-header",children:[l.jsx("h2",{className:"form-title",children:"Быстрая заявка на консультацию"}),l.jsx("p",{className:"form-subtitle",children:"Без обязательств и спама · ответим в течение рабочего дня"})]}),l.jsxs("div",{className:"form-row-2",children:[l.jsx("div",{children:l.jsx("input",{ref:Y,type:"text",name:"name",className:"app-input",placeholder:"Ваше имя *",required:!0,maxLength:255,autoComplete:"name","aria-label":"Имя",value:p,onChange:re=>m(re.target.value),disabled:B})}),l.jsx("div",{children:l.jsx("input",{ref:ne,type:"email",name:"email",className:"app-input",placeholder:"Email *",required:!0,maxLength:255,autoComplete:"email","aria-label":"Email",value:y,onChange:re=>w(re.target.value),disabled:B})})]}),l.jsxs("div",{className:"form-row-2",children:[l.jsx("div",{children:l.jsx("input",{type:"tel",name:"phone",className:"app-input",placeholder:"Телефон (по желанию)",maxLength:40,autoComplete:"tel",inputMode:"tel","aria-label":"Телефон",value:E,onChange:re=>g(re.target.value),disabled:B})}),l.jsx("div",{children:l.jsxs("select",{name:"courseId",id:"course-select",className:"app-input","aria-label":"Курс",value:d,onChange:re=>f(re.target.value),disabled:B,children:[l.jsx("option",{value:"",children:"Любой курс (поможем выбрать)"}),u.map(re=>l.jsx("option",{value:re.id,children:re.title},re.id))]})})]}),l.jsx("div",{children:l.jsx("textarea",{name:"message",className:"app-input",rows:2,placeholder:"Цель обучения: например, «Хочу освоить Python с нуля» или «UI/UX в Figma»",maxLength:1e3,"aria-label":"Комментарий к заявке",value:b,onChange:re=>N(re.target.value),disabled:B})}),l.jsxs("div",{className:"captcha-container",children:[l.jsx("span",{id:"captcha-q",className:"captcha-question","data-testid":"captcha-question",children:M.question}),l.jsx("input",{ref:ue,type:"text",name:"captchaAnswer",className:"app-input captcha-input",placeholder:"Ответ",inputMode:"numeric",autoComplete:"off",required:!0,"aria-label":"Ответ на проверочный вопрос",value:C,onChange:re=>z(re.target.value),disabled:B}),l.jsx("button",{type:"button",id:"captcha-refresh",className:"btn-captcha-refresh",onClick:de,"aria-label":"Обновить проверочный вопрос",disabled:B,title:"Сменить пример",children:l.jsxs("svg",{width:"15",height:"15",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:[l.jsx("polyline",{points:"23 4 23 10 17 10"}),l.jsx("polyline",{points:"1 20 1 14 7 14"}),l.jsx("path",{d:"M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"})]})})]}),l.jsx("button",{type:"submit",id:"apply-submit",className:"btn-submit-app",disabled:B,children:B?l.jsxs(l.Fragment,{children:[l.jsx("svg",{width:"16",height:"16",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round",className:"spin","aria-hidden":"true",children:l.jsx("path",{d:"M21 12a9 9 0 1 1-6.219-8.56"})}),"Отправляем заявку…"]}):l.jsxs(l.Fragment,{children:["Отправить заявку",l.jsxs("svg",{width:"16",height:"16",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:[l.jsx("line",{x1:"5",y1:"12",x2:"19",y2:"12"}),l.jsx("polyline",{points:"12 5 19 12 12 19"})]})]})}),l.jsx("p",{ref:Ee,id:"apply-msg",className:`form-status-msg ${R!=null&&R.ok?"is-ok":R?"is-err":""}`,role:"status","aria-live":"polite",children:(R==null?void 0:R.text)||""})]})}function n0(){const[o]=Fm(),u=o.get("code")||"",s=o.get("course")||"";return l.jsxs(l.Fragment,{children:[l.jsx("style",{children:Jh}),l.jsx("div",{className:"apply-page-container",children:l.jsxs("div",{className:"apply-split",children:[l.jsx(e0,{initialCode:u}),l.jsx(t0,{initialCourseId:s})]})})]})}const r0=[{id:"promo",label:"Промо"},{id:"demo",label:"Тест-драйв"},{id:"courses",label:"Курсы"},{id:"apply",label:"Заявка · QR"}];function i0(){const o=An(),u=Qt(),s=x.useMemo(()=>{const f=o.pathname;return f==="/demo"?"demo":f.startsWith("/courses")?"courses":f==="/apply"?"apply":"promo"},[o.pathname]),d=f=>{switch(f){case"promo":u("/");break;case"demo":u("/demo");break;case"courses":u("/courses");break;case"apply":u("/apply");break;default:u("/")}};return l.jsxs(l.Fragment,{children:[l.jsx(Pm,{}),l.jsx(Mm,{tabs:r0,activeTab:s,onTabChange:d,children:l.jsxs(hm,{children:[l.jsx(tr,{path:"/",element:l.jsx(qm,{})}),l.jsx(tr,{path:"/demo",element:l.jsx($h,{})}),l.jsx(tr,{path:"/courses",element:l.jsx(Gh,{})}),l.jsx(tr,{path:"/courses/:id",element:l.jsx(yd,{})}),l.jsx(tr,{path:"/apply",element:l.jsx(n0,{})}),l.jsx(tr,{path:"*",element:l.jsx(pm,{to:"/",replace:!0})})]})})]})}const l0=document.getElementById("root");jp.createRoot(l0).render(l.jsx(td.StrictMode,{children:l.jsx(Sm,{children:l.jsx(i0,{})})}));
