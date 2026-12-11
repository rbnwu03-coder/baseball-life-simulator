'use strict';
class AuthorityError extends Error{constructor(code,path=''){super(code+(path?' at '+path:''));this.name='ProfessionalAuthorityError';this.code=code;this.path=path;}}
  const check=(ok,code,path)=>{if(!ok)throw new AuthorityError(code,path);};
  function jsonData(v,seen=new Set(),depth=0){
    check(depth<50,'INVALID_JSON_DEPTH');
    if(v===null||typeof v==='string'||typeof v==='boolean')return;
    if(typeof v==='number'){check(Number.isFinite(v)&&!Object.is(v,-0),'INVALID_JSON_NUMBER');return;}
    check(v&&typeof v==='object'&&!seen.has(v),'INVALID_JSON_VALUE');
    const proto=Object.getPrototypeOf(v);
    check(Array.isArray(v)||proto===null||(Object.getPrototypeOf(proto)===null&&Object.getOwnPropertyDescriptor(proto,'constructor')?.value?.name==='Object'),'INVALID_JSON_OBJECT');
    seen.add(v);const keys=Reflect.ownKeys(v);
    for(const k of keys){
      if(Array.isArray(v)&&k==='length')continue;
      check(typeof k==='string','INVALID_JSON_KEY');
      const d=Object.getOwnPropertyDescriptor(v,k);check(d&&Object.hasOwn(d,'value')&&d.enumerable,'INVALID_JSON_DESCRIPTOR');
      jsonData(d.value,seen,depth+1);
    }
    if(Array.isArray(v)){
      check(keys.length===v.length+1,'INVALID_JSON_ARRAY');
      for(let i=0;i<v.length;i++)check(Object.hasOwn(v,i),'INVALID_JSON_ARRAY');
    }
    seen.delete(v);
  }
  const copy=v=>{jsonData(v);return JSON.parse(JSON.stringify(v));};
  const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
  const equal=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
  const freeze=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
  
module.exports=Object.freeze({validate:jsonData,copy,canonical,equal,freeze});
