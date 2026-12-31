// Never include credential values in validation errors.
export function isLoginResponse(value){
 return value!==null&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===2&&Object.hasOwn(value,'token')&&Object.hasOwn(value,'expiresAt')&&typeof value.token==='string'&&/^[a-f0-9]{64}$/.test(value.token)&&Number.isSafeInteger(value.expiresAt)&&value.expiresAt>0;
}
export function isLogoutResponse(value){
 return value!==null&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===1&&Object.hasOwn(value,'ok')&&value.ok===true;
}
